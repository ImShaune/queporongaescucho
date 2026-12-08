import { sql } from "@/lib/db";
import { obtenerCandidatas } from "@/lib/deezer";
import { obtenerTema } from "@/lib/tema";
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
};

// 0 = top global. Los demás son géneros de Deezer.
const GENEROS = [0, 85, 132, 116, 106, 152, 165];

function hoyArgentina() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Argentina/Buenos_Aires",
    }).format(new Date());
}

async function leerDelDia(fecha: string): Promise<Recomendacion | null> {
    const rows = (await sql`
    SELECT fecha::text AS fecha, artista, titulo, caratula,
           link_deezer AS "linkDeezer", descripcion,
           spotify_url AS "spotifyUrl", youtube_url AS "youtubeUrl"
    FROM recomendaciones
    WHERE fecha = ${fecha}
  `) as Recomendacion[];
    return rows[0] ?? null;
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

    const elegida = candidatas[Math.floor(Math.random() * candidatas.length)];

    // Todo esto se busca una sola vez por día y queda guardado.
    const [descripcion, spotifyUrl, youtubeUrl] = await Promise.all([
        obtenerTema(elegida.artista, elegida.titulo),
        buscarSpotify(elegida.artista, elegida.titulo),
        buscarYoutube(elegida.artista, elegida.titulo),
    ]);

    // Si dos visitas llegan al mismo tiempo, gana la primera y la otra lee esa.
    await sql`
    INSERT INTO recomendaciones
      (fecha, artista, titulo, caratula, link_deezer, descripcion,
       spotify_url, youtube_url)
    VALUES
      (${fecha}, ${elegida.artista}, ${elegida.titulo},
       ${elegida.caratula}, ${elegida.linkDeezer}, ${descripcion},
       ${spotifyUrl}, ${youtubeUrl})
    ON CONFLICT (fecha) DO NOTHING
  `;

    const final = await leerDelDia(fecha);
    if (!final) throw new Error("No se pudo guardar la recomendación de hoy");
    return final;
}