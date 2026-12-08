export type Cancion = {
    artista: string;
    titulo: string;
    descripcion: string;
    spotify: string;
    youtube: string;
};

// Lista curada. Reemplazar por las canciones reales.
export const songs: Cancion[] = [
    {
        artista: "Artista de ejemplo",
        titulo: "Canción de ejemplo",
        descripcion: "Descripción corta del tema. Se completa a mano o desde Last.fm.",
        spotify: "https://open.spotify.com/search/Artista%20de%20ejemplo%20Canci%C3%B3n%20de%20ejemplo",
        youtube: "https://www.youtube.com/results?search_query=Artista+de+ejemplo+Canci%C3%B3n+de+ejemplo",
    },
];