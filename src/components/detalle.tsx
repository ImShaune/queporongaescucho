"use client";

import { useEffect, useRef, useState } from "react";

// Largo aproximado que se muestra antes de "Ver más". Siempre corta al final de una oración.
const LIMITE = 180;

// Debe coincidir con la duración de las animaciones en globals.css.
const DURACION = 320;

type Estado = "cerrado" | "abierto" | "cerrando";

function dividirDescripcion(texto: string) {
    const oraciones = texto.split(/(?<=[.!?])\s+/);
    let visible = "";
    let i = 0;

    while (i < oraciones.length && (visible === "" || visible.length < LIMITE)) {
        visible = visible ? `${visible} ${oraciones[i]}` : oraciones[i];
        i++;
    }

    return { visible, hayMas: i < oraciones.length };
}

export default function Detalle({
    texto,
    previewUrl,
}: {
    texto: string | null;
    previewUrl: string | null;
}) {
    const [estado, setEstado] = useState<Estado>("cerrado");
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (timer.current) clearTimeout(timer.current);
        };
    }, []);

    const partes = texto ? dividirDescripcion(texto) : null;

    // Mientras se pliega, el texto completo sigue visible para que la animación se vea.
    const mostrarCompleto = estado !== "cerrado";

    function alternar() {
        if (timer.current) {
            clearTimeout(timer.current);
            timer.current = null;
        }

        if (estado === "cerrado") {
            setEstado("abierto");
        } else if (estado === "abierto") {
            setEstado("cerrando");
            timer.current = setTimeout(() => {
                setEstado("cerrado");
                timer.current = null;
            }, DURACION);
        } else {
            // Si toca "Ver más" mientras se pliega, vuelve a abrir.
            setEstado("abierto");
        }
    }

    const clases = ["descripcion"];
    if (estado === "abierto") clases.push("abierto");
    if (estado === "cerrando") clases.push("cerrando");

    return (
        <div className="detalle">
            {texto && partes && (
                <p className={clases.join(" ")}>
                    {mostrarCompleto || !partes.hayMas ? texto : partes.visible}
                    {partes.hayMas && (
                        <>
                            {" "}
                            <button
                                type="button"
                                className="ver-mas"
                                aria-expanded={estado === "abierto"}
                                onClick={alternar}
                            >
                                {estado === "abierto" ? "Ver menos" : "Ver más"}
                            </button>
                        </>
                    )}
                </p>
            )}

            {previewUrl && (
                <audio className="preview" controls preload="none" src={previewUrl}>
                    Tu navegador no soporta audio.
                </audio>
            )}
        </div>
    );
}