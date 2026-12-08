import { songs } from "@/data/songs";
import { enviarQueja } from "./actions";

// Fecha de inicio de la serie. La recomendación N se calcula desde acá.
const INICIO = Date.UTC(2026, 11, 1);

function numeroDelDia() {
  const hoy = new Date();
  const hoyUTC = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.floor((hoyUTC - INICIO) / 86_400_000) + 1;
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ enviada?: string }>;
}) {
  const { enviada } = await searchParams;
  const n = numeroDelDia();
  const cancion = songs[(n - 1) % songs.length];

  return (
    <main className="pagina">
      <section className="recomendacion">
        <h1 className="titulo">
          Recomendación número {n}:
          <span className="titulo-cancion">
            {" "}
            {cancion.artista} - {cancion.titulo}
          </span>
        </h1>

        <div className="caratula">
          {/* Reemplazar por la carátula real cuando esté el paso de la API */}
          <span>{cancion.artista}</span>
        </div>

        <p className="descripcion">{cancion.descripcion}</p>

        <div className="links">
          <a
            className="boton"
            href={cancion.spotify}
            target="_blank"
            rel="noopener noreferrer"
          >
            Escuchar en Spotify
          </a>
          <a
            className="boton boton-secundario"
            href={cancion.youtube}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buscar en YouTube
          </a>
        </div>
      </section>

      <section className="quejas">
        <h2 className="subtitulo">Libro de quejas</h2>

        {enviada === "1" && (
          <p role="status">Gracias, tu queja fue registrada.</p>
        )}

        <form className="formulario" action={enviarQueja}>
          <label className="campo">
            <span>Nombre</span>
            <input name="nombre" type="text" required maxLength={60} />
          </label>

          <label className="campo">
            <span>Tu queja</span>
            <textarea name="texto" required maxLength={1000} rows={5} />
          </label>

          {/* Campo trampa: invisible para humanos, los bots lo completan. */}
          <input
            name="web"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            style={{ position: "absolute", left: "-9999px" }}
          />

          <button className="boton" type="submit">
            Enviar queja
          </button>
        </form>
      </section>
    </main>
  );
}