type Hit = {
    type: string;
    result: { id: number; primary_artist: { name: string } };
};

const normalizar = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

async function llamar<T>(path: string): Promise<T | null> {
    const token = process.env.GENIUS_ACCESS_TOKEN;
    if (!token) {
        console.log("Genius: falta GENIUS_ACCESS_TOKEN");
        return null;
    }
    try {
        const res = await fetch(`https://api.genius.com${path}`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
        });
        if (!res.ok) {
            console.log("Genius respondió", res.status, path);
            return null;
        }
        return (await res.json()) as T;
    } catch (err) {
        console.log("Genius error de red:", err);
        return null;
    }
}

export async function descripcionGenius(
    artista: string,
    titulo: string
): Promise<string | null> {
    const busqueda = await llamar<{ response: { hits: Hit[] } }>(
        `/search?q=${encodeURIComponent(`${artista} ${titulo}`)}`
    );
    if (!busqueda) return null;

    console.log(
        "Genius hits:",
        busqueda.response.hits.map((h) => h.result.primary_artist.name)
    );

    // Solo acepta resultados cuyo artista principal coincida con el de Deezer.
    const hit = busqueda.response.hits.find(
        (h) =>
            h.type === "song" &&
            normalizar(h.result.primary_artist.name) === normalizar(artista)
    );
    if (!hit) return null;

    const cancion = await llamar<{
        response: { song: { description?: { plain?: string } } };
    }>(`/songs/${hit.result.id}`);

    const texto = cancion?.response.song.description?.plain?.trim() ?? "";
    console.log("Genius descripción:", JSON.stringify(texto).slice(0, 200));

    if (texto.length < 40 || /^unknown$|^\?$/i.test(texto)) return null;

    // Tomamos hasta 3 oraciones para mantener la descripción corta.
    return texto
        .replace(/\s+/g, " ")
        .split(/(?<=[.!?])\s+/)
        .slice(0, 3)
        .join(" ");
}