"use server";

import { cookies } from "next/headers";
import { sql } from "@/lib/db";

export async function toggleLike(fecha: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) throw new Error("Fecha inválida");

    const jar = await cookies();
    let visitante = jar.get("visitante")?.value;
    if (!visitante) {
        visitante = crypto.randomUUID();
        jar.set("visitante", visitante, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 60 * 24 * 365,
        });
    }

    const existente = await sql`
    SELECT 1 FROM likes_recomendacion
    WHERE fecha = ${fecha} AND visitante = ${visitante}
  `;

    if (existente.length > 0) {
        await sql`
      DELETE FROM likes_recomendacion
      WHERE fecha = ${fecha} AND visitante = ${visitante}
    `;
    } else {
        await sql`
      INSERT INTO likes_recomendacion (fecha, visitante)
      VALUES (${fecha}, ${visitante})
      ON CONFLICT DO NOTHING
    `;
    }

    const [{ total }] = (await sql`
    SELECT COUNT(*)::int AS total FROM likes_recomendacion WHERE fecha = ${fecha}
  `) as { total: number }[];

    return { liked: existente.length === 0, count: total };
}