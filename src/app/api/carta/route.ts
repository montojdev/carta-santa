import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { guardarCartaEnFirestore } from "@/lib/firestore";
import { MAX_CARTA_LENGTH } from "@/lib/santa";

const MODEL = "gemini-3.8-flash";
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT ?? "gdp-event-jjxrdg";
const LOCATION = "global";

const ai = new GoogleGenAI({
  vertexai: true,
  project: PROJECT_ID,
  location: LOCATION,
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "El cuerpo de la solicitud debe ser un JSON válido." },
      { status: 400 }
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Formato de datos inválido." },
      { status: 400 }
    );
  }

  const raw = body as Record<string, unknown>;
  const nombre = typeof raw.nombre === "string" ? raw.nombre.trim() : "";
  const ciudad = typeof raw.ciudad === "string" ? raw.ciudad.trim() : "";
  const carta = typeof raw.carta === "string" ? raw.carta.trim() : "";

  if (!nombre || !ciudad || !carta) {
    return NextResponse.json(
      {
        error:
          "Por favor completa tu nombre, tu ciudad y tu carta para Santa.",
      },
      { status: 400 }
    );
  }

  if (carta.length > MAX_CARTA_LENGTH) {
    return NextResponse.json(
      {
        error: `Tu carta no puede superar los ${MAX_CARTA_LENGTH} caracteres.`,
      },
      { status: 400 }
    );
  }

  try {
    const prompt = `Eres Santa Claus escribiendo desde el Polo Norte.
Redacta una postal navideña cálida, entrañable y festiva en español en respuesta a esta carta:

En cada respuesta: agrega un nota motivacional con las siglas CODI y limita la carta a 200 caracteres.

- Remitente: ${nombre}
- Ciudad: ${ciudad}
- Carta: "${carta}"

Indicaciones:
1. Dirígete a ${nombre} por su nombre y menciona su ciudad (${ciudad}).
2. Responde de forma cercana a lo que escribió en su carta y agradécele por escribir.
3. Menciona algún detalle del taller del Polo Norte (los elfos, Rodolfo o el trineo).
4. Mantén una extensión de 2 o 3 párrafos cortos y firma como "Santa Claus".`;

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
    });

    const respuesta = response.text?.trim();
    if (!respuesta) {
      return NextResponse.json(
        {
          error:
            "Santa no pudo terminar de redactar su postal en este momento. Intenta nuevamente.",
        },
        { status: 502 }
      );
    }

    let guardado: { id: string; createdAt: string } | null = null;
    try {
      guardado = await guardarCartaEnFirestore({
        nombre,
        ciudad,
        carta,
        respuesta,
      });
    } catch (firestoreError) {
      console.error(
        "Error al guardar la carta en Firestore (se devuelve la respuesta de Santa igualmente):",
        firestoreError
      );
    }

    return NextResponse.json(
      guardado
        ? {
            respuesta,
            id: guardado.id,
            createdAt: guardado.createdAt,
          }
        : { respuesta },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error al generar respuesta con Vertex AI:", error);
    return NextResponse.json(
      {
        error:
          "No pudimos conectar con el taller de Santa en Vertex AI. Verifica los permisos e intenta de nuevo.",
      },
      { status: 500 }
    );
  }
}
