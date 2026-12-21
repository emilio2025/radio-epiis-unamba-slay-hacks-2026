FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Música real CC de Jamendo descargada en la construcción (opcional: sin clave, se usan los audios propios)
ARG JAMENDO_CLIENT_ID=
RUN JAMENDO_CLIENT_ID="$JAMENDO_CLIENT_ID" JAMENDO_EN_BUILD=si npm run build
ENV NODE_ENV=production PORT=4321 API_PORT=3001 HOST=0.0.0.0 SUBIDAS=no AVISAR_TUNEL=no
EXPOSE 4321
CMD ["sh","-c","node database/importar.mjs --si-vacia && exec node server.mjs"]
