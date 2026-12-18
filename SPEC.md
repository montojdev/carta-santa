# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web interactiva con temática navideña que permite a cualquier persona escribir una carta a Santa Claus (indicando su nombre, su ciudad y su mensaje), enviarla al "Polo Norte" y recibir de inmediato una postal personalizada, además de consultar las cartas enviadas recientemente.

El proyecto está pensado como una base limpia, responsiva y lista para contenedorizarse y desplegarse en **Google Cloud Run**.

---

## 2. Stack técnico

- **Framework**: Next.js `16.5.1` (App Router, Turbopack, `output: "standalone"`)
- **Lenguaje**: TypeScript (`^5`)
- **UI y Estilos**: React `19.3.1` + Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **Tipografías**: Google Fonts vía `next/font/google` (`Plus Jakarta Sans` y `Lora`)
- **Runtime / Contenedor**: Node.js `22` (`node:22-alpine` en Docker)
- **Despliegue objetivo**: Google Cloud Run (puerto `8080`, `HOSTNAME="0.0.0.0"`)

---

## 3. Funcionalidades

### Formulario (`src/app/page.tsx`)
- Diseño en dos paneles (apilado en móvil y dos columnas en escritorio).
- **Tres campos obligatorios**:
  - **Tu nombre** (`input` de texto).
  - **Tu ciudad** (`input` de texto).
  - **Tu carta para Santa** (`textarea` con límite de `500` caracteres y contador en vivo `X/500`).
- **Chips de sugerencias rápidas**: 4 botones que rellenan el área de texto con mensajes predefinidos (agradecimiento, buenos deseos, regalo especial o saludo a los elfos y Rodolfo) listos para personalizar.
- **Validación**: tanto en cliente como en servidor (campos vacíos y límite de `500` caracteres), con mensajes de error claros.
- **Botón de envío**: `"Enviar carta al Polo Norte"`, con estado deshabilitado mientras se procesa la solicitud.
- **Ambiente invernal**: animación sutil de nieve cayendo en segundo plano (`z-0`, `pointer-events-none`), acelerada por GPU con CSS (`transform: translate3d`), reducida a la mitad en pantallas móviles y desactivada automáticamente si el usuario prefiere movimiento reducido (`prefers-reduced-motion`).

### Postal (`src/app/page.tsx` + `src/app/api/carta/route.ts` + `src/lib/santa.ts`)
- Al enviar la carta, se activa la pestaña **"Postal de Santa"** y se muestra el estado de carga **`"Los elfos están entregando tu carta..."`**.
- Una vez recibida la respuesta de `POST /api/carta`, se despliega una postal navideña con:
  - Borde estilo correo aéreo (rojo oscuro, verde pino, dorado y papel pergamino).
  - Cabecera con destinatario (`nombre` y `ciudad`), timbre navideño y matasellos del Polo Norte.
  - Cuerpo de respuesta cálido generado por `generarRespuesta({ nombre, ciudad, carta })` usando una de 5 plantillas en español que mencionan al remitente, su ciudad, los elfos, Rodolfo y el trineo.

### Cartas recientes (`src/app/page.tsx` + `GET /api/carta`)
- Pestaña **"Cartas recientes"** con contador de cartas registradas.
- Consulta `GET /api/carta` al cargar la página y ofrece botón de actualización manual; además, las cartas recién enviadas se añaden de inmediato a la lista.
- Permite abrir cualquier carta reciente en formato postal mediante **"Ver postal de Santa →"**.

---

## 4. Estructura de archivos

```text
.
├── .dockerignore              # Excluye node_modules, .next, .git, .env* y logs del contexto Docker
├── .gcloudignore              # Excluye node_modules, .next, .git, .env* y logs al desplegar en GCP
├── .gitignore                 # Reglas estándar de Next.js (incluye .env*)
├── Dockerfile                 # Build multi-etapa (deps, builder, runner) escuchando en 0.0.0.0:8080
├── next.config.ts             # Configuración Next.js con output: "standalone"
├── package.json               # Dependencias y scripts (dev, build, start, lint)
├── tsconfig.json              # Configuración de TypeScript
├── SPEC.md                    # Especificación técnica del proyecto
└── src/
    ├── app/
    │   ├── globals.css        # Estilos base, textura de papel antiguo y borde de postal
    │   ├── layout.tsx         # Layout raíz (idioma es, fuentes Lora y Plus Jakarta Sans)
    │   ├── page.tsx           # Interfaz principal en dos paneles (formulario + buzón)
    │   └── api/
    │       └── carta/
    │           └── route.ts   # Endpoints GET y POST para cartas y respuestas de Santa
    └── lib/
        └── santa.ts           # Plantillas, generarRespuesta() y almacén en memoria
```

