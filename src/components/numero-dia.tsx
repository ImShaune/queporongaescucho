"use client";

import { useEffect, useState } from "react";

const CLAVE = "ultimoNumeroDia";

export default function NumeroDia({ n }: { n: number }) {
    const [anterior, setAnterior] = useState<number | null>(null);

    useEffect(() => {
        let t: ReturnType<typeof setTimeout> | undefined;
        const prev = Number(localStorage.getItem(CLAVE));
        localStorage.setItem(CLAVE, String(n));

        if (prev && prev !== n) {
            setAnterior(prev);
            t = setTimeout(() => setAnterior(null), 600);
        }
        return () => clearTimeout(t);
    }, [n]);

    if (anterior === null) {
        return <span className="numero-dia">{n}</span>;
    }

    return (
        <span className="numero-dia rodando" aria-label={String(n)}>
            <span className="numero-saliente" aria-hidden="true">{anterior}</span>
            <span className="numero-entrante" aria-hidden="true">{n}</span>
        </span>
    );
}