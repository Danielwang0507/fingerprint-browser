package handlers

import (
	"fingerprint-browser/backend/internal/models"
	"fingerprint-browser/backend/pkg/response"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type FingerprintHandler struct {
	db *gorm.DB
}

func NewFingerprintHandler(db *gorm.DB) *FingerprintHandler {
	return &FingerprintHandler{db: db}
}

// ListFingerprints returns all fingerprint templates for a team
// GET /api/v1/teams/:teamId/fingerprints
func (h *FingerprintHandler) ListFingerprints(c *gin.Context) {
	teamID := c.Param("teamId")
	var fingerprints []models.Fingerprint
	h.db.Where("team_id = ?", teamID).Order("created_at DESC").Find(&fingerprints)
	response.Success(c, fingerprints)
}

// CreateFingerprint creates a new fingerprint template
// POST /api/v1/teams/:teamId/fingerprints
func (h *FingerprintHandler) CreateFingerprint(c *gin.Context) {
	teamID := c.Param("teamId")
	var fp models.Fingerprint
	if err := c.ShouldBindJSON(&fp); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	fp.TeamID = teamID
	if err := h.db.Create(&fp).Error; err != nil {
		response.InternalError(c, "Failed to create fingerprint")
		return
	}
	response.Success(c, fp)
}

// GetFingerprint returns a single fingerprint by ID
// GET /api/v1/teams/:teamId/fingerprints/:id
func (h *FingerprintHandler) GetFingerprint(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")
	var fp models.Fingerprint
	if err := h.db.Where("id = ? AND team_id = ?", id, teamID).First(&fp).Error; err != nil {
		response.NotFound(c, "Fingerprint not found")
		return
	}
	response.Success(c, fp)
}

// UpdateFingerprint updates a fingerprint template
// PUT /api/v1/teams/:teamId/fingerprints/:id
func (h *FingerprintHandler) UpdateFingerprint(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")
	var fp models.Fingerprint
	if err := h.db.Where("id = ? AND team_id = ?", id, teamID).First(&fp).Error; err != nil {
		response.NotFound(c, "Fingerprint not found")
		return
	}
	var updates models.Fingerprint
	if err := c.ShouldBindJSON(&updates); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	updates.ID = fp.ID
	updates.TeamID = teamID
	h.db.Model(&fp).Updates(updates)
	response.Success(c, fp)
}

// DeleteFingerprint deletes a fingerprint template
// DELETE /api/v1/teams/:teamId/fingerprints/:id
func (h *FingerprintHandler) DeleteFingerprint(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")
	result := h.db.Where("id = ? AND team_id = ?", id, teamID).Delete(&models.Fingerprint{})
	if result.RowsAffected == 0 {
		response.NotFound(c, "Fingerprint not found")
		return
	}
	response.Success(c, gin.H{"message": "Fingerprint deleted successfully"})
}

// GenerateRandom generates a random fingerprint configuration
// POST /api/v1/fingerprints/generate-random
func (h *FingerprintHandler) GenerateRandom(c *gin.Context) {
	fp := generateRandomFingerprint()
	response.Success(c, fp)
}

// generateRandomFingerprint creates a randomized but realistic fingerprint
func generateRandomFingerprint() map[string]interface{} {
	osList := []string{"Windows", "macOS"}
	osVersions := map[string][]string{
		"Windows": {"10", "11"},
		"macOS":   {"13.0", "14.0", "14.1"},
	}
	resolutions := [][]int{{1920, 1080}, {1366, 768}, {2560, 1440}, {1440, 900}}
	languages := []string{"en-US", "zh-CN", "ja-JP", "ko-KR", "de-DE", "fr-FR"}
	timezones := []string{"America/New_York", "America/Los_Angeles", "Europe/London", "Asia/Tokyo", "Asia/Shanghai"}
	cpuCores := []int{2, 4, 6, 8, 12, 16}
	memoryGB := []int{4, 8, 16, 32}

	os := osList[randInt(len(osList))]
	osVer := osVersions[os][randInt(len(osVersions[os]))]
	res := resolutions[randInt(len(resolutions))]

	return map[string]interface{}{
		"os":              os,
		"os_version":      osVer,
		"browser_type":    "chrome",
		"browser_version": "124.0.0.0",
		"screen_width":    res[0],
		"screen_height":   res[1],
		"color_depth":     24,
		"pixel_ratio":     1.0,
		"language":        languages[randInt(len(languages))],
		"timezone":        timezones[randInt(len(timezones))],
		"cpu_cores":       cpuCores[randInt(len(cpuCores))],
		"memory_gb":       memoryGB[randInt(len(memoryGB))],
		"canvas_mode":     "noise",
		"webgl_mode":      "noise",
		"audio_mode":      "noise",
		"webrtc_mode":     "disable",
		"geo_mode":        "auto",
	}
}

func randInt(max int) int {
	// Simple pseudo-random using time-based seed
	// In production, use crypto/rand for better randomness
	return int(pseudoRand()) % max
}

var randState uint64 = 12345678

func pseudoRand() uint64 {
	randState ^= randState << 13
	randState ^= randState >> 7
	randState ^= randState << 17
	return randState
}