---

## 5. Cómo correr en local

### Requisitos previos
- Node.js `20+` (desarrollado y probado con Node.js `v22.23.1`) y `npm`.

### Modo desarrollo
1. Instalar dependencias (si aún no están instaladas):
   ```bash
   npm install
   ```
2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   O en el puerto `8080` explícitamente:
   ```bash
   npx next dev -p 8080 -H 127.0.0.1
   ```
3. Abrir `http://localhost:3000` (o `http://127.0.0.1:8080`).

### Verificación de tipos, lint y build de producción
```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 6. Cómo desplegar en Google Cloud Run

La aplicación incluye `output: "standalone"` en `next.config.ts`, un `Dockerfile` multi-etapa optimizado (que ejecuta `node server.js` con usuario no-root `nextjs` en `0.0.0.0:8080`) y los archivos `.dockerignore` / `.gcloudignore`.

### Despliegue directo desde el código fuente
Con Google Cloud CLI (`gcloud`) autenticado y el proyecto configurado:

```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

> Cloud Build utilizará el `Dockerfile` del repositorio, empaquetará la salida `standalone` de Next.js y desplegará el servicio escuchando en el puerto `8080`.

---

## 7. Decisiones tomadas

1. **Respuestas prediseñadas con interfaz preparada para IA (`src/lib/santa.ts`)**:
   - `generarRespuesta({ nombre, ciudad, carta })` selecciona una de 5 plantillas festivas en español sin depender de APIs externas ni credenciales.
   - La función ya tiene firma asíncrona (`Promise<string>`) para poder sustituir su implementación por una llamada a un modelo de IA sin modificar `src/app/api/carta/route.ts`.
2. **Almacenamiento en memoria del servidor**:
   - Las cartas se guardan en un arreglo en memoria (`globalThis.__santaCartas`) con un tope de `MAX_CARTAS_MEMORIA = 50` registros más recientes para evitar crecimiento indefinido de memoria.
   - Al reiniciar el servidor o escalar instancias en Cloud Run, la lista se reinicia.
3. **Renderizado dinámico en `GET /api/carta`**:
   - Dado que `next.config.ts` tiene `cacheComponents: true` habilitado, el endpoint `GET` invoca `await connection()` de `next/server` y devuelve `Cache-Control: no-store` para garantizar que siempre lea el estado actual en memoria en tiempo de petición y no se prerenderice estáticamente en el build.
4. **Estética de papel antiguo y alto contraste**:
   - Paleta basada en rojo oscuro (`#6B1218`), verde pino (`#123D26`), dorado (`#C59B38` / `#B8862D`) y fondo de papel de carta envejecido (`#F1E6D0` / `#FBF5E8`) con tinta oscura (`#1E1610`) para asegurar legibilidad en móvil y escritorio.

---

## 8. Pendientes

- **Conectar un modelo de IA**: Reemplazar la lógica de plantillas dentro de `generarRespuesta` en `src/lib/santa.ts` por una llamada a un LLM (por ejemplo, Gemini API / Vertex AI) usando variables de entorno seguras para generar respuestas únicas según el contenido de cada carta.
- **Persistencia permanente**: Sustituir el almacén en memoria (`guardarCarta` y `obtenerCartasRecientes` en `src/lib/santa.ts`) por una base de datos persistente (como Cloud Firestore, Cloud SQL o Supabase) para conservar las cartas entre reinicios y múltiples réplicas de Cloud Run.
- **Pruebas automatizadas**: Añadir pruebas unitarias/integración (por ejemplo, con Vitest o Playwright) para validar los flujos de formulario, postal y API.
