"use client";

import { useState, useTransition } from "react";
import PulseHeart from "@/components/pulse-heart";
import { toggleLike } from "@/app/actions-likes";

export default function LikeBoton({
    fecha,
    likedInicial,
    countInicial,
}: {
    fecha: string;
    likedInicial: boolean;
    countInicial: number;
}) {
    const [liked, setLiked] = useState(likedInicial);
    const [count, setCount] = useState(countInicial);
    const [, startTransition] = useTransition();

    function alCambiar(nuevoLiked: boolean, nuevoCount: number) {
        // Respuesta inmediata en pantalla; después se reemplaza por lo que dice el servidor.
        setLiked(nuevoLiked);
        setCount(nuevoCount);

        startTransition(async () => {
            const real = await toggleLike(fecha);
            setLiked(real.liked);
            setCount(real.count);
        });
    }

    return (
        <PulseHeart
            liked={liked}
            count={count}
            onChange={alCambiar}
            icon="heart"
            size={22}
            corner={999}
            likedColor="#00bcd4"
            idleColor="#8b8b93"
            pillColor="#1a1a1a"
            textColor="#e0e0e0"
            label="Me gusta"
        />
    );
}