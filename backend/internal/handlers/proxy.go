package handlers

import (
	"fmt"
	"net"
	"net/http"
	"net/url"
	"time"

	"fingerprint-browser/backend/internal/models"
	"fingerprint-browser/backend/pkg/response"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type ProxyHandler struct {
	db *gorm.DB
}

func NewProxyHandler(db *gorm.DB) *ProxyHandler {
	return &ProxyHandler{db: db}
}

// ListProxies returns all proxies for a team
// GET /api/v1/teams/:teamId/proxies
func (h *ProxyHandler) ListProxies(c *gin.Context) {
	teamID := c.Param("teamId")
	var proxies []models.Proxy
	h.db.Where("team_id = ?", teamID).Order("created_at DESC").Find(&proxies)
	response.Success(c, proxies)
}

// CreateProxy creates a new proxy configuration
// POST /api/v1/teams/:teamId/proxies
func (h *ProxyHandler) CreateProxy(c *gin.Context) {
	teamID := c.Param("teamId")
	var proxy models.Proxy
	if err := c.ShouldBindJSON(&proxy); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	proxy.TeamID = teamID
	if err := h.db.Create(&proxy).Error; err != nil {
		response.InternalError(c, "Failed to create proxy")
		return
	}
	response.Success(c, proxy)
}

// UpdateProxy updates a proxy configuration
// PUT /api/v1/teams/:teamId/proxies/:id
func (h *ProxyHandler) UpdateProxy(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")
	var proxy models.Proxy
	if err := h.db.Where("id = ? AND team_id = ?", id, teamID).First(&proxy).Error; err != nil {
		response.NotFound(c, "Proxy not found")
		return
	}
	var updates models.Proxy
	if err := c.ShouldBindJSON(&updates); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	h.db.Model(&proxy).Updates(updates)
	response.Success(c, proxy)
}

// DeleteProxy deletes a proxy configuration
// DELETE /api/v1/teams/:teamId/proxies/:id
func (h *ProxyHandler) DeleteProxy(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")
	result := h.db.Where("id = ? AND team_id = ?", id, teamID).Delete(&models.Proxy{})
	if result.RowsAffected == 0 {
		response.NotFound(c, "Proxy not found")
		return
	}
	response.Success(c, gin.H{"message": "Proxy deleted successfully"})
}

// CheckProxy tests the connectivity of a proxy
// POST /api/v1/teams/:teamId/proxies/:id/check
func (h *ProxyHandler) CheckProxy(c *gin.Context) {
	teamID := c.Param("teamId")
	id := c.Param("id")

	var proxy models.Proxy
	if err := h.db.Where("id = ? AND team_id = ?", id, teamID).First(&proxy).Error; err != nil {
		response.NotFound(c, "Proxy not found")
		return
	}

	isValid, ip, latency := testProxyConnectivity(proxy)

	now := time.Now()
	h.db.Model(&proxy).Updates(map[string]interface{}{
		"is_valid":   isValid,
		"ip":         ip,
		"last_check": now,
	})

	response.Success(c, gin.H{
		"is_valid": isValid,
		"ip":       ip,
		"latency":  latency,
	})
}

// CheckProxyDirect tests a proxy without saving it first
// POST /api/v1/proxies/check
func (h *ProxyHandler) CheckProxyDirect(c *gin.Context) {
	var proxy models.Proxy
	if err := c.ShouldBindJSON(&proxy); err != nil {
		response.BadRequest(c, err.Error())
		return
	}
	isValid, ip, latency := testProxyConnectivity(proxy)
	response.Success(c, gin.H{
		"is_valid": isValid,
		"ip":       ip,
		"latency":  latency,
	})
}

// testProxyConnectivity checks if a proxy is reachable and returns the exit IP
func testProxyConnectivity(proxy models.Proxy) (bool, string, int64) {
	proxyURL := buildProxyURL(proxy)
	if proxyURL == nil {
		return false, "", 0
	}

	transport := &http.Transport{
		Proxy: http.ProxyURL(proxyURL),
		DialContext: (&net.Dialer{
			Timeout: 10 * time.Second,
		}).DialContext,
	}

	client := &http.Client{
		Transport: transport,
		Timeout:   15 * time.Second,
	}

	start := time.Now()
	resp, err := client.Get("https://api.ipify.org?format=json")
	latency := time.Since(start).Milliseconds()

	if err != nil {
		return false, "", latency
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		return false, "", latency
	}

	// Parse IP from response
	var result struct {
		IP string `json:"ip"`
	}
	// Simple JSON parse
	buf := make([]byte, 64)
	n, _ := resp.Body.Read(buf)
	body := string(buf[:n])
	// Extract IP from {"ip":"x.x.x.x"}
	ip := ""
	if len(body) > 6 {
		start := 0
		for i, ch := range body {
			if ch == '"' {
				if start == 0 {
					start = i + 1
				} else if i > start {
					ip = body[start:i]
					break
				}
			}
		}
		_ = result
	}

	return true, ip, latency
}

func buildProxyURL(proxy models.Proxy) *url.URL {
	var scheme string
	switch proxy.Protocol {
	case "http":
		scheme = "http"
	case "https":
		scheme = "https"
	case "socks5":
		scheme = "socks5"
	default:
		return nil
	}

	rawURL := fmt.Sprintf("%s://%s:%d", scheme, proxy.Host, proxy.Port)
	if proxy.Username != "" {
		rawURL = fmt.Sprintf("%s://%s:%s@%s:%d", scheme, proxy.Username, proxy.Password, proxy.Host, proxy.Port)
	}

	u, err := url.Parse(rawURL)
	if err != nil {
		return nil
	}
	return u
}
