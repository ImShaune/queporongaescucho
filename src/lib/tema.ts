import { descripcionGenius } from "@/lib/genius";

// Secciones que suelen describir el contenido de la canción.
const SECCIONES_TEMA =
    /letra|tem[aá]tica|significado|interpretaci[oó]n|mensaje|an[aá]lisis|contenido/i;

// Oraciones sobre lanzamiento, premios, ventas, etc. no sirven como descripción.
const RUIDO =
    /lanz|sencillo|[aá]lbum|premio|certificad|publicad|posici[oó]n|ventas|disco|estren|videoclip|v[ií]deo/i;

// Frases que suelen indicar de qué trata la canción.
const PISTA_TEMA =
    /trata|habla|narra|describe|aborda|relata|cuenta|sobre (el|la|los|las|un|una)/i;

async function articuloCompleto(titulo: string): Promise<string | null> {
    const params = new URLSearchParams({
        action: "query",
        prop: "extracts",
        explaintext: "1",
        redirects: "1",
        format: "json",
        titles: titulo,
    });
    try {
        const res = await fetch(`https://es.wikipedia.org/w/api.php?${params}`, {
            cache: "no-store",
            headers: { "User-Agent": "libro-de-quejas/1.0 (uso personal)" },
        });
        if (!res.ok) return null;

        const data = (await res.json()) as {
            query?: { pages?: Record<string, { missing?: string; extract?: string }> };
        };
        const pagina = Object.values(data.query?.pages ?? {})[0];
        if (!pagina || pagina.missing !== undefined || !pagina.extract) return null;
        return pagina.extract;
    } catch {
        return null;
    }
}

function oracionesUtiles(texto: string, max: number): string[] {
    return texto
        .replace(/\s+/g, " ")
        .trim()
        .split(/(?<=[.!?])\s+/)
        .filter((o) => o.length > 30 && !RUIDO.test(o))
        .slice(0, max);
}

function temaDeSecciones(texto: string): string | null {
    // Con explaintext, los títulos de sección vienen como "== Título ==".
    const partes = texto.split(/^==+\s*(.+?)\s*==+\s*$/m);
    for (let i = 1; i < partes.length; i += 2) {
        const titulo = partes[i];
        const cuerpo = partes[i + 1] ?? "";
        if (!SECCIONES_TEMA.test(titulo)) continue;
        const oraciones = oracionesUtiles(cuerpo, 3);
        if (oraciones.length > 0) return oraciones.join(" ");
    }
    return null;
}

function temaDeIntroduccion(texto: string): string | null {
    const intro = texto.split(/^==+/m)[0];
    const oraciones = oracionesUtiles(intro, 10).filter((o) => PISTA_TEMA.test(o));
    return oraciones.length > 0 ? oraciones.slice(0, 2).join(" ") : null;
}

// Descripción específica de la canción. Devuelve null si no encuentra nada.
export async function obtenerTemaExacto(
    artista: string,
    titulo: string
): Promise<string | null> {
    const desdeGenius = await descripcionGenius(artista, titulo);
    if (desdeGenius) return desdeGenius;

    const intentos = [
        `${titulo} (canción de ${artista})`,
        `${titulo} (canción)`,
    ];

    for (const t of intentos) {
        const texto = await articuloCompleto(t);
        if (!texto) continue;
        const tema = temaDeSecciones(texto) ?? temaDeIntroduccion(texto);
        if (tema) return tema;
    }
    return null;
}

// Resumen general del artista, usado cuando no hay descripción de la canción.
export async function obtenerResumenArtista(
    artista: string
): Promise<string | null> {
    const slug = encodeURIComponent(artista.replace(/ /g, "_"));
    try {
        const res = await fetch(
            `https://es.wikipedia.org/api/rest_v1/page/summary/${slug}`,
            {
                cache: "no-store",
                headers: { "User-Agent": "libro-de-quejas/1.0 (uso personal)" },
            }
        );
        if (!res.ok) return null;

        const data = (await res.json()) as { type?: string; extract?: string };
        if (data.type === "disambiguation" || !data.extract) return null;
        return data.extract.trim();
    } catch {
        return null;
    }
}