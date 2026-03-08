# Fingerprint Browser Client — MVP

> 跨平台（Mac + Windows）指纹浏览器客户端，参考花漾浏览器设计，采用 Electron + React + TypeScript 前端、Go 后端架构。

---

## 技术栈总览

| 层次 | 技术 |
|---|---|
| 桌面客户端壳 | Electron 35 |
| 前端框架 | React 19 + TypeScript + Vite 7 |
| 样式 | TailwindCSS v4 |
| 状态管理 | Zustand（持久化到 localStorage） |
| HTTP 客户端 | Axios（统一封装，自动注入 JWT） |
| 后端语言 | Go 1.22 |
| Web 框架 | Gin |
| ORM | GORM + SQLite（pure-go，无 CGO 依赖） |
| 认证 | JWT（golang-jwt/jwt v5） |
| 跨域 | Gin CORS 中间件 |

---

## 项目目录结构

```
fingerprint-browser/
├── backend/                    # Go 后端服务
│   ├── cmd/server/main.go      # 服务入口
│   ├── config/config.go        # 配置（环境变量 / 默认值）
│   ├── internal/
│   │   ├── handlers/           # HTTP Handler 层
│   │   │   ├── auth.go         # 注册 / 登录 / 用户信息
│   │   │   ├── profile.go      # 分身 CRUD + 批量操作
│   │   │   ├── fingerprint.go  # 指纹配置 CRUD + 随机生成
│   │   │   ├── proxy.go        # 代理 CRUD + 连通性检测
│   │   │   ├── team.go         # 团队 + 成员管理
│   │   │   └── router.go       # 路由注册
│   │   ├── middleware/
│   │   │   ├── auth.go         # JWT 鉴权中间件
│   │   │   └── cors.go         # CORS 中间件
│   │   └── models/
│   │       ├── models.go       # 数据库模型定义
│   │       └── database.go     # 数据库初始化 + AutoMigrate
│   └── pkg/response/
│       └── response.go         # 统一响应结构
│
└── client/                     # Electron + React 前端
    ├── electron/
    │   ├── main.ts             # Electron 主进程
    │   └── preload.ts          # Preload 脚本（contextBridge）
    ├── src/
    │   ├── api/
    │   │   ├── client.ts       # Axios 实例 + 拦截器
    │   │   └── index.ts        # 所有 API 模块（auth/profile/fingerprint/proxy/team）
    │   ├── store/
    │   │   └── index.ts        # Zustand 全局状态（auth + ui）
    │   ├── types/
    │   │   └── index.ts        # 全局 TypeScript 类型定义
    │   ├── components/
    │   │   └── layout/
    │   │       └── MainLayout.tsx  # 主布局（侧边栏 + 顶部栏）
    │   ├── pages/
    │   │   ├── auth/
    │   │   │   └── LoginPage.tsx       # 登录 / 注册页
    │   │   ├── profiles/
    │   │   │   ├── ProfilesPage.tsx    # 分身管理列表页
    │   │   │   └── ProfileFormModal.tsx # 新建/编辑分身弹窗
    │   │   ├── fingerprints/
    │   │   │   ├── FingerprintsPage.tsx    # 指纹配置列表页
    │   │   │   └── FingerprintFormModal.tsx # 指纹配置弹窗（Basic/Hardware/Advanced 三标签）
    │   │   ├── proxies/
    │   │   │   ├── ProxiesPage.tsx     # 代理管理列表页
    │   │   │   └── ProxyFormModal.tsx  # 新建/编辑代理弹窗
    │   │   ├── team/
    │   │   │   └── TeamPage.tsx        # 团队管理页（角色说明 + 成员列表 + 邀请）
    │   │   └── settings/
    │   │       └── SettingsPage.tsx    # 设置页（账号信息 + 后端连接 + 内核路径）
    │   ├── App.tsx             # 路由配置（React Router v7）
    │   └── main.tsx            # React 入口
    ├── package.json
    ├── vite.config.ts
    └── tsconfig.app.json
```

---

## 快速启动

### 1. 启动 Go 后端

```bash
cd backend
go run ./cmd/server/main.go
# 默认监听 :8080
# 数据库文件自动创建于 ./data/fingerprint_browser.db
```

**环境变量（可选，均有默认值）：**

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `8080` | 监听端口 |
| `JWT_SECRET` | `fingerprint-browser-secret-key` | JWT 签名密钥（生产环境必须修改） |
| `DB_PATH` | `./data/fingerprint_browser.db` | SQLite 文件路径 |
| `GIN_MODE` | `debug` | 生产环境设为 `release` |

### 2. 启动前端开发服务器

```bash
cd client
pnpm install
pnpm dev
# 访问 http://localhost:5173
```

### 3. 打包 Electron 桌面应用

```bash
cd client
pnpm build          # 先构建 React
pnpm electron:build # 再打包 Electron（生成 Mac .dmg / Windows .exe）
```

---

## API 接口总览

