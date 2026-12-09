"use server";

import { createHash } from "crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";

const MAX_ENVIOS = 3;
const VENTANA_MINUTOS = 10;

function hashIp(ip: string) {
    return createHash("sha256").update(ip).digest("hex");
}

export async function enviarQueja(formData: FormData) {
    // Campo trampa: si viene completo, es un bot. Simulamos éxito.
    const trampa = String(formData.get("web") ?? "");
    if (trampa !== "") {
        redirect("/?enviada=1");
    }

    const nombre = String(formData.get("nombre") ?? "").trim();
    const texto = String(formData.get("texto") ?? "").trim();

    // Ambos campos son obligatorios. Si falta alguno, volvemos con un aviso.
    if (nombre.length === 0 || texto.length === 0) {
        redirect("/?error=campos");
    }
    if (nombre.length > 60 || texto.length > 1000) {
        redirect("/?error=campos");
    }

    // En Vercel, x-forwarded-for trae la IP real del visitante.
    const h = await headers();
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "desconocida";
    const ipHash = hashIp(ip);

    const [{ count }] = (await sql`
    SELECT COUNT(*)::int AS count
    FROM quejas
    WHERE ip_hash = ${ipHash}
      AND creada_en > NOW() - make_interval(mins => ${VENTANA_MINUTOS})
  `) as { count: number }[];

    if (count >= MAX_ENVIOS) {
        redirect("/?error=limite");
    }

    await sql`
    INSERT INTO quejas (nombre, texto, ip_hash)
    VALUES (${nombre}, ${texto}, ${ipHash})
  `;

    redirect("/?enviada=1");
}