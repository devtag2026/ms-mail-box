# ===============================
#   RAILWAY DEPLOY DOCKERFILE
# ===============================

# ---------- FRONTEND BUILD ----------
FROM node:18 AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend ./
RUN npm run build


# ---------- BACKEND BUILD ----------
FROM node:18 AS backend-build
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm install
COPY backend ./


# ---------- FINAL RUNTIME ----------
FROM node:18-slim

WORKDIR /app/backend

# Copy backend files
COPY --from=backend-build /app/backend ./

# Copy frontend dist → backend/public
RUN mkdir -p /app/backend/public
COPY --from=frontend-build /app/frontend/dist /app/backend/public

# SQLite DB folder
RUN mkdir -p /app/backend/profiles
RUN chmod -R 777 /app/backend/profiles

ENV NODE_ENV=production

EXPOSE 8000

CMD ["node", "index.js"]

# ===============================
#   FINAL RUNTIME WITH AZURE CLI
# ===============================
FROM node:18-slim

# Install Azure CLI dependencies
RUN apt-get update && \
    apt-get install -y ca-certificates curl apt-transport-https lsb-release gnupg && \
    curl -sL https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor | tee /etc/apt/trusted.gpg.d/microsoft.gpg > /dev/null && \
    echo "deb [arch=amd64] https://packages.microsoft.com/repos/azure-cli/ $(lsb_release -cs) main" \
      | tee /etc/apt/sources.list.d/azure-cli.list && \
    apt-get update && \
    apt-get install -y azure-cli && \
    apt-get clean

WORKDIR /app/backend

# Copy backend files
COPY --from=backend-build /app/backend ./

# Copy frontend dist → backend/public
RUN mkdir -p /app/backend/public
COPY --from=frontend-build /app/frontend/dist /app/backend/public

# SQLite DB folder
RUN mkdir -p /app/backend/profiles && chmod -R 777 /app/backend/profiles

ENV NODE_ENV=production

EXPOSE 8000

CMD ["node", "index.js"]
