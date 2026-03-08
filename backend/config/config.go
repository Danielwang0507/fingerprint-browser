package config

import (
	"os"
	"strconv"
)

// Config holds all application configuration
type Config struct {
	Server   ServerConfig
	Database DatabaseConfig
	JWT      JWTConfig
}

type ServerConfig struct {
	Port string
	Mode string // gin mode: debug, release, test
}

type DatabaseConfig struct {
	DSN string // SQLite file path or MySQL DSN
}

type JWTConfig struct {
	Secret     string
	ExpireHour int
}

// Load reads configuration from environment variables with sensible defaults
func Load() *Config {
	expireHour, _ := strconv.Atoi(getEnv("JWT_EXPIRE_HOUR", "72"))
	// Railway injects PORT; fall back to SERVER_PORT, then 8080
	port := os.Getenv("PORT")
	if port == "" {
		port = getEnv("SERVER_PORT", "8080")
	}
	return &Config{
		Server: ServerConfig{
			Port: port,
			Mode: getEnv("GIN_MODE", "release"),
		},
		Database: DatabaseConfig{
			DSN: getEnv("DB_DSN", "./data/fingerprint_browser.db"),
		},
		JWT: JWTConfig{
			Secret:     getEnv("JWT_SECRET", "fingerprint-browser-secret-key-change-in-production"),
			ExpireHour: expireHour,
		},
	}
}

func getEnv(key, defaultValue string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultValue
}
