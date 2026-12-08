type ResultadoItunes = {
    artworkUrl100?: string;
    trackViewUrl?: string;
};

export async function buscarEnItunes(artista: string, titulo: string) {
    try {
        const term = encodeURIComponent(`${artista} ${titulo}`);
        const res = await fetch(
            `https://itunes.apple.com/search?term=${term}&entity=song&limit=1`,
            { next: { revalidate: 86400 } } // se cachea 24 horas
        );
        if (!res.ok) return null;

        const data = (await res.json()) as { results: ResultadoItunes[] };
        const r = data.results[0];
        if (!r?.artworkUrl100) return null;

        return {
            // iTunes devuelve 100x100 por defecto; pedimos 600x600.
            caratula: r.artworkUrl100.replace("100x100bb", "600x600bb"),
            link: r.trackViewUrl ?? null,
        };
    } catch {
        // Si falla la API, la página sigue funcionando con el placeholder.
        return null;
    }
}