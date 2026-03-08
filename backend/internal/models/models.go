package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// BaseModel provides common fields for all models
type BaseModel struct {
	ID        string         `json:"id" gorm:"primaryKey;type:varchar(36)"`
	CreatedAt time.Time      `json:"created_at"`
	UpdatedAt time.Time      `json:"updated_at"`
	DeletedAt gorm.DeletedAt `json:"-" gorm:"index"`
}

func (b *BaseModel) BeforeCreate(tx *gorm.DB) error {
	if b.ID == "" {
		b.ID = uuid.New().String()
	}
	return nil
}

// ========================
// User & Team Models
// ========================

// User represents a registered user
type User struct {
	BaseModel
	Email        string `json:"email" gorm:"uniqueIndex;not null"`
	Username     string `json:"username" gorm:"not null"`
	PasswordHash string `json:"-" gorm:"not null"`
	Avatar       string `json:"avatar"`
	Status       int    `json:"status" gorm:"default:1"` // 1=active, 0=disabled
	// Associations
	TeamMembers []TeamMember `json:"-"`
}

// Team represents a workspace/organization
type Team struct {
	BaseModel
	Name        string `json:"name" gorm:"not null"`
	Description string `json:"description"`
	OwnerID     string `json:"owner_id" gorm:"not null"`
	// Associations
	Members  []TeamMember `json:"members,omitempty"`
	Profiles []Profile    `json:"-"`
}

// TeamMember represents the many-to-many relationship between User and Team
type TeamMember struct {
	BaseModel
	TeamID string `json:"team_id" gorm:"not null;index"`
	UserID string `json:"user_id" gorm:"not null;index"`
	Role   string `json:"role" gorm:"default:'member'"` // owner, admin, member, viewer
	Status int    `json:"status" gorm:"default:1"`      // 1=active, 0=pending
	// Associations
	User User `json:"user,omitempty"`
	Team Team `json:"team,omitempty"`
}

// ========================
// Fingerprint Models
// ========================

// Fingerprint holds all browser fingerprint configuration
type Fingerprint struct {
	BaseModel
	TeamID string `json:"team_id" gorm:"not null;index"`
	Name   string `json:"name" gorm:"not null"`

	// Device Type
	DeviceType string `json:"device_type" gorm:"default:'desktop'"` // desktop, mobile

	// Basic Browser Info
	OS            string `json:"os"`             // Windows, macOS, Linux, Android, iOS
	OSVersion     string `json:"os_version"`     // e.g., 10, 11, 14.0
	BrowserType   string `json:"browser_type"`   // chrome, firefox
	BrowserVersion string `json:"browser_version"` // e.g., 124.0.0.0
	UserAgent     string `json:"user_agent"`

	// Screen
	ScreenWidth  int    `json:"screen_width"`
	ScreenHeight int    `json:"screen_height"`
	ColorDepth   int    `json:"color_depth" gorm:"default:24"`
	PixelRatio   float64 `json:"pixel_ratio" gorm:"default:1.0"`

	// Locale
	Language   string `json:"language"`   // e.g., en-US
	Languages  string `json:"languages"`  // JSON array string
	Timezone   string `json:"timezone"`   // e.g., America/New_York

	// Hardware
	CPUCores   int    `json:"cpu_cores"`
	MemoryGB   int    `json:"memory_gb"`
	Platform   string `json:"platform"` // Win32, MacIntel, Linux x86_64

	// Advanced Fingerprints
	CanvasMode    string `json:"canvas_mode" gorm:"default:'noise'"` // noise, block, real
	WebGLMode     string `json:"webgl_mode" gorm:"default:'noise'"`
	AudioMode     string `json:"audio_mode" gorm:"default:'noise'"`
	WebRTCMode    string `json:"webrtc_mode" gorm:"default:'disable'"` // disable, real, replace
	WebRTCLocalIP string `json:"webrtc_local_ip"`

	// Geolocation
	GeoMode    string  `json:"geo_mode" gorm:"default:'auto'"` // auto, custom, block
	Latitude   float64 `json:"latitude"`
	Longitude  float64 `json:"longitude"`
	Accuracy   float64 `json:"accuracy" gorm:"default:100"`

	// Font
	FontMode string `json:"font_mode" gorm:"default:'default'"` // default, custom, block

	// Media Devices
	MediaDevicesMode string `json:"media_devices_mode" gorm:"default:'fake'"` // fake, real, block

	// Associations
	Profiles []Profile `json:"-"`
}

// ========================
// Proxy Models
// ========================

// Proxy represents a proxy server configuration
type Proxy struct {
	BaseModel
	TeamID   string `json:"team_id" gorm:"not null;index"`
	Name     string `json:"name" gorm:"not null"`
	Protocol string `json:"protocol"` // http, https, socks5, ssh
	Host     string `json:"host"`
	Port     int    `json:"port"`
	Username string `json:"username"`
	Password string `json:"password"`

	// Detected info
	Country  string `json:"country"`
	City     string `json:"city"`
	IP       string `json:"ip"`
	LastCheck time.Time `json:"last_check"`
	IsValid  bool   `json:"is_valid"`

	// Associations
	Profiles []Profile `json:"-"`
}

// ========================
// Profile (Browser Session) Models
// ========================

// Profile represents a browser session (分身)
type Profile struct {
	BaseModel
	TeamID      string `json:"team_id" gorm:"not null;index"`
	CreatorID   string `json:"creator_id" gorm:"not null"`
	Name        string `json:"name" gorm:"not null"`
	Description string `json:"description"`
	Platform    string `json:"platform"` // amazon, facebook, tiktok, other
	Tags        string `json:"tags"`     // JSON array of tag strings
	GroupName   string `json:"group_name"`
	SortOrder   int    `json:"sort_order" gorm:"default:0"`

	// Linked resources
	FingerprintID string `json:"fingerprint_id" gorm:"index"`
	ProxyID       string `json:"proxy_id" gorm:"index"`

	// Browser state
	Status    string `json:"status" gorm:"default:'idle'"` // idle, running, error
	LastOpenAt *time.Time `json:"last_open_at"`

	// Notes
	Remark string `json:"remark"`

	// Associations
	Fingerprint *Fingerprint `json:"fingerprint,omitempty"`
	Proxy       *Proxy       `json:"proxy,omitempty"`
	Creator     *User        `json:"creator,omitempty"`
}

// ProfileAuthorization represents profile sharing between team members
type ProfileAuthorization struct {
	BaseModel
	ProfileID  string `json:"profile_id" gorm:"not null;index"`
	UserID     string `json:"user_id" gorm:"not null;index"`
	Permission string `json:"permission" gorm:"default:'use'"` // use, edit, manage
}
