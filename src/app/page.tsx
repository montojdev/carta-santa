"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CartaResumenFirestore } from "@/lib/firestore";

const MAX_CARACTERES = 500;

interface SugerenciaRapida {
  etiqueta: string;
  texto: string;
}

const SUGERENCIAS_RAPIDAS: SugerenciaRapida[] = [
  {
    etiqueta: "Agradecer por este año",
    texto:
      "Querido Santa, este año quiero agradecer por mi familia, mis amigos y todos los momentos felices que compartimos juntos.",
  },
  {
    etiqueta: "Desear alegría y paz",
    texto:
      "Hola Santa, mi mayor deseo para esta Navidad es mucha salud, paz y alegría para todas las personas que quiero.",
  },
  {
    etiqueta: "Pedir un regalo especial",
    texto:
      "Querido Santa, me he esforzado mucho este año y me haría muy feliz recibir un libro de aventuras o un juego para compartir en casa.",
  },
  {
    etiqueta: "Saludar a los elfos y Rodolfo",
    texto:
      "¡Hola Santa! Mándales un abrazo enorme a los elfos del taller y dale una zanahoria extra a Rodolfo antes del gran viaje en trineo.",
  },
];

type TabActiva = "postal" | "recientes";

interface CopoNieve {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  opacity: number;
  drift: string;
  soloDesktop?: boolean;
}

const COPOS_NIEVE: CopoNieve[] = [
  { id: 1, left: "4%", size: 5, duration: "13s", delay: "-2s", opacity: 0.45, drift: "18px" },
  { id: 2, left: "11%", size: 4, duration: "16s", delay: "-9s", opacity: 0.35, drift: "-14px", soloDesktop: true },
  { id: 3, left: "18%", size: 6, duration: "14s", delay: "-5s", opacity: 0.4, drift: "22px" },
  { id: 4, left: "26%", size: 4, duration: "18s", delay: "-11s", opacity: 0.3, drift: "-16px", soloDesktop: true },
  { id: 5, left: "34%", size: 5, duration: "15s", delay: "-3s", opacity: 0.4, drift: "14px" },
  { id: 6, left: "42%", size: 6, duration: "17s", delay: "-13s", opacity: 0.35, drift: "-20px", soloDesktop: true },
  { id: 7, left: "49%", size: 4, duration: "13.5s", delay: "-7s", opacity: 0.4, drift: "16px" },
  { id: 8, left: "57%", size: 5, duration: "16.5s", delay: "-1s", opacity: 0.35, drift: "-12px", soloDesktop: true },
  { id: 9, left: "64%", size: 6, duration: "14.5s", delay: "-10s", opacity: 0.45, drift: "20px" },
  { id: 10, left: "72%", size: 4, duration: "18.5s", delay: "-4s", opacity: 0.3, drift: "-18px", soloDesktop: true },
  { id: 11, left: "79%", size: 5, duration: "15.5s", delay: "-8s", opacity: 0.4, drift: "15px" },
  { id: 12, left: "86%", size: 6, duration: "13.8s", delay: "-6s", opacity: 0.45, drift: "-15px", soloDesktop: true },
  { id: 13, left: "92%", size: 4, duration: "17s", delay: "-12s", opacity: 0.35, drift: "12px" },
  { id: 14, left: "97%", size: 5, duration: "15s", delay: "-2.5s", opacity: 0.4, drift: "-16px", soloDesktop: true },
];

