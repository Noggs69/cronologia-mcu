# syntax=docker/dockerfile:1

# ── Etapa 1: compila el cliente (Vite) y el servidor (esbuild) ───────────────
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ── Etapa 2: imagen final, solo con dependencias de producción ───────────────
FROM node:24-alpine AS runtime
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY data ./data

# La clave de TMDB se pasa al arrancar (-e TMDB_ACCESS_TOKEN=...), nunca se copia en la imagen.
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" || exit 1
CMD ["node", "dist/server/index.js"]
