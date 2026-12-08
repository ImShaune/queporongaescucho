export type Candidata = {
    artista: string;
    titulo: string;
    caratula: string | null;
    linkDeezer: string | null;
    explicit: boolean;
    preview: string | null;
};

type TrackDeezer = {
    title: string;
    link?: string;
    preview?: string;
    explicit_lyrics?: boolean;
    artist?: { name?: string };
    album?: { cover_xl?: string };
};

export async function obtenerCandidatas(genreId: number): Promise<Candidata[]> {
    const res = await fetch(
        `https://api.deezer.com/chart/${genreId}/tracks?limit=100`,
        { cache: "no-store" }
    );
    if (!res.ok) throw new Error(`Deezer respondió ${res.status}`);

    const data = (await res.json()) as { data?: TrackDeezer[] };

    return (data.data ?? [])
        .filter((t) => t.artist?.name && t.title)
        .map((t) => ({
            artista: t.artist!.name!,
            titulo: t.title,
            caratula: t.album?.cover_xl ?? null,
            linkDeezer: t.link ?? null,
            explicit: Boolean(t.explicit_lyrics),
            preview: t.preview ?? null,
        }));
}