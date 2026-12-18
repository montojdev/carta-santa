import { FieldValue, Firestore, Timestamp } from "@google-cloud/firestore";

export const CARTAS_COLLECTION = "cartas";
const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT ?? "gdp-event-jjxrdg";

export interface GuardarCartaFirestoreInput {
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
}

export interface CartaResumenFirestore {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

const globalForFirestore = globalThis as typeof globalThis & {
  __santaFirestore?: Firestore;
};

function getFirestoreClient(): Firestore {
  if (!globalForFirestore.__santaFirestore) {
    globalForFirestore.__santaFirestore = new Firestore({
      projectId: PROJECT_ID,
    });
  }
  return globalForFirestore.__santaFirestore;
}

function serializarTimestamp(valor: unknown): string {
  if (valor instanceof Timestamp) {
    return valor.toDate().toISOString();
  }
  if (valor instanceof Date) {
    return valor.toISOString();
  }
  if (typeof valor === "string" && valor.trim()) {
    return valor;
  }
  return new Date().toISOString();
}

export async function guardarCartaEnFirestore({
  nombre,
  ciudad,
  carta,
  respuesta,
}: GuardarCartaFirestoreInput): Promise<{ id: string; createdAt: string }> {
  const db = getFirestoreClient();
  const docRef = await db.collection(CARTAS_COLLECTION).add({
    nombre,
    ciudad,
    carta,
    respuesta,
    createdAt: FieldValue.serverTimestamp(),
  });

  return {
    id: docRef.id,
    createdAt: new Date().toISOString(),
  };
}

export async function obtenerCartasRecientesFirestore(
  limite = 20
): Promise<CartaResumenFirestore[]> {
  const db = getFirestoreClient();
  const snapshot = await db
    .collection(CARTAS_COLLECTION)
    .orderBy("createdAt", "desc")
    .limit(limite)
    .select("nombre", "ciudad", "respuesta", "createdAt")
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      nombre: typeof data.nombre === "string" ? data.nombre : "",
      ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
      respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
      createdAt: serializarTimestamp(data.createdAt),
    };
  });
}
