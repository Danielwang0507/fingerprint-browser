package handlers

import (
	"embed"
	"io/fs"
	"net/http"

	"fingerprint-browser/backend/config"
	"fingerprint-browser/backend/internal/middleware"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// WebFS holds the embedded frontend build output.
// It is set from main.go via SetWebFS() so the embed directive lives there.
var webFS embed.FS
var webFSSet bool

// SetWebFS injects the embedded filesystem from main.go
func SetWebFS(fs embed.FS) {
	webFS = fs
	webFSSet = true
}

// SetupRouter configures all API routes and returns the Gin engine
func SetupRouter(db *gorm.DB, cfg *config.Config) *gin.Engine {
	gin.SetMode(cfg.Server.Mode)

	r := gin.New()
	r.Use(gin.Logger())
	r.Use(gin.Recovery())
	r.Use(middleware.CORS())

	// Health check
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok", "version": "1.0.0"})
	})

	// Initialize handlers
	authHandler := NewAuthHandler(db, cfg)
	profileHandler := NewProfileHandler(db)
	fingerprintHandler := NewFingerprintHandler(db)
	proxyHandler := NewProxyHandler(db)
	teamHandler := NewTeamHandler(db)

	// API v1 group
	v1 := r.Group("/api/v1")
	{
		// ── Auth routes (public) ──────────────────────────────────────
		auth := v1.Group("/auth")
		{
			auth.POST("/register", authHandler.Register)
			auth.POST("/login", authHandler.Login)
		}

		// ── Protected routes ──────────────────────────────────────────
		protected := v1.Group("")
		protected.Use(middleware.AuthRequired())
		{
			// Current user
			protected.GET("/auth/me", authHandler.GetProfile)

			// Teams
			protected.GET("/teams", teamHandler.ListMyTeams)
			protected.POST("/teams", teamHandler.CreateTeam)
			protected.GET("/teams/:teamId", teamHandler.GetTeam)
			protected.POST("/teams/:teamId/members", teamHandler.InviteMember)
			protected.PUT("/teams/:teamId/members/:userId", teamHandler.UpdateMemberRole)
			protected.DELETE("/teams/:teamId/members/:userId", teamHandler.RemoveMember)

			// Profiles (Browser Sessions / 分身)
			protected.GET("/teams/:teamId/profiles", profileHandler.ListProfiles)
			protected.POST("/teams/:teamId/profiles", profileHandler.CreateProfile)
			protected.GET("/teams/:teamId/profiles/:id", profileHandler.GetProfile)
			protected.PUT("/teams/:teamId/profiles/:id", profileHandler.UpdateProfile)
			protected.DELETE("/teams/:teamId/profiles/:id", profileHandler.DeleteProfile)
			protected.POST("/teams/:teamId/profiles/batch-delete", profileHandler.BatchDeleteProfiles)
			protected.PATCH("/teams/:teamId/profiles/:id/status", profileHandler.UpdateProfileStatus)

			// Fingerprints
			protected.GET("/teams/:teamId/fingerprints", fingerprintHandler.ListFingerprints)
			protected.POST("/teams/:teamId/fingerprints", fingerprintHandler.CreateFingerprint)
			protected.GET("/teams/:teamId/fingerprints/:id", fingerprintHandler.GetFingerprint)
			protected.PUT("/teams/:teamId/fingerprints/:id", fingerprintHandler.UpdateFingerprint)
			protected.DELETE("/teams/:teamId/fingerprints/:id", fingerprintHandler.DeleteFingerprint)
			protected.POST("/fingerprints/generate-random", fingerprintHandler.GenerateRandom)

			// Proxies
			protected.GET("/teams/:teamId/proxies", proxyHandler.ListProxies)
			protected.POST("/teams/:teamId/proxies", proxyHandler.CreateProxy)
			protected.PUT("/teams/:teamId/proxies/:id", proxyHandler.UpdateProxy)
			protected.DELETE("/teams/:teamId/proxies/:id", proxyHandler.DeleteProxy)
			protected.POST("/teams/:teamId/proxies/:id/check", proxyHandler.CheckProxy)
			protected.POST("/proxies/check", proxyHandler.CheckProxyDirect)
		}
	}

	// ── Serve embedded frontend (SPA fallback) ────────────────────────────────
	if webFSSet {
		staticFS, err := fs.Sub(webFS, "web")
		if err == nil {
			// Serve static assets (JS, CSS, images)
			r.StaticFS("/assets", http.FS(mustSub(staticFS, "assets")))
			r.StaticFileFS("/vite.svg", "vite.svg", http.FS(staticFS))

			// SPA fallback: all non-API routes return index.html
			r.NoRoute(func(c *gin.Context) {
				indexFile, err := staticFS.Open("index.html")
				if err != nil {
					c.Status(http.StatusNotFound)
					return
				}
				defer indexFile.Close()
				stat, _ := indexFile.Stat()
				c.DataFromReader(http.StatusOK, stat.Size(), "text/html; charset=utf-8", indexFile, nil)
			})
		}
	}

	return r
}

func mustSub(fsys fs.FS, dir string) fs.FS {
	sub, err := fs.Sub(fsys, dir)
	if err != nil {
		panic(err)
	}
	return sub
}