function formatearFecha(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function HomePage() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");
  const [tabActiva, setTabActiva] = useState<TabActiva>("postal");

  const [enviando, setEnviando] = useState(false);
  const [cargandoRecientes, setCargandoRecientes] = useState(true);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [errorRecientes, setErrorRecientes] = useState<string | null>(null);

  const [cartaActual, setCartaActual] =
    useState<CartaResumenFirestore | null>(null);
  const [cartasRecientes, setCartasRecientes] = useState<
    CartaResumenFirestore[]
  >([]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const obtenerCartas = useCallback(async () => {
    const res = await fetch("/api/cartas", { cache: "no-store" });
    if (!res.ok) {
      throw new Error("No se pudieron cargar las cartas recientes.");
    }
    const data = (await res.json()) as { cartas?: CartaResumenFirestore[] };
    return Array.isArray(data.cartas) ? data.cartas : [];
  }, []);

  const cargarCartasRecientes = useCallback(async () => {
    setCargandoRecientes(true);
    setErrorRecientes(null);
    try {
      const cartas = await obtenerCartas();
      setCartasRecientes(cartas);
    } catch {
      setErrorRecientes(
        "No pudimos consultar el buzón en este momento. Intenta de nuevo."
      );
    } finally {
      setCargandoRecientes(false);
    }
  }, [obtenerCartas]);

  useEffect(() => {
    let activo = true;
    obtenerCartas()
      .then((cartas) => {
        if (activo) {
          setCartasRecientes(cartas);
          setErrorRecientes(null);
        }
      })
      .catch(() => {
        if (activo) {
          setErrorRecientes(
            "No pudimos consultar el buzón en este momento. Intenta de nuevo."
          );
        }
      })
      .finally(() => {
        if (activo) {
          setCargandoRecientes(false);
        }
      });

    return () => {
      activo = false;
    };
  }, [obtenerCartas]);

  function aplicarSugerencia(texto: string) {
    setErrorForm(null);
    setCarta(texto.slice(0, MAX_CARACTERES));
    textareaRef.current?.focus();
  }

  async function manejarEnvio(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorForm(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setErrorForm(
        "Por favor completa tu nombre, tu ciudad y tu carta para Santa antes de enviarla."
      );
      return;
    }

    if (cartaLimpia.length > MAX_CARACTERES) {
      setErrorForm(
        `Tu carta no puede superar los ${MAX_CARACTERES} caracteres.`
      );
      return;
    }

    setEnviando(true);
    setTabActiva("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        }),
      });

      const data = (await res.json()) as {
        respuesta?: string;
        id?: string;
        createdAt?: string;
        error?: string;
      };

      if (!res.ok || !data.respuesta) {
        setErrorForm(
          data.error ?? "Ocurrió un problema al enviar tu carta al Polo Norte."
        );
        return;
      }

      const registro: CartaResumenFirestore = {
        id: data.id ?? crypto.randomUUID(),
        nombre: nombreLimpio,
        ciudad: ciudadLimpia,
        respuesta: data.respuesta,
        createdAt: data.createdAt ?? new Date().toISOString(),
      };

      setCartaActual(registro);
      if (data.id) {
        setCartasRecientes((prev) =>
          [registro, ...prev.filter((item) => item.id !== registro.id)].slice(
            0,
            20
          )
        );
      }
      setCarta("");
    } catch {
      setErrorForm(
        "No pudimos conectar con el taller del Polo Norte. Intenta nuevamente."
      );
    } finally {
      setEnviando(false);
    }
  }

  const caracteresRestantes = MAX_CARACTERES - carta.length;

  return (
    <div className="relative flex-1 flex flex-col yellow-black-bg text-[#FAFAFA]">
      {/* Nieve sutil en segundo plano (acelerada por GPU y reducida en móvil) */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        {COPOS_NIEVE.map((copo) => (
          <span
            key={copo.id}
            className={`snowflake absolute top-0 rounded-full bg-[#FEF08A]/75 shadow-[0_0_6px_rgba(250,204,21,0.55)] ${
              copo.soloDesktop ? "hidden sm:block" : ""
            }`}
            style={
              {
                left: copo.left,
                width: `${copo.size}px`,
                height: `${copo.size}px`,
                opacity: copo.opacity,
                animationDuration: copo.duration,
                animationDelay: copo.delay,
                "--snow-drift": copo.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Franja decorativa superior */}
      <div className="relative z-10 h-3 w-full postcard-airmail-border" aria-hidden="true" />

      <header className="relative z-10 border-b border-[#FACC15]/40 bg-[#09090B]/95 text-[#FAFAFA] shadow-md">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FACC15] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#09090B]">
                <span aria-hidden="true">✦</span>
                <span>Servicio Postal del Polo Norte</span>
              </div>
              <h1 className="mt-2.5 font-serif text-3xl font-bold tracking-tight text-[#FAFAFA] sm:text-4xl">
                La <span className="text-[#FACC15]">Correspondencia</span> de
                Santa
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-[#D4D4D8] sm:text-base">
                Escribe tus deseos, agradecimientos o saludos navideños y recibe
                una postal directa desde el taller de Santa Claus.
              </p>
            </div>

            <div className="hidden sm:flex items-center gap-3 rounded-xl border border-[#FACC15]/45 bg-[#141418] px-4 py-2.5 text-right shadow-xs">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#FACC15]">
                  Ruta de Trineo Activa
                </p>
                <p className="text-xs text-[#D4D4D8]">
                  Entrega inmediata por elfos carteros
                </p>
              </div>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FACC15] text-[#09090B]"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-5 w-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-start">
          {/* Panel Izquierdo: Formulario */}
          <section
            aria-labelledby="titulo-formulario"
            className="lg:col-span-5 rounded-2xl border border-[#FACC15]/40 dark-card-surface p-5 shadow-[0_12px_32px_rgba(0,0,0,0.5)] sm:p-6"
          >
            <div className="border-b border-[#27272A] pb-4">
              <h2
                id="titulo-formulario"
                className="font-serif text-xl font-bold text-[#FACC15] sm:text-2xl"
              >
                Escribe tu carta
              </h2>
              <p className="mt-1 text-sm text-[#D4D4D8]">
                Completa los tres campos para que los elfos la entreguen a
                tiempo.
              </p>
            </div>

            <form onSubmit={manejarEnvio} className="mt-5 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="nombre"
                  className="block text-sm font-semibold text-[#FAFAFA]"
                >
                  Tu nombre
                </label>
                <input
                  id="nombre"
                  name="nombre"
                  type="text"
                  required
                  maxLength={80}
                  value={nombre}
                  onChange={(e) => {
                    setNombre(e.target.value);
                    if (errorForm) setErrorForm(null);
                  }}
                  placeholder="Ej. Sofía Martínez"
                  className="mt-1.5 w-full rounded-xl border border-[#3F3F46] bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] shadow-2xs transition focus:border-[#FACC15] focus:outline-none focus:ring-2 focus:ring-[#FACC15]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="ciudad"
                  className="block text-sm font-semibold text-[#FAFAFA]"
                >
                  Tu ciudad
                </label>
                <input
                  id="ciudad"
                  name="ciudad"
                  type="text"
                  required
                  maxLength={80}
                  value={ciudad}
                  onChange={(e) => {
                    setCiudad(e.target.value);
                    if (errorForm) setErrorForm(null);
                  }}
                  placeholder="Ej. Guadalajara"
                  className="mt-1.5 w-full rounded-xl border border-[#3F3F46] bg-[#0B0B0E] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] shadow-2xs transition focus:border-[#FACC15] focus:outline-none focus:ring-2 focus:ring-[#FACC15]/30"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="carta"
                    className="block text-sm font-semibold text-[#FAFAFA]"
                  >
                    Tu carta para Santa
                  </label>
                  <span
                    className={`text-xs font-semibold ${
                      caracteresRestantes <= 40
                        ? "text-[#FACC15]"
                        : "text-[#A1A1AA]"
                    }`}
                  >
                    {carta.length}/{MAX_CARACTERES}
                  </span>
                </div>
                <textarea
                  ref={textareaRef}
                  id="carta"
                  name="carta"
                  required
                  rows={5}
                  maxLength={MAX_CARACTERES}
                  value={carta}
                  onChange={(e) => {
                    setCarta(e.target.value);
                    if (errorForm) setErrorForm(null);
                  }}
                  placeholder="Querido Santa, este año me gustaría contarte..."
                  className="mt-1.5 w-full resize-y rounded-xl border border-[#3F3F46] bg-[#0B0B0E] px-3.5 py-2.5 text-sm leading-relaxed text-[#FAFAFA] placeholder:text-[#71717A] shadow-2xs transition focus:border-[#FACC15] focus:outline-none focus:ring-2 focus:ring-[#FACC15]/30"
                />
              </div>

              {/* Chips de sugerencias rápidas */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#A1A1AA]">
                  Sugerencias rápidas
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                    <button
                      key={sugerencia.etiqueta}
                      type="button"
                      onClick={() => aplicarSugerencia(sugerencia.texto)}
                      className="rounded-full border border-[#FACC15]/50 bg-[#1D1A0E] px-3 py-1.5 text-xs font-semibold text-[#FDE047] transition hover:border-[#FACC15] hover:bg-[#FACC15] hover:text-[#09090B] focus:outline-none focus:ring-2 focus:ring-[#FACC15]/40 cursor-pointer"
                    >
                      + {sugerencia.etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              {errorForm && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#EF4444]/40 bg-[#2A1215] px-3.5 py-2.5 text-sm font-medium text-[#FCA5A5]"
                >
                  {errorForm}
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FACC15] px-4 py-3 text-sm font-bold text-[#09090B] shadow-sm transition hover:bg-[#EAB308] focus:outline-none focus:ring-2 focus:ring-[#FACC15] focus:ring-offset-2 focus:ring-offset-[#141418] disabled:cursor-not-allowed disabled:opacity-65 cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                  />
                </svg>
                <span>
                  {enviando
                    ? "Enviando al Polo Norte..."
                    : "Enviar carta al Polo Norte"}
                </span>
              </button>
            </form>
          </section>

          {/* Panel Derecho: Buzón Postal Navideño */}
          <section
            aria-labelledby="titulo-buzon"
            className="lg:col-span-7 rounded-2xl border border-[#FACC15]/40 dark-card-surface shadow-[0_12px_32px_rgba(0,0,0,0.5)] overflow-hidden"
          >
            <div className="border-b border-[#27272A] bg-[#0D0D10] px-5 pt-5 pb-0 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="titulo-buzon"
                  className="font-serif text-xl font-bold text-[#FAFAFA] sm:text-2xl"
                >
                  Buzón Postal Navideño
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FACC15]/50 bg-[#1D1A0E] px-3 py-1 text-xs font-semibold text-[#FACC15]">
                  <span
                    className="h-2 w-2 rounded-full bg-[#FACC15]"
                    aria-hidden="true"
                  />
                  Polo Norte conectado
                </span>
              </div>

              <div
                role="tablist"
                aria-label="Secciones del buzón postal"
                className="mt-4 flex gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tabActiva === "postal"}
                  onClick={() => setTabActiva("postal")}
                  className={`rounded-t-xl border border-b-0 px-4 py-2.5 text-sm font-bold transition cursor-pointer ${
                    tabActiva === "postal"
                      ? "border-[#FACC15]/50 bg-[#FACC15] text-[#09090B]"
                      : "border-transparent bg-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  Postal de Santa
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tabActiva === "recientes"}
                  onClick={() => setTabActiva("recientes")}
                  className={`inline-flex items-center gap-2 rounded-t-xl border border-b-0 px-4 py-2.5 text-sm font-bold transition cursor-pointer ${
                    tabActiva === "recientes"
                      ? "border-[#FACC15]/50 bg-[#FACC15] text-[#09090B]"
                      : "border-transparent bg-transparent text-[#A1A1AA] hover:text-[#FAFAFA]"
                  }`}
                >
                  <span>Cartas recientes</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      tabActiva === "recientes"
                        ? "bg-[#09090B] text-[#FACC15]"
                        : "bg-[#27272A] text-[#FACC15]"
                    }`}
                  >
                    {cartasRecientes.length}
                  </span>
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              {tabActiva === "postal" ? (
                enviando ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#FACC15]/50 bg-[#0D0D10] px-6 py-14 text-center"
                  >
                    <div className="animate-float-sleigh flex h-16 w-16 items-center justify-center rounded-full bg-[#FACC15] text-[#09090B]">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="h-8 w-8"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        />
                      </svg>
                    </div>
                    <p className="mt-4 font-serif text-xl font-bold text-[#FACC15]">
                      Los elfos están entregando tu carta...
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-[#D4D4D8]">
                      Rodolfo está iluminando el camino hacia el taller para que
                      Santa firme tu postal.
                    </p>
                  </div>
                ) : cartaActual ? (
                  <article
                    aria-label="Postal de respuesta de Santa"
                    className="rounded-2xl p-1.5 postcard-airmail-border shadow-lg"
                  >
                    <div className="rounded-xl border border-[#FACC15]/40 bg-[#111114] p-5 sm:p-7">
                      {/* Cabecera de postal */}
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#27272A] pb-4">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#FACC15]">
                            Correo Aéreo • Polo Norte
                          </p>
                          <h3 className="mt-1 font-serif text-lg font-bold text-[#FAFAFA]">
                            Para: {cartaActual.nombre}
                          </h3>
                          <p className="text-sm text-[#D4D4D8]">
                            Destino: {cartaActual.ciudad}
                          </p>
                        </div>

                        {/* Sello y matasellos */}
                        <div className="flex items-center gap-3">
                          <div
                            className="hidden sm:flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-dashed border-[#FACC15]/80 text-center text-[10px] font-bold uppercase leading-tight text-[#FACC15] -rotate-12"
                            aria-hidden="true"
                          >
                            <span>Polo Norte</span>
                            <span>★ 25 Dic ★</span>
                          </div>
                          <div
                            className="flex h-16 w-14 flex-col items-center justify-center rounded-md border-2 border-[#FACC15] bg-[#1D1A0E] p-1 text-center shadow-2xs"
                            aria-hidden="true"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="#FACC15"
                              className="h-7 w-7"
                            >
                              <path d="M12 2L6.5 10h3L5 17h5.5v4h3v-4H19l-4.5-7h3L12 2z" />
                            </svg>
                            <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FDE047]">
                              Navidad
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Cuerpo de la respuesta */}
                      <div className="mt-5 font-serif text-base leading-relaxed text-[#F4F4F5] whitespace-pre-line">
                        {cartaActual.respuesta}
                      </div>

                      {/* Pie de postal */}
                      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#27272A] pt-4 text-xs text-[#A1A1AA]">
                        <span>
                          Sellado en el taller de Santa •{" "}
                          {formatearFecha(cartaActual.createdAt)}
                        </span>
                        <span className="font-semibold text-[#FACC15]">
                          Entrega certificada por los elfos
                        </span>
                      </div>
                    </div>
                  </article>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#FACC15]/40 bg-[#0D0D10] px-6 py-14 text-center">
                    <div
                      className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FACC15] text-[#09090B]"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="h-7 w-7"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M21 8v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8m18 0l-9 6-9-6m18 0l-9-5-9 5"
                        />
                      </svg>
                    </div>
                    <h3 className="mt-4 font-serif text-xl font-bold text-[#FAFAFA]">
                      Tu postal aparecerá aquí
                    </h3>
                    <p className="mt-2 max-w-md text-sm text-[#D4D4D8]">
                      Escribe tu carta en el panel izquierdo y presiona{" "}
                      <span className="font-semibold text-[#FACC15]">
                        &ldquo;Enviar carta al Polo Norte&rdquo;
                      </span>{" "}
                      para recibir la respuesta personalizada de Santa.
                    </p>
                  </div>
                )
              ) : (
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <p className="text-sm text-[#D4D4D8]">
                      Últimas cartas enviadas al taller de Santa.
                    </p>
                    <button
                      type="button"
                      onClick={() => void cargarCartasRecientes()}
                      className="rounded-lg border border-[#FACC15]/50 bg-[#1D1A0E] px-3 py-1.5 text-xs font-semibold text-[#FACC15] transition hover:bg-[#FACC15] hover:text-[#09090B] cursor-pointer"
                    >
                      Actualizar
                    </button>
                  </div>

                  {errorRecientes && (
                    <div
                      role="alert"
                      className="mb-4 rounded-xl border border-[#EF4444]/40 bg-[#2A1215] px-3.5 py-2.5 text-sm text-[#FCA5A5]"
                    >
                      {errorRecientes}
                    </div>
                  )}

                  {cargandoRecientes ? (
                    <div className="space-y-3" aria-busy="true">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="h-24 animate-pulse rounded-xl border border-[#27272A] bg-[#0D0D10]"
                        />
                      ))}
                    </div>
                  ) : cartasRecientes.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#FACC15]/40 bg-[#0D0D10] px-6 py-12 text-center">
                      <p className="font-serif text-lg font-semibold text-[#FAFAFA]">
                        Aún no hay cartas en el buzón
                      </p>
                      <p className="mt-1 text-sm text-[#D4D4D8]">
                        Sé la primera persona en enviar una carta al Polo Norte
                        hoy.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {cartasRecientes.map((item) => (
                        <li
                          key={item.id}
                          className="rounded-xl border border-[#27272A] bg-[#0D0D10] p-4 transition hover:border-[#FACC15]/60"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[#FAFAFA]">
                                {item.nombre}
                              </span>
                              <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-xs font-bold text-[#09090B]">
                                {item.ciudad}
                              </span>
                            </div>
                            <span className="text-xs text-[#A1A1AA]">
                              {formatearFecha(item.createdAt)}
                            </span>
                          </div>

                          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#E4E4E7]">
                            {item.respuesta}
                          </p>

                          <div className="mt-3 flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setCartaActual(item);
                                setTabActiva("postal");
                              }}
                              className="text-xs font-semibold text-[#FACC15] underline-offset-4 hover:underline cursor-pointer"
                            >
                              Ver postal de Santa →
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <footer className="relative z-10 border-t border-[#FACC15]/35 bg-[#09090B] py-4 text-center text-xs text-[#A1A1AA]">
        La Correspondencia de Santa • Taller del Polo Norte • Listo para Cloud
        Run
      </footer>
    </div>
  );
}
