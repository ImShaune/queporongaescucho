"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Counter from "@/components/counter";

// Tarjeta de cada dígito: fondo levemente más claro, borde y esquinas redondeadas.
const estiloDigito: CSSProperties = {
    background: "#1f1f23",
    border: "1px solid #2a2a2e",
    borderRadius: 10,
    padding: "0.5rem 0.625rem",
    boxShadow: "inset 0 -2px 0 rgba(0, 0, 0, 0.4)",
};

export default function CuentaRegresiva({ hasta }: { hasta: number }) {
    const [restante, setRestante] = useState<number | null>(null);

    useEffect(() => {
        const tick = () => {
            const ms = Math.max(0, hasta - Date.now());
            setRestante(ms);
            // Al llegar a medianoche, recarga para mostrar la recomendación nueva.
            if (ms === 0) window.location.reload();
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [hasta]);

    // Antes de montar en el navegador no hay tiempo calculado, así que no mostramos nada.
    if (restante === null) return <div className="cuenta" aria-hidden="true" />;

    const total = Math.floor(restante / 1000);
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const segundos = total % 60;

    return (
        <div className="cuenta" role="timer" aria-label="Tiempo para la próxima recomendación">
            <p className="cuenta-titulo">Próxima recomendación en</p>
            <div className="cuenta-unidades">
                <Bloque valor={horas} etiqueta="Horas" />
                <span className="cuenta-sep" aria-hidden="true">:</span>
                <Bloque valor={minutos} etiqueta="Minutos" />
                <span className="cuenta-sep" aria-hidden="true">:</span>
                <Bloque valor={segundos} etiqueta="Segundos" />
            </div>
        </div>
    );
}

function Bloque({ valor, etiqueta }: { valor: number; etiqueta: string }) {
    return (
        <div className="cuenta-bloque">
            <Counter
                value={valor}
                minDigits={2}
                fontSize="clamp(2rem, 9vw, 3rem)"
                fontWeight={700}
                intro={false}
                duration={0.5}
                gap={4}
                digitStyle={estiloDigito}
            />
            <span className="cuenta-etiqueta">{etiqueta}</span>
        </div>
    );
}