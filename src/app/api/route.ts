import { NextResponse } from "next/server";

// Requerido para `output: "export"` (GitHub Pages): convierte /api en un
// endpoint estático. El endpoint solo devuelve un JSON fijo, así que no
// cambia nada en local.
export const dynamic = "force-static";

export async function GET() {
  return NextResponse.json({ message: "Hello, world!" });
}
