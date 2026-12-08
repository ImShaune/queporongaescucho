type ResumenWiki = {
    type?: string;
    extract?: string;
};

async function resumen(titulo: string): Promise<string | null> {
    const slug = encodeURIComponent(titulo.replace(/ /g, "_"));
    try {
        const res = await fetch(
            `https://es.wikipedia.org/api/rest_v1/page/summary/${slug}`,
            {
                cache: "no-store",
                headers: { "User-Agent": "libro-de-quejas/1.0 (uso personal)" },
            }
        );
        if (!res.ok) return null;

        const data = (await res.json()) as ResumenWiki;
        // Descarta páginas de desambiguación y textos vacíos.
        if (data.type === "disambiguation" || !data.extract) return null;
        return data.extract.trim();
    } catch {
        return null;
    }
}

export async function obtenerDescripcion(
    artista: string,
    titulo: string
): Promise<string | null> {
    // Primero busca la canción, con variantes comunes del título en Wikipedia.
    const intentosTema = [
        `${titulo} (canción de ${artista})`,
        `${titulo} (canción)`,
    ];
    for (const t of intentosTema) {
        const texto = await resumen(t);
        if (texto) return texto;
    }

    // Si no hay página de la canción, usa la del artista.
    return resumen(artista);
}