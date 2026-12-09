import { cookies } from "next/headers";
import { sql } from "@/lib/db";

export async function estadoLike(fecha: string) {
    const jar = await cookies();
    const visitante = jar.get("visitante")?.value;

    const [{ total }] = (await sql`
    SELECT COUNT(*)::int AS total FROM likes_recomendacion WHERE fecha = ${fecha}
  `) as { total: number }[];

    let liked = false;
    if (visitante) {
        const rows = await sql`
      SELECT 1 FROM likes_recomendacion
      WHERE fecha = ${fecha} AND visitante = ${visitante}
    `;
        liked = rows.length > 0;
    }

    return { liked, count: total };
}