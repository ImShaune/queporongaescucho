type TokenCache = { token: string; expira: number } | null;
let tokenCache: TokenCache = null;

async function tokenSpotify(): Promise<string | null> {
    if (tokenCache && tokenCache.expira > Date.now()) return tokenCache.token;

    const id = process.env.SPOTIFY_CLIENT_ID;
    const secret = process.env.SPOTIFY_CLIENT_SECRET;
    if (!id || !secret) return null;

    const res = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization:
                "Basic " + Buffer.from(`${id}:${secret}`).toString("base64"),
        },
        body: "grant_type=client_credentials",
        cache: "no-store",
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { access_token: string; expires_in: number };
    tokenCache = {
        token: data.access_token,
        expira: Date.now() + (data.expires_in - 60) * 1000,
    };
    return data.access_token;
}

export async function buscarSpotify(
    artista: string,
    titulo: string
): Promise<string | null> {
    try {
        const token = await tokenSpotify();
        if (!token) return null;

        const q = encodeURIComponent(`track:${titulo} artist:${artista}`);
        const res = await fetch(
            `https://api.spotify.com/v1/search?q=${q}&type=track&limit=1`,
            {
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store",
            }
        );
        if (!res.ok) return null;

        const data = (await res.json()) as {
            tracks?: { items?: { external_urls?: { spotify?: string } }[] };
        };
        return data.tracks?.items?.[0]?.external_urls?.spotify ?? null;
    } catch {
        return null;
    }
}

export async function buscarYoutube(
    artista: string,
    titulo: string
): Promise<string | null> {
    const key = process.env.YOUTUBE_API_KEY;
    if (!key) return null;

    try {
        const params = new URLSearchParams({
            part: "snippet",
            type: "video",
            videoCategoryId: "10", // Música
            maxResults: "1",
            q: `${artista} ${titulo}`,
            key,
        });
        const res = await fetch(
            `https://www.googleapis.com/youtube/v3/search?${params.toString()}`,
            { cache: "no-store" }
        );
        if (!res.ok) return null;

        const data = (await res.json()) as {
            items?: { id?: { videoId?: string } }[];
        };
        const videoId = data.items?.[0]?.id?.videoId;
        return videoId ? `https://www.youtube.com/watch?v=${videoId}` : null;
    } catch {
        return null;
    }
}