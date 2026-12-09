export const dynamic = "force-dynamic";

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    if (!/^\d+$/.test(id)) {
        return new Response("ID inválido", { status: 400 });
    }

    // Pedimos la URL de preview en el momento, para que no esté vencida.
    const track = await fetch(`https://api.deezer.com/track/${id}`, {
        cache: "no-store",
    });
    if (!track.ok) return new Response("Canción no encontrada", { status: 404 });

    const data = (await track.json()) as { preview?: string };
    if (!data.preview) return new Response("Sin preview", { status: 404 });

    const audio = await fetch(data.preview, { cache: "no-store" });
    if (!audio.ok || !audio.body) {
        return new Response("No se pudo cargar el audio", { status: 502 });
    }

    return new Response(audio.body, {
        headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "public, max-age=3600",
        },
    });
}