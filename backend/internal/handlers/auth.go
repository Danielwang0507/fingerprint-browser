package handlers

import (
	"fingerprint-browser/backend/config"
	"fingerprint-browser/backend/internal/middleware"
	"fingerprint-browser/backend/internal/models"
	"fingerprint-browser/backend/pkg/response"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type AuthHandler struct {
	db  *gorm.DB
	cfg *config.Config
}

func NewAuthHandler(db *gorm.DB, cfg *config.Config) *AuthHandler {
	return &AuthHandler{db: db, cfg: cfg}
}

// RegisterRequest defines the request body for user registration
type RegisterRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Username string `json:"username" binding:"required,min=2,max=50"`
	Password string `json:"password" binding:"required,min=6"`
}

// LoginRequest defines the request body for user login
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

// Register handles user registration
// POST /api/v1/auth/register
func (h *AuthHandler) Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	// Check if email already exists
	var existing models.User
	if err := h.db.Where("email = ?", req.Email).First(&existing).Error; err == nil {
		response.BadRequest(c, "Email already registered")
		return
	}

	// Hash password
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		response.InternalError(c, "Failed to process password")
		return
	}

	user := models.User{
		Email:        req.Email,
		Username:     req.Username,
		PasswordHash: string(hash),
	}

	if err := h.db.Create(&user).Error; err != nil {
		response.InternalError(c, "Failed to create user")
		return
	}

	// Auto-create a personal team for the new user
	team := models.Team{
		Name:    req.Username + "'s Team",
		OwnerID: user.ID,
	}
	h.db.Create(&team)
	h.db.Create(&models.TeamMember{
		TeamID: team.ID,
		UserID: user.ID,
		Role:   "owner",
	})

	token, err := middleware.GenerateToken(&user, h.cfg.JWT.ExpireHour)
	if err != nil {
		response.InternalError(c, "Failed to generate token")
		return
	}

	response.Success(c, gin.H{
		"token": token,
		"user": gin.H{
			"id":       user.ID,
			"email":    user.Email,
			"username": user.Username,
		},
		"team": gin.H{
			"id":   team.ID,
			"name": team.Name,
		},
	})
}

// Login handles user authentication
// POST /api/v1/auth/login
func (h *AuthHandler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	var user models.User
	if err := h.db.Where("email = ?", req.Email).First(&user).Error; err != nil {
		response.Unauthorized(c, "Invalid email or password")
		return
	}

	if user.Status == 0 {
		response.Unauthorized(c, "Account is disabled")
		return
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		response.Unauthorized(c, "Invalid email or password")
		return
	}

	token, err := middleware.GenerateToken(&user, h.cfg.JWT.ExpireHour)
	if err != nil {
		response.InternalError(c, "Failed to generate token")
		return
	}

	// Get user's teams
	var teamMembers []models.TeamMember
	h.db.Preload("Team").Where("user_id = ? AND status = 1", user.ID).Find(&teamMembers)

	teams := make([]gin.H, 0)
	for _, tm := range teamMembers {
		teams = append(teams, gin.H{
			"id":   tm.Team.ID,
			"name": tm.Team.Name,
			"role": tm.Role,
		})
	}

	response.Success(c, gin.H{
		"token": token,
		"user": gin.H{
			"id":       user.ID,
			"email":    user.Email,
			"username": user.Username,
			"avatar":   user.Avatar,
		},
		"teams": teams,
	})
}

// GetProfile returns the current user's profile
// GET /api/v1/auth/me
func (h *AuthHandler) GetProfile(c *gin.Context) {
	userID := middleware.GetCurrentUserID(c)
	var user models.User
	if err := h.db.First(&user, "id = ?", userID).Error; err != nil {
		response.NotFound(c, "User not found")
		return
	}
	response.Success(c, gin.H{
		"id":       user.ID,
		"email":    user.Email,
		"username": user.Username,
		"avatar":   user.Avatar,
	})
}
