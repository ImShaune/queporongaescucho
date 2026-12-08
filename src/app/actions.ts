"use server";

import { redirect } from "next/navigation";
import { sql } from "@/lib/db";

export async function enviarQueja(formData: FormData) {
    // Campo trampa: los humanos no lo ven, los bots suelen completarlo.
    const trampa = String(formData.get("web") ?? "");
    if (trampa !== "") {
        redirect("/?enviada=1");
    }

    const nombre = String(formData.get("nombre") ?? "").trim();
    const texto = String(formData.get("texto") ?? "").trim();

    if (nombre.length < 1 || nombre.length > 60) {
        throw new Error("Nombre inválido");
    }
    if (texto.length < 1 || texto.length > 1000) {
        throw new Error("Queja inválida");
    }

    await sql`INSERT INTO quejas (nombre, texto) VALUES (${nombre}, ${texto})`;

    redirect("/?enviada=1");
}