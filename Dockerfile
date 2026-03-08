# ── Stage 1: Build frontend ──────────────────────────────────────────────────
FROM node:20-alpine AS frontend-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build

# ── Stage 2: Build Go backend ─────────────────────────────────────────────────
FROM golang:1.24-alpine AS backend-builder
WORKDIR /app/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
# Copy built frontend into the embed directory
COPY --from=frontend-builder /app/client/dist ./cmd/server/web/
RUN go build -o /app/fpbrowser ./cmd/server/

# ── Stage 3: Final minimal image ─────────────────────────────────────────────
FROM alpine:3.19
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=backend-builder /app/fpbrowser ./fpbrowser
# Create data directory for SQLite
RUN mkdir -p /app/data
EXPOSE 8080
ENV GIN_MODE=release
ENV SERVER_PORT=8080
ENV DB_DSN=/app/data/fpbrowser.db
CMD ["./fpbrowser"]
