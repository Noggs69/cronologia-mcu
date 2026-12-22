# Cronología MCU

Aplicación web que presenta la cronología completa del Universo Cinematográfico de Marvel:
63 títulos (películas, series y especiales) de las seis fases, en orden de estreno o en orden
interno de la ficción, con una explicación original de cada trama y un mapa interactivo de las
conexiones entre títulos.

- **Línea temporal** por etapas de la historia (orden cronológico, el de entrada) o por fases
  (orden de estreno).
- **Ficha de cada título**: póster y fondo, sinopsis, explicación en tres partes, reparto con
  fotos, tráiler oficial, enlace a Marvel.com y conexiones con otros títulos.
- **Mapa de conexiones** con nodos arrastrables y filtros por personaje, fase y tipo de vínculo.
- **Buscador y filtros** por texto, fase, personaje, tipo y año.
- **Progreso**: marca lo que has visto (se guarda en `localStorage`), «Sorpréndeme» y modo sin
  spoilers, activo al entrar para no adelantar la trama.
- **Opinión**: un botón flotante abre un formulario de valoración que se envía a Formspree.
- **Accesible**: teclado, lectores de pantalla, contraste AA y `prefers-reduced-motion`.

> Proyecto de aficionados sin ánimo de lucro, sin relación con Marvel Studios ni con The Walt
> Disney Company. Todos los textos (sinopsis, explicaciones y conexiones) son originales.

## Requisitos

- Node.js 22.12 o superior (probado con Node 24 LTS) y npm.
- Opcional: una clave gratuita de TMDB para ver pósters, fondos y fotos del reparto. Sin ella
  la aplicación funciona igual, con carátulas generadas por CSS.

## Puesta en marcha

```bash
npm install
cp .env.example .env      # en PowerShell: Copy-Item .env.example .env
# edita .env y pega tu credencial de TMDB (ver el apartado siguiente)
npm run dev
```

`npm run dev` arranca a la vez la API (Fastify, puerto 8787) y el cliente (Vite, puerto 5173 o
el siguiente libre). Abre la dirección que muestra Vite en la terminal.

Para probar la versión de producción en local:

```bash
npm run build
npm start                 # sirve API y cliente en http://localhost:8787
```

### Scripts

| Script                        | Qué hace                                                            |
| ----------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                 | API y cliente en modo desarrollo, con recarga automática            |
| `npm run build`               | Comprueba tipos y compila cliente (`dist/client`) y servidor        |
| `npm start`                   | Arranca el servidor compilado                                       |
| `npm run build:static`        | Genera el sitio estático para Cloudflare Pages en `dist/static`     |
| `npm run preview:static`      | Sirve `dist/static` con el emulador local de Cloudflare Pages       |
| `npm run deploy:cloudflare`   | Compila el sitio estático y lo publica en Cloudflare Pages          |
| `npm run deploy:worker`       | Compila el sitio estático y lo publica como Worker de Cloudflare    |
| `npm test`                    | Tests unitarios y de datos con Vitest                               |
| `npm run test:e2e`            | Tests de interfaz con Playwright sobre la compilación de producción |
| `npm run test:e2e:cloudflare` | Los mismos tests sobre la versión estática de Cloudflare Pages      |
| `npm run lint`                | ESLint y comprobación de formato con Prettier                       |
| `npm run format`              | Aplica el formato de Prettier                                       |
| `npm run typecheck`           | Solo comprobación de tipos                                          |
| `npm run verify:trailers`     | Verifica que cada tráiler existe y es de un canal oficial           |

La primera vez que ejecutes los tests de interfaz instala el navegador:
`npx playwright install chromium`.

## Cómo obtener la clave de TMDB

