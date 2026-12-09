"use client";

import { useEffect, useState } from "react";

// Duración total del conteo, en milisegundos.
const DURACION_MS = 1200;

export default function NumeroDia({ n }: { n: number }) {
    const [valor, setValor] = useState(0);

    useEffect(() => {
        // Con movimiento reducido, muestra el número directo.
        const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reducir || n <= 0) {
            setValor(n);
            return;
        }

        let frame = 0;
        const inicio = performance.now();

        const paso = (ahora: number) => {
            const progreso = Math.min((ahora - inicio) / DURACION_MS, 1);
            setValor(Math.round(n * progreso));
            if (progreso < 1) frame = requestAnimationFrame(paso);
        };

        frame = requestAnimationFrame(paso);
        return () => cancelAnimationFrame(frame);
    }, [n]);

    return <span className="numero-dia">{valor}</span>;
}