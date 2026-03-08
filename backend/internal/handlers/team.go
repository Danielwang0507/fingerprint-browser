package handlers

import (
	"fingerprint-browser/backend/internal/middleware"
	"fingerprint-browser/backend/internal/models"
	"fingerprint-browser/backend/pkg/response"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type TeamHandler struct {
	db *gorm.DB
}

func NewTeamHandler(db *gorm.DB) *TeamHandler {
	return &TeamHandler{db: db}
}

// ListMyTeams returns all teams the current user belongs to
// GET /api/v1/teams
func (h *TeamHandler) ListMyTeams(c *gin.Context) {
	userID := middleware.GetCurrentUserID(c)
	var members []models.TeamMember
	h.db.Preload("Team").Where("user_id = ? AND status = 1", userID).Find(&members)

	teams := make([]gin.H, 0)
	for _, m := range members {
		teams = append(teams, gin.H{
			"id":          m.Team.ID,
			"name":        m.Team.Name,
			"description": m.Team.Description,
			"role":        m.Role,
			"owner_id":    m.Team.OwnerID,
		})
	}
	response.Success(c, teams)
}

// CreateTeam creates a new team
// POST /api/v1/teams
func (h *TeamHandler) CreateTeam(c *gin.Context) {
	userID := middleware.GetCurrentUserID(c)
	var req struct {
		Name        string `json:"name" binding:"required,min=1,max=100"`
		Description string `json:"description"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	team := models.Team{
		Name:        req.Name,
		Description: req.Description,
		OwnerID:     userID,
	}
	if err := h.db.Create(&team).Error; err != nil {
		response.InternalError(c, "Failed to create team")
		return
	}

	// Auto-add creator as owner
	h.db.Create(&models.TeamMember{
		TeamID: team.ID,
		UserID: userID,
		Role:   "owner",
	})

	response.Success(c, team)
}

// GetTeam returns team details with member list
// GET /api/v1/teams/:teamId
func (h *TeamHandler) GetTeam(c *gin.Context) {
	teamID := c.Param("teamId")
	userID := middleware.GetCurrentUserID(c)

	// Verify membership
	var member models.TeamMember
	if err := h.db.Where("team_id = ? AND user_id = ?", teamID, userID).First(&member).Error; err != nil {
		response.Forbidden(c, "You are not a member of this team")
		return
	}

	var team models.Team
	if err := h.db.Preload("Members.User").First(&team, "id = ?", teamID).Error; err != nil {
		response.NotFound(c, "Team not found")
		return
	}
	response.Success(c, team)
}

// InviteMember invites a user to a team by email
// POST /api/v1/teams/:teamId/members
func (h *TeamHandler) InviteMember(c *gin.Context) {
	teamID := c.Param("teamId")
	currentUserID := middleware.GetCurrentUserID(c)

	// Check if current user has admin rights
	var currentMember models.TeamMember
	if err := h.db.Where("team_id = ? AND user_id = ? AND role IN ('owner','admin')", teamID, currentUserID).
		First(&currentMember).Error; err != nil {
		response.Forbidden(c, "Insufficient permissions")
		return
	}

	var req struct {
		Email string `json:"email" binding:"required,email"`
		Role  string `json:"role" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	// Find user by email
	var user models.User
	if err := h.db.Where("email = ?", req.Email).First(&user).Error; err != nil {
		response.NotFound(c, "User with this email not found")
		return
	}

	// Check if already a member
	var existing models.TeamMember
	if err := h.db.Where("team_id = ? AND user_id = ?", teamID, user.ID).First(&existing).Error; err == nil {
		response.BadRequest(c, "User is already a member of this team")
		return
	}

	member := models.TeamMember{
		TeamID: teamID,
		UserID: user.ID,
		Role:   req.Role,
		Status: 1,
	}
	h.db.Create(&member)

	response.Success(c, gin.H{
		"message": "Member added successfully",
		"user": gin.H{
			"id":       user.ID,
			"email":    user.Email,
			"username": user.Username,
		},
		"role": req.Role,
	})
}

// UpdateMemberRole updates a team member's role
// PUT /api/v1/teams/:teamId/members/:userId
func (h *TeamHandler) UpdateMemberRole(c *gin.Context) {
	teamID := c.Param("teamId")
	targetUserID := c.Param("userId")
	currentUserID := middleware.GetCurrentUserID(c)

	// Only owner can change roles
	var currentMember models.TeamMember
	if err := h.db.Where("team_id = ? AND user_id = ? AND role = 'owner'", teamID, currentUserID).
		First(&currentMember).Error; err != nil {
		response.Forbidden(c, "Only the team owner can change member roles")
		return
	}

	var req struct {
		Role string `json:"role" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		response.BadRequest(c, err.Error())
		return
	}

	h.db.Model(&models.TeamMember{}).
		Where("team_id = ? AND user_id = ?", teamID, targetUserID).
		Update("role", req.Role)

	response.Success(c, gin.H{"message": "Role updated successfully"})
}

// RemoveMember removes a member from a team
// DELETE /api/v1/teams/:teamId/members/:userId
func (h *TeamHandler) RemoveMember(c *gin.Context) {
	teamID := c.Param("teamId")
	targetUserID := c.Param("userId")
	currentUserID := middleware.GetCurrentUserID(c)

	// Check permissions (owner/admin can remove, or user removes themselves)
	if currentUserID != targetUserID {
		var currentMember models.TeamMember
		if err := h.db.Where("team_id = ? AND user_id = ? AND role IN ('owner','admin')", teamID, currentUserID).
			First(&currentMember).Error; err != nil {
			response.Forbidden(c, "Insufficient permissions")
			return
		}
	}

	h.db.Where("team_id = ? AND user_id = ?", teamID, targetUserID).Delete(&models.TeamMember{})
	response.Success(c, gin.H{"message": "Member removed successfully"})
}