Las imágenes **no están en el repositorio**: se cargan desde el CDN de
[The Movie Database](https://www.themoviedb.org/) a través del servidor.

1. Crea una cuenta gratuita en <https://www.themoviedb.org/signup>.
2. Entra en **Ajustes → API** (<https://www.themoviedb.org/settings/api>) y solicita una clave
   de tipo _Developer_. Es gratuita para uso no comercial.
3. Copia el **Token de acceso de lectura a la API** (empieza por `eyJ…`) y pégalo en `.env`:

   ```ini
   TMDB_ACCESS_TOKEN=eyJhbGciOi...
   ```

   Si prefieres la clave clásica de 32 caracteres, usa `TMDB_API_KEY=...` en su lugar.

4. Reinicia `npm run dev`.

**La clave nunca llega al navegador.** El cliente solo llama a `/api/media`; es el servidor quien
consulta a TMDB, guarda el resultado en memoria (24 h por defecto) y devuelve únicamente las URL
públicas de las imágenes. El archivo `.env` está en `.gitignore`.

La atribución exigida por TMDB aparece en el pie de todas las páginas y cada ficha enlaza a la
página del título en TMDB.

> El dataset guarda el id de TMDB de cada título (revisados uno a uno el 20 de diciembre de
> 2026). El servidor comprueba además que el nombre coincide y, si no, busca por título original
> y año, así que un id equivocado o ausente en un título nuevo no rompe nada. Las fichas que
> corresponden a una temporada concreta usan el póster de esa temporada.

### Si `npm run dev` se cierra nada más arrancar

Si ves el error `Found another Vite dev process for this project`, ya hay otra sesión de
`npm run dev` abierta en otra terminal. Ciérrala con Ctrl+C y vuelve a lanzarlo: solo puede
haber una a la vez.

## Cómo añadir un título nuevo

Todo el contenido vive en [`data/mcu.json`](data/mcu.json). Al arrancar, el servidor lo valida con
Zod (`src/data/schema.ts`) y se niega a iniciar si algo no encaja, indicando el campo exacto.

1. **Personajes.** Si aparece alguno nuevo, añádelo a `characters`:

   ```json
   { "id": "nombre-apellido", "name": "Nombre Apellido", "alias": "Alias heroico" }
   ```

   `alias` puede ser `null`. Los `id` son siempre minúsculas sin tildes separadas por guiones.

2. **Título.** Añade un objeto a `titles`:

   ```json
   {
     "id": "mi-nueva-pelicula",
     "title": "Mi nueva película",
     "originalTitle": "My New Movie",
     "type": "movie",
     "phase": 6,
     "status": "complete",
     "releaseDate": "2027-05-07",
     "runtimeMinutes": 130,
     "episodes": null,
     "season": null,
     "chronologicalOrder": 64,
     "cast": [{ "actor": "Nombre del intérprete", "characterId": "nombre-apellido" }],
     "tmdb": { "id": null, "mediaType": "movie" },
     "posterUrl": null,
     "backdropUrl": null,
     "trailerYoutubeId": null,
     "officialLinks": [{ "kind": "marvel", "url": "https://www.marvel.com/movies/..." }],
     "synopsis": "Presentación breve y sin destripes.",
     "plotExplanation": {
       "whatHappens": "Qué ocurre…",
       "roleInSaga": "Qué papel juega en la saga…",
       "setsUp": "Qué deja preparado…"
     }
   }
   ```

   - `type`: `movie`, `series` o `special`. Las series llevan una entrada por temporada, con
     `episodes` obligatorio y `season` solo cuando hay más de una temporada.
   - `status`: `complete`, o `pending` si todavía no hay explicación (entonces
     `plotExplanation` debe ser `null`).
   - `plotExplanation`: en las películas, las tres partes deben sumar **entre 150 y 250
     palabras**. Escríbelas con tus propias palabras; no copies de wikis ni reseñas.
   - `chronologicalOrder`: posición en la línea interna. Debe ser única y consecutiva; si el
     título va en medio, suma 1 a los que queden detrás.
   - `posterUrl` y `backdropUrl` son siempre `null`: los rellena el servidor con TMDB.
   - `tmdb.id`: el número de la URL del título en TMDB, o `null` para que se busque solo.
   - El año de `releaseDate` debe estar dentro de los años de su fase (`phases`).

3. **Hechos de la línea interna.** Añade al menos uno a `timelineEvents`, con
   `"isPrimary": true` en el que sitúa al título (exactamente uno por título):

   ```json
   {
     "id": "mi-nueva-pelicula-e1",
     "titleId": "mi-nueva-pelicula",
     "label": "Titular del hecho",
     "description": "Una frase que lo explique.",
     "universeYear": 2027,
     "precision": "exact",
     "isPrimary": true,
     "order": 70
   }
   ```

   `order` es la posición global entre todos los hechos (única). Usa `"precision": "approximate"`
   si el año es discutible y `"outside-time"` con `"universeYear": null` si ocurre en otro
   universo.

4. **Conexiones.** Añade a `connections` los vínculos con otros títulos. El origen siempre es el
   título que se estrenó antes:

   ```json
   {
     "id": "avengers-doomsday--mi-nueva-pelicula",
     "source": "avengers-doomsday",
     "target": "mi-nueva-pelicula",
     "type": "direct-consequence",
     "characterIds": ["nombre-apellido"],
     "explanation": "Una o dos frases originales."
   }
   ```

   Tipos: `post-credits`, `returning-character`, `direct-consequence` y `setup`.

5. **Versión.** Actualiza `version` y `updatedAt` al principio del archivo.

6. **Comprueba.** `npm test` valida el esquema, las referencias, el recuento de palabras, el
   orden de las conexiones y la numeración cronológica.

## Cómo recibir los comentarios

El botón «💬 ¿Qué te parece?» envía la valoración a [Formspree](https://formspree.io/), que
reenvía cada comentario a tu correo. El plan gratuito basta para un sitio personal.

1. Crea una cuenta en <https://formspree.io/register>.
2. Pulsa **New form**, ponle un nombre (por ejemplo, «Cronología MCU») e indica el correo
   donde quieres recibir los comentarios.
3. Copia el endpoint del formulario. Tiene esta forma:
   `https://formspree.io/f/xxxxxxxx`.
4. Ábrelo en `src/config/feedback.ts` y sustituye `PEGA_AQUI_TU_ENDPOINT` por esa URL,
   entre las comillas.
5. Vuelve a compilar y publicar (`npm run deploy:cloudflare`, o el despliegue que uses).
6. Envía un comentario de prueba desde la web. Formspree puede pedirte que confirmes el
   formulario la primera vez; hazlo desde el correo que te llegue.

Mientras el endpoint siga siendo el texto de ejemplo, el formulario avisa y no envía nada.
La URL de Formspree es pública: no es una clave secreta. La política de seguridad del sitio
ya permite las peticiones a `https://formspree.io`.

## Cómo actualizar los tráilers

Cada título guarda en `trailerYoutubeId` el id del vídeo oficial en YouTube: los 11 caracteres que
van detrás de `v=` en la URL (`https://www.youtube.com/watch?v=`**`eOrNdBpGMv8`**).

1. Busca el tráiler en un canal oficial (Marvel Entertainment, Marvel Studios, Disney+, Sony
   Pictures…).
2. Comprueba el id antes de guardarlo:

   ```bash
   npm run verify:trailers -- eOrNdBpGMv8
   ```

   El script consulta el servicio público oEmbed de YouTube y confirma que el vídeo existe y
   que lo publica un canal de la lista `OFFICIAL_CHANNELS` de `scripts/verify-trailers.ts`.

3. Pega el id en `trailerYoutubeId` del título en `data/mcu.json`.
4. Ejecuta `npm run verify:trailers` (sin argumentos) para revisar el dataset completo.

Si `trailerYoutubeId` es `null`, la ficha no muestra botón de tráiler. No se toma ningún tráiler
de forma automática de TMDB, porque allí aparecen también vídeos de canales que no son del
estudio. Ahora mismo hay tres títulos en `null` (_Iron Man_, _El increíble Hulk_ y _Iron Man 2_)
porque no se ha encontrado su tráiler en un canal oficial.

Los tráilers se insertan siempre desde `youtube-nocookie.com` y el reproductor no se carga hasta
que se pulsa «Ver tráiler».

## Arquitectura

Un único paquete con tres capas en el cliente y un servidor ligero:

```text
data/mcu.json            Dataset: fases, personajes, títulos, conexiones y hechos
server/                  API Fastify
  app.ts                 Rutas, manejo de errores y entrega del cliente compilado
  config.ts              Lectura y validación de variables de entorno
  securityHeaders.ts     Cabeceras de seguridad (CSP), comunes a servidor y sitio estático
  staticExport.ts        Archivos de la versión estática para Cloudflare Pages
  routes/                /api/health, /api/dataset, /api/media
  services/              Cliente de TMDB, caché con caducidad y carga del dataset
src/
  types/                 Interfaces del modelo de datos
  data/                  Esquemas Zod y validación en tiempo de ejecución
  logic/                 Funciones puras: ordenar, filtrar, progreso, grafo, formato
  services/              Cliente de la API y almacenes persistentes (localStorage)
  hooks/                 Unen datos, lógica y estado para las páginas
  components/            Componentes de presentación, sin lógica de negocio
    ui/                  Piezas reutilizables (botones, póster, esqueletos, avisos…)
    layout/ timeline/ filters/ progress/ title/ graph/
  pages/                 Una por ruta: línea temporal, ficha, mapa y 404
  styles/                Variables de diseño y estilos globales
tests/unit/              Vitest: dataset, lógica, almacenamiento y servidor
tests/e2e/               Playwright: flujos de usuario y accesibilidad (axe)
scripts/
  build-static.ts        Completa el sitio estático: dataset, imágenes y cabeceras
  verify-trailers.ts     Comprueba que los tráilers son de canales oficiales
```

Reglas que se mantienen:

- Los componentes reciben datos ya preparados y emiten eventos; los cálculos están en `logic/`
  (funciones puras con tests) y la orquestación en `hooks/`.
- Las interfaces de `src/types` y los esquemas Zod están enlazados por tipos: si dejan de
  coincidir, el proyecto no compila.
- TypeScript en modo `strict`, sin `any` (lo impide ESLint).

### Modelo de datos

| Entidad         | Campos principales                                                                  |
| --------------- | ----------------------------------------------------------------------------------- |
| `Phase`         | `id` (1–6), `name`, `saga`, `startYear`, `endYear`, `description`                   |
| `Character`     | `id`, `name`, `alias`                                                               |
| `Title`         | datos de estreno, `cast`, `tmdb`, `trailerYoutubeId`, `synopsis`, `plotExplanation` |
| `Connection`    | `source`, `target`, `type`, `characterIds`, `explanation`                           |
| `TimelineEvent` | `titleId`, `universeYear`, `precision`, `isPrimary`, `order`                        |

`TimelineEvent` es independiente del orden de estreno: un mismo título puede tener hechos en
épocas distintas (por ejemplo, _Eternals_ empieza en el 5000 a. C.).

### API del servidor

| Ruta                      | Respuesta                                                     |
| ------------------------- | ------------------------------------------------------------- |
| `GET /api/health`         | Estado, versión del dataset y si hay credenciales de TMDB     |
| `GET /api/dataset`        | El dataset validado                                           |
| `GET /api/media`          | `{ configured, items }` con póster, fondo y fotos del reparto |
| `GET /api/media/:titleId` | Lo mismo para un solo título                                  |

Los errores de TMDB se devuelven como JSON (`{ error, message }`) con código 502 o 503, sin
incluir nunca la clave ni la URL consultada.

## Tests

- **Unitarios (`npm test`)**: validez e integridad del dataset (incluido el recuento de 150–250
  palabras por película y que no haya archivos de imagen o vídeo en el repositorio), lógica de
  ordenación, filtros, progreso y grafo, almacenamiento con datos corruptos, y el servidor con
  un TMDB simulado (caché, búsqueda de respaldo, errores y que la clave no se filtra).
- **Interfaz (`npm run test:e2e`)**: línea temporal, cambio de orden, búsqueda y filtros, ficha,
  tráiler en `youtube-nocookie.com`, progreso persistente, modo sin spoilers, mapa (selección,
  filtros, arrastre y teclado) y análisis de accesibilidad con axe en escritorio y móvil.
  Se ejecutan contra la compilación de producción, con la política de seguridad de contenido
  activa y sin depender de la red.

## Accesibilidad

- Enlace «Saltar al contenido», un único `h1` por página y foco llevado al contenido al navegar.
- Todo se maneja con teclado: el selector de orden son botones de radio nativos, los filtros
  exponen `aria-pressed`, el tráiler es un `<dialog>` modal que se cierra con Escape y los nodos
  del mapa se recorren con Tab y se seleccionan con Intro.
- El mapa tiene una alternativa en texto con las mismas conexiones.
- Contraste AA comprobado con axe.
- Con `prefers-reduced-motion` no hay desplazamientos animados, fundidos de entrada ni
  desplazamiento suave.

## Alcance y criterios del dataset

- **Fecha de corte:** 20 de diciembre de 2026. Incluye de _Iron Man_ (2008) a _Vengadores:
  Doomsday_ (2026).
- **Fichas pendientes:** seis títulos de 2026 (_Wonder Man_, _Daredevil: Born Again_ T2, _The
  Punisher: One Last Kill_, _Spider-Man: Brand New Day_, _VisionQuest_ y _Vengadores: Doomsday_)
  tienen datos básicos pero no explicación de la trama.
- **Qué entra:** películas de Marvel Studios, series y especiales de Disney+ que forman parte de
  la continuidad. Las series tienen una entrada por temporada.
- **Qué no entra:** cortos (_One-Shots_, _Yo soy Groot_), series de Netflix y ABC anteriores a
  Disney+, y animación fuera de la continuidad principal (_X-Men '97_, _Tu amigo y vecino
  Spider-Man_).
- Las fechas son las de estreno en Estados Unidos. La duración de las series es la suma
  aproximada de la temporada.
- Los años internos discutidos entre aficionados están marcados como aproximados («Hacia 2011»).

## Decisiones de diseño

1. **Vite + React en lugar de Next.js.** La aplicación es muy interactiva y su estado vive en
   el navegador (progreso, filtros, grafo); el contenido es un único JSON. Una SPA con Vite es
   más simple y evita los desajustes de hidratación al leer `localStorage`. A cambio se renuncia
   al renderizado en servidor, que aquí solo aportaría mejor SEO en las fichas.
2. **Servidor Fastify propio.** Hace de proxy de TMDB para no exponer la clave, valida el
   dataset al arrancar y sirve el cliente compilado: un solo proceso para desplegar.
3. **El dataset no guarda URL de imágenes.** Solo una referencia a TMDB; las URL se resuelven en
   ejecución, de modo que el repositorio no contiene ni enlaza material con derechos.
4. **La aplicación funciona sin clave de TMDB.** Muestra carátulas generadas por CSS y un aviso,
   en lugar de fallar.
5. **Zod como única fuente de verdad en ejecución**, tanto en el servidor (al arrancar) como en
   el cliente (al recibir cada respuesta).
6. **Dos agrupaciones para dos órdenes.** El orden de estreno se agrupa por fases; el
   cronológico, por siete etapas de la historia, porque agrupar por fase un orden interno no
   tiene sentido.
7. **CSS Modules con variables de diseño**, sin framework de estilos: cada componente lleva su
   hoja y los colores de fase salen de una única variable `--accent`.
8. **Motion para las animaciones de entrada y React Flow para el grafo**, este último cargado
   bajo demanda para no penalizar la página principal.
9. **Modo sin spoilers** como interpretación del «modo sorpresa»: viene activo al entrar. Las
   explicaciones, hechos, conexiones y resúmenes de etapa de lo que no has visto quedan ocultos
   hasta que los pides o marcas esos títulos como vistos.
10. **Estado con almacenes mínimos** (`useSyncExternalStore`) en lugar de una librería de estado:
    progreso y preferencias se guardan en `localStorage` validados con Zod; los datos remotos
    los gestiona TanStack Query.
11. **Tráiler bajo demanda.** El `iframe` de YouTube no existe hasta que se pulsa el botón, así
    que no hay peticiones a terceros sin una acción del usuario.
12. **Versión estática para Cloudflare Pages.** En lugar de reescribir la API como funciones,
    las imágenes se resuelven al compilar y se publican como un JSON más. Así el sitio no
    depende de límites de ejecución, no tiene arranques en frío y el token nunca sale del
    entorno de compilación. El cliente es el mismo: solo cambia de dónde lee los datos.

## Despliegue

Hay dos formas de publicar la aplicación:

- **Sitio estático** (`npm run build:static`), para Cloudflare Pages. No necesita servidor: las
  imágenes se resuelven una vez, al compilar.
- **Servidor Node** (`npm run build` y `npm start`), para Docker o cualquier alojamiento de Node.
  Las imágenes se resuelven en ejecución y se renuevan cada 24 horas.

### Cloudflare Pages

`npm run build:static` genera en `dist/static` un sitio completo:

- el cliente compilado;
- `data/dataset.json`, con el dataset ya validado;
- `data/media.json`, con las URL de pósters y fondos que devuelve TMDB;
- `_headers`, con las mismas cabeceras de seguridad que pone el servidor.

El token de TMDB solo se usa durante la compilación. En lo que se publica no aparece, solo las
URL públicas de las imágenes. Si falta el token, el sitio se genera igualmente, con carátulas
provisionales y un aviso en la terminal; si TMDB rechaza el token o falla, la compilación se
detiene con un error en lugar de publicar un sitio a medias.

Puedes probar el resultado en local con el emulador de Cloudflare:

```bash
npm run build:static
npm run preview:static     # http://localhost:8788
```

**Opción A: subir desde tu equipo.** Es la más rápida y no necesita Git. El token se lee de tu
archivo `.env`.

```bash
npx wrangler login
npx wrangler pages project create cronologia-mcu --production-branch main
npm run deploy:cloudflare
```

Los dos primeros comandos solo hacen falta la primera vez. Si eliges otro nombre de proyecto,
cámbialo también en el script `deploy:cloudflare` de `package.json`. Para publicar cambios,
vuelve a ejecutar `npm run deploy:cloudflare`.

**Opción B: conectar un repositorio de Git.** Cloudflare compila en cada `git push`.

1. Sube el proyecto a GitHub o GitLab.
2. En el panel de Cloudflare, crea un proyecto de Pages conectado a ese repositorio.
3. Configura la compilación:

   | Campo                    | Valor                  |
   | ------------------------ | ---------------------- |
   | Preajuste de _framework_ | Ninguno                |
   | Comando de compilación   | `npm run build:static` |
   | Directorio de salida     | `dist/static`          |

4. En las variables de entorno del proyecto, añade `TMDB_ACCESS_TOKEN` como secreto, tanto en
   producción como en vista previa.
5. Lanza el despliegue. La versión de Node la fija el archivo `.node-version`.

Cosas que conviene saber:

- Los pósters quedan fijados en cada compilación. Para renovarlos, o después de añadir un
  título, vuelve a desplegar.
- Las rutas como `/titulo/iron-man` funcionan al recargar porque Pages sirve `index.html` cuando
  no encuentra un archivo. No añadas un `404.html` en la raíz: desactivaría ese comportamiento.
- Si publicas el mismo `dist/static` como Worker (`*.workers.dev`), hace falta
  `wrangler.jsonc` con `assets.not_found_handling` en `single-page-application`. Sin eso,
  recargar una ficha o el mapa devuelve 404. El comando de despliegue debe ser
  `npx wrangler deploy`, después de `npm run build:static`.
- La política de seguridad solo admite scripts del propio sitio. Si activas Cloudflare Web
  Analytics, añade su dominio a `script-src` y `connect-src` en `server/securityHeaders.ts`.
- `npm run test:e2e:cloudflare` ejecuta las pruebas de interfaz contra esta versión, servida
  por el emulador de Pages.

El mismo `dist/static` sirve en otros alojamientos estáticos (Netlify, Vercel, GitHub Pages)
siempre que se configuren para devolver `index.html` en las rutas desconocidas. Esa
configuración no está incluida ni probada aquí.

### Docker

```bash
docker build -t cronologia-mcu .
docker run -d --name cronologia-mcu -p 8787:8787 \
  -e TMDB_ACCESS_TOKEN="tu_token" \
  cronologia-mcu
```

Abre <http://localhost:8787>. La imagen usa dos etapas, se ejecuta con usuario sin privilegios e
incluye una comprobación de salud sobre `/api/health`. La clave se pasa como variable de
entorno al arrancar; no queda grabada en la imagen.

### Plataformas de contenedores (Render, Fly.io, Railway, Cloud Run…)

1. Sube el repositorio a GitHub.
2. Crea un servicio web a partir del `Dockerfile`.
3. Define la variable `TMDB_ACCESS_TOKEN` como secreto. Si la plataforma impone su propio
   puerto, suele inyectar `PORT` y el servidor lo respeta.
4. Configura la comprobación de salud en `/api/health`.

Sin Docker también funciona en cualquier alojamiento de Node: comando de compilación
`npm ci && npm run build` y comando de arranque `npm start`.

### Variables de entorno

Las tres primeras valen para las dos formas de despliegue; el resto solo afecta al servidor
Node, salvo `DATASET_PATH`, que también lee la compilación estática.

| Variable                | Por defecto     | Descripción                                 |
| ----------------------- | --------------- | ------------------------------------------- |
| `TMDB_ACCESS_TOKEN`     | —               | Token de lectura de TMDB (recomendado)      |
| `TMDB_API_KEY`          | —               | Clave clásica de TMDB (alternativa)         |
| `TMDB_LANGUAGE`         | `es-ES`         | Idioma preferido para los pósters           |
| `PORT`                  | `8787`          | Puerto del servidor                         |
| `HOST`                  | `0.0.0.0`       | Dirección en la que escucha                 |
| `MEDIA_CACHE_TTL_HOURS` | `24`            | Horas que se guardan las respuestas de TMDB |
| `DATASET_PATH`          | `data/mcu.json` | Ruta del dataset                            |
| `STATIC_DIR`            | `dist/client`   | Carpeta del cliente compilado               |

## Créditos

- Imágenes: [The Movie Database (TMDB)](https://www.themoviedb.org/). Este producto usa la API
  de TMDB, pero no está avalado ni certificado por TMDB.
- Tráilers: canales oficiales de YouTube de los estudios.
- Tipografía: [Oswald](https://fonts.google.com/specimen/Oswald) (licencia SIL Open Font),
  servida desde el propio sitio.
