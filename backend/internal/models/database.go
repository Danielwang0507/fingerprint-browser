package models

import (
	"log"
	"os"
	"path/filepath"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

var DB *gorm.DB

// InitDB initializes the database connection and runs auto-migration
func InitDB(dsn string) (*gorm.DB, error) {
	// Ensure directory exists for SQLite file
	dir := filepath.Dir(dsn)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return nil, err
	}

	db, err := gorm.Open(sqlite.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Info),
	})
	if err != nil {
		return nil, err
	}

	// Enable WAL mode for better concurrent performance
	db.Exec("PRAGMA journal_mode=WAL;")
	db.Exec("PRAGMA foreign_keys=ON;")

	// Auto-migrate all models
	if err := db.AutoMigrate(
		&User{},
		&Team{},
		&TeamMember{},
		&Fingerprint{},
		&Proxy{},
		&Profile{},
		&ProfileAuthorization{},
	); err != nil {
		return nil, err
	}

	DB = db
	log.Println("[DB] Database initialized successfully")
	return db, nil
}
