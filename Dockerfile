# Imagem para Google Cloud Run (ou qualquer host que aceite Docker)
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json server.ts firebase-applet-config.json ./
EXPOSE 8080
ENV PORT=8080
CMD ["npx", "tsx", "server.ts"]
