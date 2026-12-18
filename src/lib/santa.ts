export const MAX_CARTA_LENGTH = 500;
export const MAX_CARTAS_MEMORIA = 50;

export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaRegistro {
  id: string;
  nombre: string;
  ciudad: string;
  carta: string;
  respuesta: string;
  creadaEn: string;
}

type PlantillaSanta = (datos: {
  nombre: string;
  ciudad: string;
  detalleCarta: string;
}) => string;

const PLANTILLAS_SANTA: PlantillaSanta[] = [
  ({ nombre, ciudad, detalleCarta }) =>
    `¡Jo, jo, jo! Querido/a ${nombre}:

Muchas gracias por tu hermosa carta enviada desde ${ciudad}. Acabo de leerla junto a la chimenea del Polo Norte mientras los elfos terminan de envolver los últimos paquetes con mucho cariño.

${detalleCarta}He anotado tu mensaje en mi gran libro dorado. Rodolfo ya está practicando su vuelo nocturno para que su nariz roja ilumine el camino de nuestro trineo hasta ${ciudad} sin ningún contratiempo.

Sigue compartiendo alegría con quienes te rodean. ¡Muy pronto nos veremos bajo las estrellas de Navidad!

Con todo mi afecto,
Santa Claus`,

  ({ nombre, ciudad, detalleCarta }) =>
    `¡Feliz Navidad anticipada, ${nombre}!

Qué alegría tan grande recibir noticias tuyas desde ${ciudad}. Tu carta llegó volando hasta el taller y los elfos hicieron una pausa entre risas y villancicos para escuchar cada palabra que escribiste.

${detalleCarta}Quiero agradecerte de corazón por tomarte el tiempo de escribirme. En el establo, Rodolfo y los demás renos ya están listos, y el trineo brilla recién pulido para cruzar el cielo rumbo a ${ciudad}.

Mantén viva esa magia navideña en tu hogar. ¡Un abrazo enorme desde el Polo Norte!

Tu amigo,
Santa Claus`,

  ({ nombre, ciudad, detalleCarta }) =>
    `Estimado/a ${nombre}, saludos desde el Polo Norte:

¡Gracias por tu maravillosa carta desde ${ciudad}! La encontré esta mañana sobre mi escritorio, acompañada de una taza de chocolate caliente que prepararon los elfos después de revisar la lista de buenos deseos.

${detalleCarta}Me llena de ilusión saber que la magia de la Navidad también brilla en ${ciudad}. Cuando llegue la Nochebuena, Rodolfo guiará el trineo por encima de las nubes para llevar esperanza, paz y sonrisas hasta tu puerta.

No olvides dejar un poco de alegría en el corazón cada día.

Con cariño navideño,
Santa Claus`,

  ({ nombre, ciudad, detalleCarta }) =>
    `¡Ho, ho, ho! Hola, ${nombre}:

Muchísimas gracias por escribirme desde ${ciudad}. Los elfos carteros llegaron muy emocionados con tu sobre y me pidieron leerlo en voz alta en medio del taller de juguetes.

${detalleCarta}Cada palabra tuya nos da energía para seguir trabajando con dedicación. Rodolfo ya tiene su bufanda lista y el trineo está cargado de buenos deseos para emprender el viaje hacia ${ciudad}.

Deseo que esta temporada esté llena de luz, abrazos sinceros y momentos inolvidables para ti y los tuyos.

Siempre tuyo,
Santa Claus`,

  ({ nombre, ciudad, detalleCarta }) =>
    `Querido/a ${nombre} en ${ciudad}:

Gracias por hacerme llegar tu carta tan especial. Aquí en el Polo Norte cae una nieve suave, pero tu mensaje nos trajo un calorcito único que alegró a todos los elfos del taller.

${detalleCarta}He guardado tu carta junto a los recuerdos más valiosos de esta Navidad. Prometo que Rodolfo y todo el equipo del trineo volarán con rumbo firme hacia ${ciudad} en la noche más mágica del año.

Sigue soñando en grande y cuidando a quienes quieres.

Con todo el espíritu navideño,
Santa Claus`,
];

function extraerDetalleCarta(carta: string): string {
  const limpia = carta.replace(/\s+/g, " ").trim();
  if (!limpia) {
    return "";
  }
  const extracto =
    limpia.length > 90 ? `${limpia.slice(0, 87).trimEnd()}...` : limpia;
  return `Me conmovió leer cuando me contaste: "${extracto}". `;
}

/**
 * Genera una respuesta cálida y festiva de Santa Claus en español.
 *
 * Diseñada con firma asíncrona para poder reemplazarse fácilmente en el futuro
 * por una llamada a un modelo de IA sin cambiar el contrato de la API.
 */
export async function generarRespuesta({
  nombre,
  ciudad,
  carta,
}: CartaInput): Promise<string> {
  const indice = Math.floor(Math.random() * PLANTILLAS_SANTA.length);
  const plantilla = PLANTILLAS_SANTA[indice];
  const detalleCarta = extraerDetalleCarta(carta);

  return plantilla({
    nombre: nombre.trim(),
    ciudad: ciudad.trim(),
    detalleCarta,
  });
}

const globalForSanta = globalThis as typeof globalThis & {
  __santaCartas?: CartaRegistro[];
};

function getStore(): CartaRegistro[] {
  if (!globalForSanta.__santaCartas) {
    globalForSanta.__santaCartas = [];
  }
  return globalForSanta.__santaCartas;
}

export function guardarCarta(
  input: CartaInput,
  respuesta: string
): CartaRegistro {
  const registro: CartaRegistro = {
    id: crypto.randomUUID(),
    nombre: input.nombre.trim(),
    ciudad: input.ciudad.trim(),
    carta: input.carta.trim(),
    respuesta,
    creadaEn: new Date().toISOString(),
  };

  const store = getStore();
  store.unshift(registro);
  if (store.length > MAX_CARTAS_MEMORIA) {
    store.length = MAX_CARTAS_MEMORIA;
  }

  return registro;
}

export function obtenerCartasRecientes(): CartaRegistro[] {
  return [...getStore()];
}
