export type Candidata = {
    id: number;
    artista: string;
    titulo: string;
    caratula: string | null;
    linkDeezer: string | null;
    explicit: boolean;
};

type TrackDeezer = {
    id?: number;
    title: string;
    link?: string;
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
        .filter((t) => t.id && t.artist?.name && t.title)
        .map((t) => ({
            id: t.id!,
            artista: t.artist!.name!,
            titulo: t.title,
            caratula: t.album?.cover_xl ?? null,
            linkDeezer: t.link ?? null,
            explicit: Boolean(t.explicit_lyrics),
        }));
}

// Pide el preview actual de una canción. Se cachea una hora.
export async function previewFresco(id: number): Promise<string | null> {
    try {
        const res = await fetch(`https://api.deezer.com/track/${id}`, {
            next: { revalidate: 3600 },
        });
        if (!res.ok) return null;

        const data = (await res.json()) as { preview?: string };
        return data.preview ?? null;
    } catch {
        return null;
    }
}