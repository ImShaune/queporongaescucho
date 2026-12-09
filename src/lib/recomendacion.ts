import { sql } from "@/lib/db";
import { obtenerCandidatas, type Candidata } from "@/lib/deezer";
import { obtenerTemaExacto, obtenerResumenArtista } from "@/lib/tema";
import { buscarSpotify, buscarYoutube } from "@/lib/links";

export type Recomendacion = {
    fecha: string;
    artista: string;
    titulo: string;
    caratula: string | null;
    linkDeezer: string | null;
    descripcion: string | null;
    spotifyUrl: string | null;
    youtubeUrl: string | null;
    previewUrl: string | null;
};

// 0 = top global. Los demás son géneros de Deezer.
const GENEROS = [0, 85, 132, 116, 106, 152, 165];

// Cantidad máxima de canciones a probar buscando una descripción propia.
const MAX_INTENTOS = 10;

function hoyArgentina() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Argentina/Buenos_Aires",
    }).format(new Date());
}

async function leerDelDia(fecha: string): Promise<Recomendacion | null> {
    const rows = (await sql`
    SELECT fecha::text AS fecha, artista, titulo, caratula,
           link_deezer AS "linkDeezer", descripcion,
           spotify_url AS "spotifyUrl", youtube_url AS "youtubeUrl",
           deezer_id AS "deezerId"
    FROM recomendaciones
    WHERE fecha = ${fecha}
  `) as (Omit<Recomendacion, "previewUrl"> & { deezerId: number | null })[];

    const fila = rows[0];
    if (!fila) return null;

    // El audio se sirve desde nuestro propio dominio, con una URL fresca en cada pedido.
    const { deezerId, ...resto } = fila;
    return {
        ...resto,
        previewUrl: deezerId ? `/api/preview/${deezerId}` : null,
    };
}

export async function getRecomendacionDelDia(): Promise<Recomendacion> {
    const fecha = hoyArgentina();

    const existente = await leerDelDia(fecha);
    if (existente) return existente;

    // Evita repetir canciones de los últimos 200 días.
    const recientes = (await sql`
    SELECT artista, titulo FROM recomendaciones
    ORDER BY fecha DESC LIMIT 200
  `) as { artista: string; titulo: string }[];
    const usadas = new Set(
        recientes.map((r) => `${r.artista}|${r.titulo}`.toLowerCase())
    );

    const genero = GENEROS[Math.floor(Math.random() * GENEROS.length)];
    const candidatas = (await obtenerCandidatas(genero)).filter(
        (c) => !c.explicit && !usadas.has(`${c.artista}|${c.titulo}`.toLowerCase())
    );
    if (candidatas.length === 0) {
        throw new Error("No hay canciones candidatas para hoy");
    }

    const mezcladas: Candidata[] = [...candidatas].sort(() => Math.random() - 0.5);

    // 1) Busca una descripción específica de la canción.
    let elegida: Candidata = mezcladas[0];
    let descripcion: string | null = null;

    for (const c of mezcladas.slice(0, MAX_INTENTOS)) {
        const tema = await obtenerTemaExacto(c.artista, c.titulo);
        if (tema) {
            elegida = c;
            descripcion = tema;
            break;
        }
    }

    // 2) Si ninguna tiene descripción propia, usa la del artista de la primera.
    if (!descripcion) {
        elegida = mezcladas[0];
        descripcion = await obtenerResumenArtista(elegida.artista);
    }

    // Todo esto se busca una sola vez por día y queda guardado.
    const [spotifyUrl, youtubeUrl] = await Promise.all([
        buscarSpotify(elegida.artista, elegida.titulo),
        buscarYoutube(elegida.artista, elegida.titulo),
    ]);

    // Si dos visitas llegan al mismo tiempo, gana la primera y la otra lee esa.
    await sql`
    INSERT INTO recomendaciones
      (fecha, artista, titulo, caratula, link_deezer, descripcion,
       spotify_url, youtube_url, deezer_id)
    VALUES
      (${fecha}, ${elegida.artista}, ${elegida.titulo},
       ${elegida.caratula}, ${elegida.linkDeezer}, ${descripcion},
       ${spotifyUrl}, ${youtubeUrl}, ${elegida.id})
    ON CONFLICT (fecha) DO NOTHING
  `;

    const final = await leerDelDia(fecha);
    if (!final) throw new Error("No se pudo guardar la recomendación de hoy");
    return final;
}