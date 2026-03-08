package main

import (
	"embed"
	"fmt"
	"log"

	"fingerprint-browser/backend/config"
	"fingerprint-browser/backend/internal/handlers"
	"fingerprint-browser/backend/internal/middleware"
	"fingerprint-browser/backend/internal/models"
)

//go:embed web
var webFiles embed.FS

func main() {
	// Load configuration
	cfg := config.Load()

	// Initialize JWT secret
	middleware.InitJWT(cfg.JWT.Secret)

	// Initialize database
	db, err := models.InitDB(cfg.Database.DSN)
	if err != nil {
		log.Fatalf("[FATAL] Failed to initialize database: %v", err)
	}

	// Inject embedded frontend into router
	handlers.SetWebFS(webFiles)

	// Setup router
	router := handlers.SetupRouter(db, cfg)

	// Start server
	addr := fmt.Sprintf(":%s", cfg.Server.Port)
	log.Printf("[INFO] Fingerprint Browser Server starting on %s (API + Frontend)", addr)
	if err := router.Run(addr); err != nil {
		log.Fatalf("[FATAL] Server failed to start: %v", err)
	}
}
