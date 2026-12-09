import type { CSSProperties } from "react";
import { sql } from "@/lib/db";
import { getRecomendacionDelDia } from "@/lib/recomendacion";
import { estadoLike } from "@/lib/likes";
import Detalle from "@/components/detalle";
import NumeroDia from "@/components/numero-dia";
import LikeBoton from "@/components/like-boton";
import CuentaRegresiva from "@/components/cuenta-regresiva";
import { enviarQueja } from "./actions";

// Día #1 de la serie: 8 de diciembre de 2026.
const INICIO = Date.UTC(2026, 11, 8);

function numeroDelDia() {
  const [anio, mes, dia] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  })
    .format(new Date())
    .split("-")
    .map(Number);
  const hoyUTC = Date.UTC(anio, mes - 1, dia);
  return Math.floor((hoyUTC - INICIO) / 86_400_000) + 1;
}

// Medianoche de Buenos Aires (UTC-3) del día siguiente, en milisegundos.
function proximaMedianocheMs() {
  const [anio, mes, dia] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  })
    .format(new Date())
    .split("-")
    .map(Number);
  return Date.UTC(anio, mes - 1, dia + 1, 3);
}

type Queja = {
  id: number;
  nombre: string;
  texto: string;
  creada_en: string;
};

function formatearFecha(iso: string) {
  // Argentina usa UTC-3 todo el año (sin horario de verano), así que alcanza con restar 3 horas.
  const d = new Date(new Date(iso).getTime() - 3 * 60 * 60 * 1000);

  const dia = d.getUTCDate();
  const mes = d.getUTCMonth() + 1;
  const anio = d.getUTCFullYear();

  const horas24 = d.getUTCHours();
  const periodo = horas24 >= 12 ? "p.m." : "a.m.";
  const horas = horas24 % 12 || 12;
  const minutos = String(d.getUTCMinutes()).padStart(2, "0");

  return `${dia}.${mes}.${anio} - ${horas}:${minutos} ${periodo}`;
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ enviada?: string; error?: string }>;
}) {
  const { enviada, error } = await searchParams;
  const n = numeroDelDia();

  let cancion = null as Awaited<ReturnType<typeof getRecomendacionDelDia>> | null;
  try {
    cancion = await getRecomendacionDelDia();
  } catch (err) {
    console.error("Error en recomendación del día:", err);
    cancion = null;
  }

  const like = cancion ? await estadoLike(cancion.fecha) : null;

  const quejas = (await sql`
    SELECT id, nombre, texto, creada_en
    FROM quejas
    WHERE oculta = FALSE
    ORDER BY creada_en DESC
    LIMIT 50
  `) as Queja[];

  const busqueda = cancion
    ? encodeURIComponent(`${cancion.artista} ${cancion.titulo}`)
    : "";

  return (
    <main className="pagina">
      <section className="recomendacion">
        {cancion ? (
          <>
            <h1 className="titulo">
              Recomendación #<NumeroDia n={n} />:
              <span className="titulo-cancion">
                {" "}
                {cancion.artista} - {cancion.titulo}
              </span>
            </h1>

            <div className="caratula">
              {cancion.caratula ? (
                <img
                  src={cancion.caratula}
                  alt={`Carátula de ${cancion.titulo}`}
                />
              ) : (
                <span>{cancion.artista}</span>
              )}
            </div>

            <Detalle texto={cancion.descripcion} previewUrl={cancion.previewUrl} />

            <div className="links">
              <a
                className="boton"
                href={
                  cancion.spotifyUrl ??
                  `https://open.spotify.com/search/${busqueda}`
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Escuchar en Spotify
              </a>
              <a
                className="boton boton-secundario"
                href={
                  cancion.youtubeUrl ??
                  `https://www.youtube.com/results?search_query=${busqueda}`
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Escuchar en YouTube
              </a>
              {like && (
                <div className="like-wrap">
                  <LikeBoton
                    fecha={cancion.fecha}
                    likedInicial={like.liked}
                    countInicial={like.count}
                  />
                </div>
              )}
            </div>

            <CuentaRegresiva hasta={proximaMedianocheMs()} />
          </>
        ) : (
          <p role="alert">
            No pudimos cargar la recomendación de hoy. Probá más tarde.
          </p>
        )}
      </section>

      <section className="quejas">
        <h2 className="subtitulo">Libro de quejas</h2>

        {enviada === "1" && (
          <p role="status">Gracias, tu queja fue registrada.</p>
        )}

        {error === "campos" && (
          <p role="alert">Completá el nombre y la queja antes de enviar.</p>
        )}
        {error === "limite" && (
          <p role="alert">
            Envíaste muchas quejas seguidas, me vas a saturar la db, pelotudazo.
            Volvé después.
          </p>
        )}

        <form className="formulario" action={enviarQueja}>
          <label className="campo">
            <span>
              Nombre <span aria-hidden="true">*</span>
            </span>
            <input
              name="nombre"
              type="text"
              required
              aria-required="true"
              maxLength={60}
            />
          </label>

          <label className="campo">
            <span>
              Tu queja <span aria-hidden="true">*</span>
            </span>
            <textarea
              name="texto"
              required
              aria-required="true"
              maxLength={1000}
              rows={5}
            />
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

        <h3 className="subtitulo-chico">Quejas recientes</h3>

        {quejas.length === 0 ? (
          <p className="vacio">Todavía no hay quejas publicadas.</p>
        ) : (
          <div className="marquee">
            <div
              className="marquee-track"
              style={{ "--cantidad": quejas.length } as CSSProperties}
            >
              {[0, 1].map((copia) => (
                <ul
                  key={copia}
                  className="marquee-grupo"
                  aria-hidden={copia === 1}
                >
                  {quejas.map((q) => {
                    const inicial =
                      q.nombre.trim().charAt(0).toUpperCase() || "?";
                    return (
                      <li key={`${copia}-${q.id}`} className="queja">
                        <span className="avatar" aria-hidden="true">
                          {inicial}
                        </span>
                        <div className="queja-contenido">
                          <p className="queja-meta">
                            <strong>{q.nombre}</strong> ·{" "}
                            {formatearFecha(q.creada_en)}
                          </p>
                          <p className="queja-texto">{q.texto}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ))}
            </div>
          </div>
        )}
      </section>

      <footer className="pie">
        <p>
          Built by{" "}
          <a
            href="https://instagram.com/only.nawe"
            target="_blank"
            rel="noopener noreferrer"
          >
            Nahuel
          </a>
        </p>
      </footer>
    </main>
  );
}