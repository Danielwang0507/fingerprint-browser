package handlers

import (
	"strconv"

	"fingerprint-browser/backend/internal/middleware"
	"fingerprint-browser/backend/internal/models"
	"fingerprint-browser/backend/pkg/response"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ProfileHandler struct {
	db *gorm.DB
}

func NewProfileHandler(db *gorm.DB) *ProfileHandler {
	return &ProfileHandler{db: db}
}

type CreateProfileRequest struct {
	Name          string `json:"name" binding:"required,min=1,max=100"`
	Description   string `json:"description"`
	Platform      string `json:"platform"`
	GroupName     string `json:"group_name"`
	Tags          string `json:"tags"`
	FingerprintID string `json:"fingerprint_id"`
	ProxyID       string `json:"proxy_id"`
	Remark        string `json:"remark"`
}

type UpdateProfileRequest struct {
	Name          string `json:"name"`
	Description   string `json:"description"`
	Platform      string `json:"platform"`
	GroupName     string `json:"group_name"`
	Tags          string `json:"tags"`
	FingerprintID string `json:"fingerprint_id"`
	ProxyID       string `json:"proxy_id"`
	Remark        string `json:"remark"`
}

// ListProfiles returns a paginated list of profiles for a team
// GET /api/v1/teams/:teamId/profiles
func (h *ProfileHandler) ListProfiles(c *gin.Context) {
	teamID := c.Param("teamId")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("page_size", "20"))
	search := c.Query("search")
	platform := c.Query("platform")
	group := c.Query("group")

	if page < 1 {
		page = 1
	}
	if pageSize < 1 || pageSize > 100 {
		pageSize = 20
	}

	query := h.db.Model(&models.Profile{}).
		Preload("Fingerprint").
		Preload("Proxy").
		Where("team_id = ?", teamID)

	if search != "" {
		query = query.Where("name LIKE ? OR remark LIKE ?", "%"+search+"%", "%"+search+"%")
	}
	if platform != "" {
		query = query.Where("platform = ?", platform)
	}
	if group != "" {
		query = query.Where("group_name = ?", group)
	}

	var total int64
	query.Count(&total)

	var profiles []models.Profile
	query.Order("sort_order ASC, created_at DESC").
		Offset((page - 1) * pageSize).
		Limit(pageSize).
		Find(&profiles)

	response.SuccessWithPage(c, total, page, pageSize, profiles)
}

// CreateProfile creates a new browser profile
// POST /api/v1/teams/:teamId/profiles
func (h *ProfileHandler) CreateProfile(c *gin.Context) {
	teamID := c.Param("teamId")
	userID := middleware.GetCurrentUserID(c)

	var req CreateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	profile := models.Profile{
		TeamID:        teamID,
		CreatorID:     userID,
		Name:          req.Name,
		Description:   req.Description,
		Platform:      req.Platform,
		GroupName:     req.GroupName,
		Tags:          req.Tags,
		FingerprintID: req.FingerprintID,
		ProxyID:       req.ProxyID,
		Remark:        req.Remark,
	}

	// If no fingerprint specified, auto-create a default one
	if profile.FingerprintID == "" {
		fp := models.Fingerprint{
			TeamID:         teamID,
			Name:           "Default for " + req.Name,
			DeviceType:     "desktop",
			OS:             "Windows",
			OSVersion:      "10",
			BrowserType:    "chrome",
			BrowserVersion: "124.0.0.0",
			ScreenWidth:    1920,
			ScreenHeight:   1080,
			ColorDepth:     24,
			PixelRatio:     1.0,
			Language:       "en-US",
			CPUCores:       4,
			MemoryGB:       8,
			CanvasMode:     "noise",
			WebGLMode:      "noise",
			AudioMode:      "noise",
			WebRTCMode:     "disable",
			GeoMode:        "auto",
		}
		if err := h.db.Create(&fp).Error; err == nil {
			profile.FingerprintID = fp.ID
		}
	}

	if err := h.db.Create(&profile).Error; err != nil {
		response.InternalError(c, "Failed to create profile")
		return
	}

	// Reload with associations
	h.db.Preload("Fingerprint").Preload("Proxy").First(&profile, "id = ?", profile.ID)
	response.Success(c, profile)
}

// GetProfile returns a single profile by ID
// GET /api/v1/teams/:teamId/profiles/:id
func (h *ProfileHandler) GetProfile(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")

	var profile models.Profile
	if err := h.db.Preload("Fingerprint").Preload("Proxy").Preload("Creator").
		Where("id = ? AND team_id = ?", id, teamID).
		First(&profile).Error; err != nil {
		response.NotFound(c, "Profile not found")
		return
	}
	response.Success(c, profile)
}

// UpdateProfile updates a profile's metadata
// PUT /api/v1/teams/:teamId/profiles/:id
func (h *ProfileHandler) UpdateProfile(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")

	var profile models.Profile
	if err := h.db.Where("id = ? AND team_id = ?", id, teamID).First(&profile).Error; err != nil {
		response.NotFound(c, "Profile not found")
		return
	}

	var req UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	updates := map[string]interface{}{}
	if req.Name != "" {
		updates["name"] = req.Name
	}
	if req.Description != "" {
		updates["description"] = req.Description
	}
	if req.Platform != "" {
		updates["platform"] = req.Platform
	}
	if req.GroupName != "" {
		updates["group_name"] = req.GroupName
	}
	if req.Tags != "" {
		updates["tags"] = req.Tags
	}
	if req.FingerprintID != "" {
		updates["fingerprint_id"] = req.FingerprintID
	}
	if req.ProxyID != "" {
		updates["proxy_id"] = req.ProxyID
	}
	updates["remark"] = req.Remark

	h.db.Model(&profile).Updates(updates)
	h.db.Preload("Fingerprint").Preload("Proxy").First(&profile, "id = ?", id)
	response.Success(c, profile)
}

// DeleteProfile soft-deletes a profile
// DELETE /api/v1/teams/:teamId/profiles/:id
func (h *ProfileHandler) DeleteProfile(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")

	result := h.db.Where("id = ? AND team_id = ?", id, teamID).Delete(&models.Profile{})
	if result.RowsAffected == 0 {
		response.NotFound(c, "Profile not found")
		return
	}
	response.Success(c, gin.H{"message": "Profile deleted successfully"})
}

// BatchDeleteProfiles deletes multiple profiles at once
// POST /api/v1/teams/:teamId/profiles/batch-delete
func (h *ProfileHandler) BatchDeleteProfiles(c *gin.Context) {
	teamID := c.Param("teamId")
	var req struct {
		IDs []string `json:"ids" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	h.db.Where("id IN ? AND team_id = ?", req.IDs, teamID).Delete(&models.Profile{})
	response.Success(c, gin.H{"message": "Profiles deleted successfully"})
}

// UpdateProfileStatus updates the running status of a profile (called by browser kernel)
// PATCH /api/v1/teams/:teamId/profiles/:id/status
func (h *ProfileHandler) UpdateProfileStatus(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")
	var req struct {
		Status string `json:"status" binding:"required"` // idle, running, error
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	h.db.Model(&models.Profile{}).
		Where("id = ? AND team_id = ?", id, teamID).
		Update("status", req.Status)
	response.Success(c, gin.H{"status": req.Status})
}