### 认证模块 `/api/v1/auth`

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/register` | 注册（自动创建默认团队） |
| POST | `/login` | 登录，返回 JWT + 团队列表 |
| GET | `/me` | 获取当前用户信息（需认证） |

### 分身管理 `/api/v1/teams/:teamId/profiles`

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/` | 分页查询分身列表（支持关键词 + 平台过滤） |
| POST | `/` | 创建分身 |
| GET | `/:id` | 获取分身详情 |
| PUT | `/:id` | 更新分身 |
| DELETE | `/:id` | 删除分身 |
| POST | `/batch-delete` | 批量删除 |
| PATCH | `/:id/status` | 更新分身状态（running/stopped） |

### 指纹配置 `/api/v1/teams/:teamId/fingerprints`

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/` | 获取指纹配置列表 |
| POST | `/` | 创建指纹配置 |
| GET | `/:id` | 获取指纹配置详情 |
| PUT | `/:id` | 更新指纹配置 |
| DELETE | `/:id` | 删除指纹配置 |
| POST | `/api/v1/fingerprints/generate-random` | 生成随机指纹（无需团队上下文） |

### 代理管理 `/api/v1/teams/:teamId/proxies`

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/` | 获取代理列表 |
| POST | `/` | 添加代理 |
| PUT | `/:id` | 更新代理 |
| DELETE | `/:id` | 删除代理 |
| POST | `/:id/check` | 检测代理连通性（返回 IP 归属地） |
| POST | `/api/v1/proxies/check` | 直接检测代理（不保存） |

### 团队管理 `/api/v1/teams`

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/` | 获取我加入的所有团队 |
| POST | `/` | 创建新团队 |
| GET | `/:teamId` | 获取团队详情 + 成员列表 |
| POST | `/:teamId/members` | 邀请成员（通过邮箱） |
| PUT | `/:teamId/members/:userId` | 修改成员角色 |
| DELETE | `/:teamId/members/:userId` | 移除成员 |

---

## 数据库模型

```
User          用户账号（id, email, username, password_hash, avatar）
Team          团队（id, name, owner_id, description）
TeamMember    团队成员关系（team_id, user_id, role: owner/admin/member/viewer）
Fingerprint   指纹配置模板（os, browser, canvas/webgl/audio 策略, webrtc, geolocation...）
Proxy         代理配置（protocol, host, port, username, password, last_check_at, country）
Profile       浏览器分身（name, platform, group, fingerprint_id, proxy_id, status, remark）
ProfileAuthorization  分身授权记录（profile_id, user_id, permissions）
```

---

## 扩展性设计说明

本项目在架构层面为后续功能迭代预留了充分的扩展空间：

### 后端扩展点

1. **Handler 层解耦**：每个业务模块（auth/profile/fingerprint/proxy/team）均为独立 Handler 结构体，新增模块只需新建文件并在 `router.go` 注册路由即可。
2. **模型扩展**：`models.go` 中每个模型均可独立扩展字段，GORM AutoMigrate 会自动处理新增列。
3. **RPA 模块预留**：`Profile` 模型中的 `Status` 字段和 `ProfileAuthorization` 表为后续 RPA 自动化、分身授权共享功能预留了数据结构。
4. **内核对接接口**：后端 `profile.go` 中的启动逻辑预留了 `kernel_http_api` 调用点，对接团队自研 Chromium 内核只需填充该处的 HTTP 调用逻辑。

### 前端扩展点

1. **路由扩展**：`App.tsx` 采用 React Router v7 嵌套路由，新增页面只需在 `MainLayout` 下添加 `<Route>` 即可。
2. **侧边栏扩展**：`MainLayout.tsx` 的导航菜单通过配置数组驱动，新增菜单项只需在数组中添加一条记录。
3. **API 层扩展**：`src/api/index.ts` 按模块组织，新增 API 模块只需在对应模块下添加函数。
4. **类型系统**：`src/types/index.ts` 集中管理所有 TypeScript 接口定义，确保类型安全贯穿全项目。
5. **状态管理扩展**：Zustand store 采用 slice 模式，新增全局状态只需在 `store/index.ts` 中添加新的 slice。

### 后续迭代路线图（建议）

| 阶段 | 功能 |
|---|---|
| v1.1 | 分身启动（对接自研 Chromium 内核 HTTP API） |
| v1.2 | 代理连通性检测（真实 HTTP 探测） |
| v1.3 | 指纹随机生成算法优化（真实 UA 数据库） |
| v2.0 | RPA 自动化（录制 + 回放 + 批量执行） |
| v2.1 | 多窗口同步器（群控功能） |
| v2.2 | 操作审计日志 + 屏幕录像 |
| v3.0 | 云端数据同步 + 多设备登录 |

---

## 部署到云服务器

```bash
# 1. 编译 Go 后端（Linux amd64）
cd backend
GOOS=linux GOARCH=amd64 go build -o fingerprint-browser-server ./cmd/server/main.go

# 2. 上传到服务器并运行
scp fingerprint-browser-server user@your-server:/opt/fingerprint-browser/
ssh user@your-server
cd /opt/fingerprint-browser
JWT_SECRET=your-production-secret GIN_MODE=release ./fingerprint-browser-server

# 3. 前端客户端修改后端地址
# 在客户端 Settings 页面将 API Server URL 改为 https://your-server-domain
```

---

*Version: 1.0.0 (MVP) | Built with Electron + React + Go*
