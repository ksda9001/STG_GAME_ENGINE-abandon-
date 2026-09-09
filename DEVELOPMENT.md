# STG_MAKER — 通用弹幕射击游戏制作引擎

## 跨 AI 协同开发主设计规格书 (Master Development Specification)

> **致后续接手开发的 AI 工程师 / 开发者：**
> 本文档是本项目**唯一权威**的系统架构与规范基准。当更换不同的大语言模型（Claude、Gemini、Cursor、Antigravity、DeepSeek、GPT 等）继续开发时，请严格遵守本文档中定义的**数据协议、性能约束（零 GC 原则）、双模 AI 接入机制以及双模触屏输入系统**，严禁擅自推翻已确立的核心架构。
>
> **核心原则：本项目是一个通用的 STG 游戏制作工具/引擎，而不是任何一款具体的游戏。引擎中不得硬编码任何特定游戏的角色名、剧情、关卡数据、音效波形或 3D 场景。所有游戏内容必须由用户通过编辑器或项目配置文件自行定义。**

---

## 目录

1. [项目定位与核心原则](#1-项目定位与核心原则)
2. [总体系统架构与技术选型](#2-总体系统架构与技术选型)
3. [数据驱动协议规范 (Data Schema)](#3-数据驱动协议规范-data-schema)
4. [运行时引擎规范 (Runtime Engine)](#4-运行时引擎规范-runtime-engine)
5. [编辑器 UI 规范 (Studio Editor)](#5-编辑器-ui-规范-studio-editor)
6. [双模 AI 接入规范 (Dual AI Integration)](#6-双模-ai-接入规范-dual-ai-integration)
7. [双模移动端触控规范 (Dual Touch Control)](#7-双模移动端触控规范-dual-touch-control)
8. [音频系统规范 (Audio System)](#8-音频系统规范-audio-system)
9. [多端导出管线 (Multi-Platform Export)](#9-多端导出管线-multi-platform-export)
10. [代码工程目录与开发指令](#10-代码工程目录与开发指令)
11. [实施路线图 (Roadmap)](#11-实施路线图-roadmap)

---

## 1. 项目定位与核心原则

### 1.1 项目定位

STG_MAKER 是一个**面向 Web / PC 桌面 / 移动端**的可视化弹幕射击游戏 (STG / Shoot 'em up) 制作工具。用户通过可视化编辑器手工创建 STG 游戏，制作完成后可导出为独立可运行的客户端程序（PC .exe / 移动端 .apk / 独立 HTML）。

本工具的目标用户是想要制作**纵向卷轴弹幕射击游戏**的创作者。工具本身**不包含任何预设的游戏内容**——没有预设角色、没有预设关卡、没有预设音乐。一切游戏内容由用户自行创建。

### 1.2 对标风格

制作工具导出的游戏在**视觉风格和玩法机制**上应能接近《东方永夜抄》（Touhou 8: Imperishable Night）级别的表现力：

- 高密度弹幕（同屏 6000+ 发子弹，60fps）
- 3D 透视背景 + 2D 像素级精确判定的双层渲染
- Boss 多阶段攻击模式切换
- 擦弹(Graze)、决死(Deathbomb)、低速(Focus)等经典 STG 机制（均可由用户启用/禁用/参数化配置）
- 符卡发动演出（阶段切换动画，样式可配置）

**但工具本身不应硬编码任何东方 Project 的具体角色、符卡名称、剧情或场景。** 用户可以用本工具制作东方风格游戏，也可以制作雷电、怒首领蜂、虫姫、斑鸠等任何 STG 风格的游戏。

### 1.3 绝对禁止事项

在实现本引擎时，以下行为**严格禁止**：

| 禁止项 | 原因 |
|---|---|
| 硬编码角色名（博丽灵梦、雾雨魔理沙等） | 这是制作工具，不是游戏 |
| 硬编码符卡/关卡名称 | 所有名称由用户自行填写 |
| 硬编码特定 3D 背景场景（竹林、满月等） | 背景由用户通过配置自行搭建 |
| 硬编码不可替换的音效波形 | 音频系统必须是可配置的槽位系统 |
| 硬编码玩法参数（移速、判定半径等）为 readonly 常量 | 所有玩法参数必须从项目配置中读取 |
| 硬编码特定游戏机制为引擎核心（人妖槽、刻符等） | 特殊机制通过可选的自定义计量槽实现 |
| 硬编码按键绑定 | 按键映射必须可配置 |
| 硬编码舞台分辨率 448×512 | 分辨率从项目配置中读取 |

---

## 2. 总体系统架构与技术选型

### 2.1 三层解耦架构

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        AI 控制接入层 (Dual AI)                          │
│  ┌───────────────────────────────┐  ┌────────────────────────────────┐ │
│  │ A. 外部 MCP 协议              │  │ B. 编辑器内置 AI 对话面板      │ │
│  │    Stdio + WebSocket:3001     │  │    网页端自然语言 → 结构化指令  │ │
│  │    (Claude / Cursor / AGY)    │  │    (无需外部环境)              │ │
│  └──────────────┬────────────────┘  └───────────────┬────────────────┘ │
└─────────────────┼───────────────────────────────────┼─────────────────┘
                  │ JSON-RPC / WebSocket               │ 直接调用
                  ▼                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Web 可视化制作工作台 (Studio Editor)                  │
│  - React 19 + TypeScript + Vite + Tailwind CSS v4                      │
│  - 模块：视口(Viewport) / 阶段编辑器 / 发射器调参 / 背景编辑器          │
│  -       AI面板 / 音频编辑器 / 自机配置 / 导出器                        │
│  - 运行在 http://localhost:3000                                        │
└────────────────────────────────┬────────────────────────────────────────┘
                                 │ 传递 ProjectConfig / 实时预览
                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 Three.js 弹幕核心渲染引擎 (Runtime Engine)               │
│  - 双层相机：3D 透视 (背景) + 2D 正交 (弹幕/自机)                       │
│  - InstancedMesh 单 Draw Call 批量渲染 (6000+ 子弹)                     │
│  - Float32Array SoA 零 GC 内存池                                       │
│  - SpatialHashGrid 空间哈希碰撞检测                                     │
│  - 所有参数从 ProjectConfig 数据驱动，脱离 React 可独立运行              │
└─────────────────────────────────────────────────────────────────────────┘
```

**关键设计约束：Runtime Engine 层必须完全脱离 React，可以独立运行。** 这意味着导出的游戏不需要 React——只需要 Three.js + 纯 TypeScript 运行时 + 一份 ProjectConfig JSON。

### 2.2 技术选型（已确定，不可更改）

| 层 | 技术 | 版本 | 用途 |
|---|---|---|---|
| 编辑器 UI | React | 19 | 编辑器界面组件 |
| 语言 | TypeScript | 7.0+ | 全项目强类型 |
| 构建 | Vite | 8+ | 开发服务器与打包 |
| 样式 | Tailwind CSS | v4 | 编辑器 UI 样式 |
| 图标 | Lucide React | latest | 编辑器图标 |
| 渲染 | Three.js | 0.186+ | 3D 背景 + 2D 弹幕渲染 |
| MCP SDK | @modelcontextprotocol/sdk | 1.30+ | AI 外部接入协议 |
| WebSocket | ws | 8+ | MCP → 编辑器实时推送 |
| PC 导出 | Tauri | v2 | 桌面端独立包 (~15MB) |
| 移动导出 | Capacitor | latest | Android/iOS 包装 |

### 2.3 已安装的 npm 依赖

```json
{
  "dependencies": {
    "clsx": "^2.1.1",
    "lucide-react": "^1.43.0",
    "react": "^19.2.8",
    "react-dom": "^19.2.8",
    "tailwind-merge": "^3.6.0",
    "three": "^0.186.0",
    "ws": "^8.21.3"
  },
  "devDependencies": {
    "@modelcontextprotocol/sdk": "^1.30.0",
    "@tailwindcss/vite": "^4.3.3",
    "@types/node": "^26.5.0",
    "@types/react": "^19.2.18",
    "@types/react-dom": "^19.2.7",
    "@types/three": "^0.185.4",
    "@types/ws": "^8.18.1",
    "@vitejs/plugin-react": "^6.1.1",
    "autoprefixer": "^10.5.5",
    "postcss": "^8.5.28",
    "tailwindcss": "^4.3.3",
    "tsx": "^4.23.13",
    "typescript": "^7.0.2",
    "vite": "^8.2.2"
  }
}
```

---

## 3. 数据驱动协议规范 (Data Schema)

**定义文件：`src/schema/types.ts`**

所有游戏数据均采用纯 JSON 序列化，严禁挂载带有生命周期的方法或复杂原型链。编辑器与运行时通过 `ProjectConfig` 这一个顶层数据结构交互。

### 3.1 顶层项目配置 `ProjectConfig`

```typescript
export interface ProjectConfig {
  id: string;                          // 项目唯一 ID (UUID)
  title: string;                       // 游戏标题 (用户自定义)
  author: string;                      // 作者名
  version: string;                     // 版本号
  description: string;                 // 项目描述

  // ─── 舞台与画面 ───
  stageWidth: number;                  // 主战斗区宽度 (像素, 用户自定义, 如 448)
  stageHeight: number;                 // 主战斗区高度 (像素, 用户自定义, 如 512)

  // ─── 玩家配置 ───
  player: PlayerConfig;

  // ─── 输入配置 ───
  input: InputConfig;

  // ─── 音频配置 ───
  audio: AudioConfig;

  // ─── 阶段列表 (关卡内容) ───
  phases: PhaseConfig[];               // 按顺序的 Boss 攻击阶段
  currentPhaseIndex: number;           // 编辑器当前聚焦的阶段索引

  // ─── HUD 配置 ───
  hud: HudConfig;

  // ─── 弹幕引擎配置 ───
  engine: EngineConfig;

  // ─── 自定义计量槽 (可选，用于实现特殊机制) ───
  customGauges: CustomGaugeConfig[];
}
```

### 3.2 玩家(自机)配置 `PlayerConfig`

```typescript
export interface PlayerConfig {
  // ─── 移动参数 ───
  normalSpeed: number;                 // 普通移速 (像素/帧, 建议 3.0~6.0)
  focusSpeed: number;                  // 低速(Focus)移速 (像素/帧, 建议 1.5~2.5)

  // ─── 碰撞判定 ───
  hitRadius: number;                   // 中弹判定半径 (像素, 建议 1.5~3.0)
  grazeEnabled: boolean;               // 是否启用擦弹机制
  grazeRadius: number;                 // 擦弹判定半径 (像素, 建议 15~25, 仅 grazeEnabled=true 时有效)
  grazeScore: number;                  // 每次擦弹得分

  // ─── 生存机制 ───
  initialLives: number;                // 初始残机数 (建议 3)
  initialBombs: number;                // 初始 Bomb 数 (建议 3)
  deathbombEnabled: boolean;           // 是否启用决死(Deathbomb)机制
  deathbombFrames: number;             // 决死判定缓冲帧数 (建议 8~10, 0=禁用)
  respawnInvulnerableFrames: number;   // 复活后无敌帧数 (建议 120=2秒)
  bombInvulnerableFrames: number;      // Bomb 期间无敌帧数 (建议 180=3秒)
  bombDamage: number;                  // Bomb 对 Boss 的伤害值
  bombClearsBullets: boolean;          // Bomb 是否清屏所有敌弹

  // ─── 自机武器 ───
  weapons: PlayerWeaponConfig[];       // 自机射击配置 (至少 1 种武器)

  // ─── 出生位置 ───
  spawnX: number;                      // 初始 X 坐标 (像素, 通常为 stageWidth/2)
  spawnY: number;                      // 初始 Y 坐标 (像素, 通常为 stageHeight - 80)
  borderPadding: number;               // 活动范围边距 (像素, 建议 12)

  // ─── 视觉 ───
  spriteUrl?: string;                  // 自机贴图 URL (可选, 不填则使用默认几何体)
  spriteWidth?: number;                // 贴图渲染宽度
  spriteHeight?: number;               // 贴图渲染高度
  hitboxIndicatorColor: string;        // Focus 时碰撞体指示点颜色 (hex, 如 '#ff0000')
}

export interface PlayerWeaponConfig {
  id: string;
  name: string;                        // 武器名称
  fireRate: number;                    // 射击间隔帧数 (如 4 = 每 4 帧发射一次)
  bulletSpeed: number;                 // 子弹速度 (像素/帧)
  bulletDamage: number;                // 每发伤害
  bulletSpriteUrl?: string;            // 子弹贴图 URL (可选)
  maxBullets: number;                  // 同屏最大自机子弹数 (建议 60)

  // 弹道定义
  barrels: PlayerBarrelConfig[];       // 枪口列表
}

export interface PlayerBarrelConfig {
  offsetX: number;                     // 相对自机中心的 X 偏移
  offsetY: number;                     // 相对自机中心的 Y 偏移
  angle: number;                       // 射击角度 (度数, 270=正上方)
  focusOffsetX?: number;               // Focus 模式下的 X 偏移 (收束射击)
  focusAngle?: number;                 // Focus 模式下的角度 (收束射击)
}
```

### 3.3 阶段配置 `PhaseConfig`

> **术语说明**：在东方系列中称为"符卡(Spell Card)"，在本引擎中统一使用"阶段(Phase)"这个更通用的术语。用户在编辑器中可以自行命名。

```typescript
export interface PhaseConfig {
  id: string;                          // 阶段唯一 ID
  name: string;                        // 阶段名称 (用户自定义, 如 "Phase 1" 或 "梦符「封魔阵」")
  subtitle?: string;                   // 副标题 (可选)
  bossName: string;                    // Boss 名称 (用户自定义)
  duration: number;                    // 倒计时秒数 (通常 30~60)
  health: number;                      // Boss 血量
  clearBonus: number;                  // 通过本阶段的奖励分

  // ─── Boss 行为 ───
  boss: BossConfig;

  // ─── 弹幕发射器列表 ───
  emitters: EmitterConfig[];

  // ─── 背景配置 ───
  background: BackgroundConfig;

  // ─── 阶段切换演出 ───
  announcement: PhaseAnnouncementConfig;
}

export interface BossConfig {
  // ─── 视觉 ───
  spriteUrl?: string;                  // Boss 贴图 URL (可选, 不填则用默认几何体)
  spriteWidth?: number;
  spriteHeight?: number;
  hitRadius: number;                   // Boss 受击判定半径 (像素, 如 28)
  defaultColor: string;                // 默认几何体颜色 (hex, 如 '#8822ff')

  // ─── 移动模式 ───
  movement: BossMovementConfig;
}

export interface BossMovementConfig {
  type: 'hover' | 'waypoints' | 'tracking' | 'stationary';

  // type='hover' 时的参数 (默认模式: 正弦/余弦飘浮)
  hoverCenterX?: number;               // 飘浮中心 X (像素)
  hoverCenterY?: number;               // 飘浮中心 Y (像素)
  hoverAmplitudeX?: number;            // X 方向振幅 (像素, 如 90)
  hoverAmplitudeY?: number;            // Y 方向振幅 (像素, 如 15)
  hoverSpeedX?: number;                // X 方向角速度 (如 0.02)
  hoverSpeedY?: number;                // Y 方向角速度 (如 0.03)

  // type='waypoints' 时的参数 (按路径点列表移动)
  waypoints?: { x: number; y: number; duration: number }[];

  // type='tracking' 时的参数 (缓慢追踪自机 X 坐标)
  trackingSpeed?: number;              // 追踪速度系数 (0~1, 如 0.02)
  trackingY?: number;                  // 固定的 Y 坐标
}
```

### 3.4 弹幕发射器配置 `EmitterConfig`

```typescript
// ─── 弹幕弹形 ───
// 这是内置基础弹形。用户也可通过 spriteUrl 使用自定义贴图。
export type BulletShape =
  | 'circle_small'    // 小圆弹 (光点)
  | 'circle_mid'      // 中球
  | 'circle_big'      // 大玉
  | 'rice'            // 米弹 (椭圆长条)
  | 'needle'          // 针弹
  | 'scale'           // 鳞弹
  | 'star'            // 星弹
  | 'butterfly'       // 蝶弹
  | 'laser_segment'   // 激光段
  | 'custom';         // 自定义贴图 (需配合 spriteUrl)

// ─── 弹幕颜色 ───
// 预设调色板 (引擎渲染时映射为 hex)。用户也可用 customColorHex 直接指定颜色。
export type BulletColor =
  | 'red' | 'dark_red' | 'orange' | 'yellow'
  | 'green' | 'cyan' | 'blue' | 'dark_blue'
  | 'purple' | 'magenta' | 'white' | 'black'
  | 'custom';

// ─── 发射阵列形态 ───
export type EmitterPattern =
  | 'ring'            // 环形扩散 (正多边形)
  | 'spiral'          // 螺旋 (旋转连续发射)
  | 'spread'          // 扇形 (朝指定方向)
  | 'aim_player'      // 自机狙 (直线射向玩家)
  | 'aim_spread'      // 自机狙扇形 (朝玩家方向展开扇面)
  | 'rose'            // 玫瑰线 (数学多瓣曲线)
  | 'fibonacci'       // 黄金螺旋
  | 'flower_burst';   // 炸裂式花朵

export interface EmitterConfig {
  id: string;
  name: string;                        // 发射器名称 (用户自定义, 如 "旋转扩散 A")
  pattern: EmitterPattern;
  bulletShape: BulletShape;
  color: BulletColor;
  customColorHex?: string;             // 当 color='custom' 时使用
  bulletSpriteUrl?: string;            // 当 bulletShape='custom' 时使用
  bulletSpriteWidth?: number;
  bulletSpriteHeight?: number;

  // ─── 空间与分布 ───
  ways: number;                        // 每次发射的条数 (如 16 环)
  rings: number;                       // 连续环数 (如 3 重环)
  ringInterval: number;                // 重环之间的间隔帧数
  spreadAngle: number;                 // 展开角度 (度, 360=全方位)

  // ─── 速度与运动 ───
  speed: number;                       // 子弹初速度 (像素/帧)
  speedAcc: number;                    // 加速度 (像素/帧²)
  speedMin?: number;                   // 最小速度限制
  speedMax?: number;                   // 最大速度限制

  // ─── 角度与旋转 ───
  angle: number;                       // 基础射角 (度, 0=正右, 90=正下, 270=正上)
  angleVelocity: number;               // 角速度 (度/帧, 正=顺时针)
  angleAccel?: number;                 // 角加速度

  // ─── 发射频率 ───
  interval: number;                    // 发射间隔 (帧数)
  delay: number;                       // 阶段开始后延迟启动帧数
  duration: number;                    // 持续发射帧数 (-1=无限)

  // ─── 偏移位置 ───
  offsetX: number;                     // 相对 Boss 中心的 X 偏移
  offsetY: number;                     // 相对 Boss 中心的 Y 偏移

  // ─── 子弹二次变向事件队列 ───
  actions: BulletAction[];
}

export interface BulletAction {
  triggerFrame: number;                // 触发时机 (子弹生成后第 N 帧)
  type:
    | 'change_speed'                   // 改变速度
    | 'change_angle'                   // 改变角度 (增量)
    | 'aim_player'                     // 转向瞄准自机
    | 'turn'                           // 绝对转向
    | 'accelerate'                     // 改变加速度
    | 'color_transform';               // 变色
  value: number;                       // 目标值 (速度/角度增量/加速度)
  value2?: number;                     // 辅助参数 (过渡帧数等)
  newColor?: BulletColor;              // 当 type='color_transform' 时
  newColorHex?: string;                // 当 newColor='custom' 时
}
```

### 3.5 背景配置 `BackgroundConfig`

```typescript
export interface BackgroundConfig {
  layers: BackgroundLayerConfig[];     // 背景层列表 (从后到前渲染)
  ambientColor?: string;               // 全局环境光颜色 (hex, 如 '#111111')
}

export interface BackgroundLayerConfig {
  id: string;
  type: '2d_scroll' | '3d_geometry' | 'particle' | 'shader';

  // ─── type='2d_scroll' (2D 纹理滚动层) ───
  textureUrl?: string;                 // 背景贴图 URL
  scrollSpeedX?: number;               // X 方向滚动速度 (像素/帧)
  scrollSpeedY?: number;               // Y 方向滚动速度 (像素/帧, 正=向下)
  repeatX?: boolean;                   // X 方向平铺
  repeatY?: boolean;                   // Y 方向平铺
  opacity?: number;                    // 透明度 (0~1)
  blending?: 'normal' | 'additive';    // 混合模式

  // ─── type='3d_geometry' (3D 几何体层) ───
  geometryType?: 'cylinders' | 'spheres' | 'cubes' | 'ring' | 'grid';
  geometryCount?: number;              // 几何体数量
  geometryColor?: string;              // 颜色 (hex)
  geometryColorAlt?: string;           // 交替颜色 (hex)
  geometrySpread?: number;             // 分布范围
  geometryScale?: { x: number; y: number; z: number };
  geometryRotationSpeed?: number;      // 旋转速度 (弧度/帧)
  positionZ?: number;                  // 层深度

  // ─── type='particle' (粒子层) ───
  particleCount?: number;              // 粒子数量
  particleColor?: string;              // 粒子颜色
  particleSize?: number;               // 粒子大小
  particleSpeedY?: number;             // 粒子飘落/上升速度
  particleSpread?: number;             // 分布范围

  // ─── type='shader' (自定义 Shader) ───
  shaderCode?: string;                 // GLSL fragment shader 代码
}
```

### 3.6 HUD 配置 `HudConfig`

```typescript
export interface HudConfig {
  // HUD 面板控制哪些元素显示在游戏画面侧边或叠加层上
  showScore: boolean;
  showHiScore: boolean;
  showLives: boolean;
  showBombs: boolean;
  showGraze: boolean;                  // 仅当 player.grazeEnabled=true 时有意义
  showBossHealth: boolean;
  showPhaseTimer: boolean;
  showPhaseName: boolean;
  showFps: boolean;                    // 调试用 FPS 显示
  showBulletCount: boolean;            // 调试用弹幕计数

  // ─── 自定义样式 ───
  panelPosition: 'right' | 'left' | 'overlay';   // HUD 面板位置
  backgroundColor: string;            // 面板背景色 (hex)
  textColor: string;                   // 文字颜色 (hex)
  accentColor: string;                 // 强调色 (用于高亮分数等, hex)

  // ─── 生命/Bomb 图标 ───
  lifeIcon: string;                    // 残机图标 (单字符或 emoji, 如 '★' '♥' '▲')
  bombIcon: string;                    // Bomb 图标 (如 '☆' '◆' '💣')

  // ─── 自定义计量槽显示 ───
  showCustomGauges: boolean;           // 是否在 HUD 中显示自定义计量槽
}
```

### 3.7 自定义计量槽 `CustomGaugeConfig`

> 用于实现特殊机制，如东方的"人妖槽"、怒首领蜂的"怒气系统"、护盾值等。这些不是引擎核心功能，而是可选的用户自定义扩展。

```typescript
export interface CustomGaugeConfig {
  id: string;
  name: string;                        // 显示名称 (如 "怒气" "护盾" "能量")
  minValue: number;                    // 最小值 (如 -100)
  maxValue: number;                    // 最大值 (如 100)
  initialValue: number;                // 初始值
  color: string;                       // 计量槽颜色 (hex)
  showInHud: boolean;                  // 是否在 HUD 中显示

  // ─── 自动变化规则 ───
  rules: GaugeRule[];
}

export interface GaugeRule {
  trigger: 'on_graze' | 'on_kill' | 'on_hit' | 'on_focus' | 'on_unfocus' | 'per_frame';
  delta: number;                       // 每次触发的变化量
}
```

### 3.8 输入配置 `InputConfig`

```typescript
export interface InputConfig {
  // ─── 移动端触控模式 ───
  touchMode: 'relative_drag' | 'virtual_joystick' | 'hybrid';
  // relative_drag: 指尖相对滑动 (手指可在任意位置拖动)
  // virtual_joystick: 虚拟摇杆 (屏幕左下角)
  // hybrid: 用户可在游戏内切换两种模式

  // ─── 开火模式 ───
  fireMode: 'auto' | 'manual' | 'selectable';
  // auto: 自动开火 (触屏默认推荐)
  // manual: 手动按键开火
  // selectable: 用户可在游戏内切换

  // ─── 键盘绑定 ───
  keyBindings: KeyBindingsConfig;

  // ─── 触控灵敏度 ───
  touchSensitivity: number;            // 触屏相对滑动灵敏度 (建议 1.0)
  joystickRadius: number;              // 虚拟摇杆最大半径 (像素, 建议 45)
}

export interface KeyBindingsConfig {
  moveUp: string[];                    // 如 ['ArrowUp', 'KeyW']
  moveDown: string[];                  // 如 ['ArrowDown', 'KeyS']
  moveLeft: string[];                  // 如 ['ArrowLeft', 'KeyA']
  moveRight: string[];                 // 如 ['ArrowRight', 'KeyD']
  shoot: string[];                     // 如 ['KeyZ', 'Space']
  bomb: string[];                      // 如 ['KeyX']
  focus: string[];                     // 如 ['ShiftLeft', 'ShiftRight']
  pause: string[];                     // 如 ['Escape', 'KeyP']
}
```

### 3.9 音频配置 `AudioConfig`

```typescript
export interface AudioConfig {
  masterVolume: number;                // 主音量 (0.0~1.0)
  bgmEnabled: boolean;                // 是否启用背景音乐
  sfxEnabled: boolean;                 // 是否启用音效

  // ─── 背景音乐 ───
  bgm?: BgmConfig;

  // ─── 音效槽位 ───
  sfxSlots: SfxSlotConfig[];
}

// 详见第 8 章
```

### 3.10 引擎配置 `EngineConfig`

```typescript
export interface EngineConfig {
  bulletPoolSize: number;              // 弹幕对象池容量 (建议 6000)
  spatialGridCellSize: number;         // 空间哈希网格单元格大小 (像素, 建议 32)
  bulletDespawnMargin: number;         // 子弹超出舞台多远后回收 (像素, 建议 40)
  bulletSpeedMin: number;              // 子弹最小速度钳位 (建议 0.1)
  bulletSpeedMax: number;              // 子弹最大速度钳位 (建议 20.0)
}
```

### 3.11 阶段切换演出配置 `PhaseAnnouncementConfig`

```typescript
export interface PhaseAnnouncementConfig {
  enabled: boolean;                    // 是否启用阶段切换横幅
  style: 'banner_slide' | 'fade_center' | 'none';
  durationFrames: number;             // 演出持续帧数 (建议 120~180)

  // ─── 视觉样式 ───
  backgroundColor: string;            // 横幅背景色 (hex, 如 '#cc1133')
  textColor: string;                   // 文字颜色 (hex, 如 '#ffd700')
  showBossName: boolean;               // 是否显示 Boss 名
  showClearBonus: boolean;             // 是否显示奖分
  iconText?: string;                   // 横幅装饰文字/图标 (如 '符' '⚠' '★', 可留空)
  iconColor?: string;                  // 图标颜色
}
```

### 3.12 预设模板文件 `presets.ts`

**此文件提供空白/极简的初始项目配置和发射器模板库。**

```typescript
// presets.ts 应导出：
// 1. EMPTY_PROJECT: ProjectConfig — 完全空白的项目 (0 个阶段)
// 2. DEMO_PROJECT: ProjectConfig — 极简演示项目 (2~3 个无名阶段, 纯几何弹幕)
// 3. EMITTER_TEMPLATES: Record<string, Partial<EmitterConfig>> — 通用数学弹幕模板库

// 发射器模板库示例 (使用通用数学名称, 不含任何角色名):
// - 'ring_16way': 16 环等距扩散
// - 'double_spiral': 双向螺旋花绽
// - 'aimed_fan_5way': 5 路自机狙扇形
// - 'fibonacci_bloom': 黄金角斐波那契花开
// - 'pulsing_ring': 脉冲环阵 (先减速再加速)
// - 'cross_laser': 十字激光网格
```

---

## 4. 运行时引擎规范 (Runtime Engine)

**目录：`src/runtime/`**

运行时引擎是 STG_MAKER 的核心。它完全脱离 React，仅依赖 Three.js 和纯 TypeScript。导出的独立游戏只需要 Runtime + 一份 `ProjectConfig` JSON 即可运行。

### 4.1 零 GC（Zero Garbage Collection）铁律

**在主游戏循环（`tick()` / `requestAnimationFrame` 回调）中，严禁任何触发垃圾回收的操作：**

| 禁止 | 原因 | 替代方案 |
|---|---|---|
| `new THREE.Vector3()` | 在堆上分配新对象 | 使用预分配的私有成员变量复用 |
| `new Array()` / `[...]` | 分配新数组 | 使用固定大小的 TypedArray |
| `{ ...obj }` / `Object.assign` | 浅拷贝创建新对象 | 直接修改已有对象属性 |
| `array.map()` / `array.filter()` | 返回新数组 | 使用 for 循环遍历 |
| `string + string` 拼接 | 创建新字符串 | 仅在非热路径使用 |

### 4.2 模块拆分

| 文件 | 类名 | 职责 |
|---|---|---|
| `BulletPool.ts` | `BulletPool` | SoA 弹幕对象池 (Float32Array) |
| `SpatialHashGrid.ts` | `SpatialHashGrid` | 空间哈希网格碰撞检测 |
| `Player.ts` | `Player` | 自机逻辑 (从 PlayerConfig 读取所有参数) |
| `DanmakuRenderer.ts` | `DanmakuRenderer` | Three.js 双层渲染 (3D 背景 + 2D 弹幕) |
| `InputManager.ts` | `InputManager` | 键盘 + 手柄 + 双模触屏输入 |
| `AudioManager.ts` | `AudioManager` | 槽位制音频系统 |
| `GameEngine.ts` | `GameEngine` | 主循环状态机 (协调以上所有模块) |

### 4.3 `BulletPool` 详细设计

**架构：Structure of Arrays (SoA)**

```
                     index:  0    1    2    3    ...   5999
Float32Array posX:         [x0] [x1] [x2] [x3] [...] [x5999]
Float32Array posY:         [y0] [y1] [y2] [y3] [...] [y5999]
Float32Array velX:         [vx] [vx] [vx] [vx] [...] [vx]
Float32Array velY:         [vy] [vy] [vy] [vy] [...] [vy]
Float32Array speed:        [s0] [s1] [s2] [s3] [...] [s5999]
Float32Array angle:        [a0] [a1] [a2] [a3] [...] [a5999]
Float32Array speedAcc:     [sa] [sa] [sa] [sa] [...] [sa]
Float32Array angleVel:     [av] [av] [av] [av] [...] [av]
Uint8Array   active:       [ 1] [ 0] [ 1] [ 1] [...] [ 0]
Uint8Array   shapeIndex:   [ 3] [ 0] [ 1] [ 7] [...] [ 0]
Uint8Array   colorIndex:   [ 0] [ 5] [ 2] [ 9] [...] [ 0]
```

**关键接口**：

```typescript
class BulletPool {
  constructor(capacity: number);       // 从 engine.bulletPoolSize 传入
  spawn(x, y, speed, angle, speedAcc, angleVel, shapeIdx, colorIdx): number;
  update(): void;                      // 每帧更新所有活跃子弹的位置
  clear(): void;                       // 清空所有子弹 (用于 Bomb / 阶段切换)
  getActiveCount(): number;
}
```

**弹形/颜色注册表**：`BulletPool` 需要一个注册表将 `BulletShape` 字符串映射为索引、碰撞半径和渲染参数。此注册表应在初始化时从 `ProjectConfig` 构建，而非硬编码。实现者应提供一个 `BulletRegistry` 辅助类或静态映射表，支持内置弹形 + 用户自定义贴图弹形。

### 4.4 `SpatialHashGrid` 详细设计

将舞台划分为 `cellSize × cellSize` 的网格。每帧将所有活跃子弹插入对应网格，碰撞检测时只查询自机所在格及周围 8 格。

```typescript
class SpatialHashGrid {
  constructor(stageWidth: number, stageHeight: number, cellSize: number);
  clear(): void;                                        // 每帧开始时清空
  insert(index: number, x: number, y: number): void;    // 插入子弹
  query(x: number, y: number, hitRadius: number, grazeRadius: number):
    { hitBullets: number[]; grazeBullets: number[] };    // 碰撞查询
}
```

**擦弹检测是否启用**取决于 `project.player.grazeEnabled`。当禁用时，`query` 方法应跳过 `grazeRadius` 检查以节省性能。

### 4.5 `Player` 详细设计

**所有参数必须从 `PlayerConfig` 读取，不得使用 `readonly` 硬编码。**

```typescript
class Player {
  constructor(config: PlayerConfig, stageWidth: number, stageHeight: number);

  // 从 config 读取的参数 (构造时赋值):
  // normalSpeed, focusSpeed, hitRadius, grazeRadius, grazeEnabled,
  // deathbombFrames, respawnInvulnerableFrames, bombInvulnerableFrames, etc.

  update(dx, dy, isFocus, isShoot, stageW, stageH):
    { diedThisFrame: boolean; firedShots: boolean };
  takeHit(): boolean;
  triggerBomb(): boolean;
  reset(x, y): void;
}
```

**自机武器系统**：`Player` 应根据 `PlayerWeaponConfig.barrels[]` 生成自机子弹，而非硬编码"双路向前"。Focus 模式下使用 `focusOffsetX` / `focusAngle` 实现收束射击。

### 4.6 `DanmakuRenderer` 详细设计

**双相机架构**：

```
┌─────────────────────────────┐
│  PerspectiveCamera (远景)    │  → 渲染 3D 背景层 (通过 BackgroundConfig 驱动)
│  └─ bgScene                 │
├─────────────────────────────┤
│  OrthographicCamera (像素)   │  → 渲染 2D 弹幕、自机、Boss、HUD
│  └─ gameScene               │     InstancedMesh 批量渲染所有子弹
│     ├─ bulletInstancedMesh   │     单一 Draw Call 绘制 6000 颗子弹
│     ├─ playerMesh            │
│     ├─ playerBulletsMesh     │
│     └─ bossMesh              │
└─────────────────────────────┘
```

**关键规则**：

1. **所有 InstancedMesh 的 `setMatrixAt` 和 `setColorAt` 使用预分配的 `dummyMatrix` 和 `tempColor`**，不得在循环中 `new`。
2. **舞台尺寸从构造函数参数接收**，来源于 `project.stageWidth / stageHeight`。
3. **背景渲染由 `BackgroundConfig.layers[]` 驱动**：渲染器遍历层列表，按类型创建对应的 Three.js 对象。不得硬编码任何特定场景。
4. **Boss 和自机的外观**：优先使用 `spriteUrl` 加载贴图；如未设置则使用简单几何体（颜色从配置读取）。

### 4.7 `InputManager` 详细设计

统一管理键盘、手柄和触屏三种输入源，输出归一化的动作状态：

```typescript
interface InputState {
  dx: number;      // -1 ~ +1 水平输入
  dy: number;      // -1 ~ +1 垂直输入
  shoot: boolean;
  bomb: boolean;
  focus: boolean;
  pause: boolean;
}

class InputManager {
  constructor(config: InputConfig);   // 从项目配置读取按键绑定和触控模式
  update(): InputState;               // 每帧调用，返回合并后的输入状态
  setTouchMode(mode: 'relative_drag' | 'virtual_joystick'): void;
  dispose(): void;                    // 清理事件监听
}
```

**三种输入源优先级**：键盘 > 手柄 > 触屏。同时存在多个输入时取 OR 合并。

### 4.8 `GameEngine` 详细设计（状态机）

GameEngine 是主循环驱动器，协调所有模块。**它不应包含任何特定游戏的逻辑**——Boss 行为、阶段切换、得分规则全部由 `ProjectConfig` 数据驱动。

```typescript
enum GameState { IDLE, PLAYING, PHASE_ANNOUNCEMENT, PAUSED, GAME_OVER, VICTORY }

class GameEngine {
  constructor(project: ProjectConfig, canvas: HTMLCanvasElement);

  // 主循环
  tick(): void;

  // 状态管理
  loadPhase(index: number): void;
  nextPhase(): void;
  play(): void;
  pause(): void;

  // 外部通信 (供编辑器/MCP 调用)
  updateProject(project: ProjectConfig): void;   // 热更新项目配置
  fireEmitter(emitter: EmitterConfig): void;     // 预览单个发射器
  getStats(): GameEngineStats;

  dispose(): void;
}

interface GameEngineStats {
  fps: number;
  bulletCount: number;
  score: number;
  lives: number;
  bombs: number;
  graze: number;
  bossHp: number;
  bossMaxHp: number;
  phaseTimerSeconds: number;
  currentPhaseName: string;
  gameState: GameState;
  customGauges: Record<string, number>;   // 自定义计量槽当前值
}
```

**Boss 行为实现**：

GameEngine 在 `tick()` 中根据当前 `PhaseConfig.boss.movement` 更新 Boss 位置：

```typescript
// 伪代码
switch (currentPhase.boss.movement.type) {
  case 'hover':
    bossX = cfg.hoverCenterX + Math.sin(frameCount * cfg.hoverSpeedX) * cfg.hoverAmplitudeX;
    bossY = cfg.hoverCenterY + Math.cos(frameCount * cfg.hoverSpeedY) * cfg.hoverAmplitudeY;
    break;
  case 'stationary':
    // 不动
    break;
  case 'tracking':
    bossX += (player.x - bossX) * cfg.trackingSpeed;
    bossY = cfg.trackingY;
    break;
  case 'waypoints':
    // 按路径点列表线性插值移动
    break;
}
```


---

## 5. 编辑器 UI 规范 (Studio Editor)

**目录：`src/editor/`**

编辑器是一个 React 19 应用，提供可视化界面让用户创建和编辑 STG 游戏。编辑器通过修改 `ProjectConfig` 对象来驱动运行时引擎的实时预览。

### 5.1 整体布局

```
┌─────────────────────────────────────────────────────────────────────┐
│  顶栏 (Header): STG_MAKER Studio | 项目名 | 保存/加载/新建/导出    │
├──────────┬────────────────────────────┬──────────────────────────────┤
│          │                            │                              │
│  左侧栏   │     中央视口 (Viewport)     │     右侧栏                   │
│  200px   │     动态宽高                │     320px                    │
│          │     ┌──────────────┐       │                              │
│ 阶段列表  │     │  Three.js    │       │  标签页切换:                  │
│ Phase    │     │  Canvas      │       │  [阶段] [发射器] [Boss]       │
│ List     │     │  实时预览     │       │  [自机] [背景] [音频]         │
│          │     └──────────────┘       │  [HUD] [输入] [引擎]          │
│ + 新建   │     播放/暂停/重置控制条    │                              │
│          │                            │  当前标签页的属性编辑面板      │
├──────────┴────────────────────────────┴──────────────────────────────┤
│  底栏 (Footer): AI 对话面板 (可折叠) | MCP 状态指示灯                │
└─────────────────────────────────────────────────────────────────────┘
```

### 5.2 组件清单

| 文件 | 组件名 | 职责 |
|---|---|---|
| `App.tsx` | `App` | 顶层布局，管理 `ProjectConfig` 状态，协调各面板 |
| `editor/components/Viewport.tsx` | `Viewport` | Three.js Canvas 容器 + 播放/暂停/重置控制条 |
| `editor/components/PhaseListPanel.tsx` | `PhaseListPanel` | 左侧栏阶段列表 (增删排序切换) |
| `editor/components/PhaseInspector.tsx` | `PhaseInspector` | 阶段基本属性 (名称/Boss名/血量/时间) |
| `editor/components/EmitterInspector.tsx` | `EmitterInspector` | 发射器参数滑杆面板 (弹形/颜色/速度/角度等) |
| `editor/components/BossInspector.tsx` | `BossInspector` | Boss 配置 (外观/移动模式/碰撞) |
| `editor/components/PlayerInspector.tsx` | `PlayerInspector` | 自机属性 (速度/判定/武器/生存机制) |
| `editor/components/BackgroundEditor.tsx` | `BackgroundEditor` | 背景层编辑器 (添加/删除/配置背景层) |
| `editor/components/AudioEditor.tsx` | `AudioEditor` | 音频槽位编辑器 (BGM/SFX 管理) |
| `editor/components/HudInspector.tsx` | `HudInspector` | HUD 配置面板 (显示元素/样式/图标) |
| `editor/components/InputInspector.tsx` | `InputInspector` | 输入配置 (触控模式/开火模式/按键映射) |
| `editor/components/EngineInspector.tsx` | `EngineInspector` | 引擎参数 (弹池大小/网格/速度限制) |
| `editor/components/AnnouncementEditor.tsx` | `AnnouncementEditor` | 阶段切换演出样式编辑器 |
| `editor/components/CustomGaugeEditor.tsx` | `CustomGaugeEditor` | 自定义计量槽编辑器 |
| `editor/components/GameHud.tsx` | `GameHud` | 游戏运行时 HUD 覆盖层 (分数/生命/计量槽) |
| `editor/components/PhaseBanner.tsx` | `PhaseBanner` | 阶段切换横幅动画 (样式从配置读取) |
| `editor/components/AiCopilotPanel.tsx` | `AiCopilotPanel` | 底栏 AI 对话面板 + MCP 桥接状态 |
| `editor/components/VirtualJoystick.tsx` | `VirtualJoystick` | 移动端虚拟摇杆叠加层 |
| `editor/components/ExportModal.tsx` | `ExportModal` | 多平台导出对话框 |

### 5.3 状态管理

编辑器的核心状态就是一个 `ProjectConfig` 对象，用 React 的 `useState` 管理：

```typescript
const [project, setProject] = useState<ProjectConfig>(DEMO_PROJECT);
```

所有编辑操作通过 `setProject(prev => ({ ...prev, 修改的字段 }))` 实现。当 `project` 变化时，通过 `useEffect` 或 ref 将新配置传给 `GameEngine.updateProject()`。

### 5.4 Viewport 组件详细设计

- 使用 `useRef` 持有 canvas DOM 元素和 `GameEngine` 实例
- 控制条按钮：▶️ 播放 / ⏸ 暂停 / 🔄 重置当前阶段 / 👁 显示/隐藏碰撞体指示器
- 舞台尺寸从 `project.stageWidth` 和 `project.stageHeight` 动态设置，**不得硬编码 CSS 尺寸**
- Canvas 外围应有深色背景填充（因为舞台可能不占满整个视口区域）

### 5.5 EmitterInspector 组件详细设计

这是使用频率最高的面板，需要精心设计 UX：

- 每个可调参数对应一个**滑杆 (Slider) + 数字输入框**的组合
- 参数分组显示（弹形/颜色组、空间分布组、速度组、角度组、发射频率组）
- 修改参数后**实时**反映在 Viewport 预览中
- 支持从模板库快速加载预设发射器参数
- 高级区域：BulletAction 事件队列编辑器（支持添加/删除/排序变向事件）

### 5.6 BackgroundEditor 组件详细设计

- 以列表形式管理多个背景层，支持拖拽排序
- 每个层根据 `type` 显示不同的编辑控件：
  - `2d_scroll`: 贴图上传 + 滚动速度滑杆 + 透明度 + 混合模式
  - `3d_geometry`: 几何体类型选择 + 数量/颜色/分布/旋转速度
  - `particle`: 粒子数量/颜色/大小/速度
  - `shader`: GLSL 代码文本编辑区 (可选的高级功能)
- 添加新层 / 删除层 / 复制层

### 5.7 ExportModal 组件详细设计

导出对话框提供三种导出模式，**默认文件名使用 `project.id` 或 `project.title`，不得使用任何特定游戏名称**：

1. **JSON 导出**：将 `ProjectConfig` 序列化为 `.json` 文件保存
2. **独立 HTML 导出**：生成单一 `index.html` 文件，内嵌所有运行时代码 + `ProjectConfig` 数据。全局数据挂载变量为 `window.STG_PROJECT_DATA`
3. **Tauri PC 导出**：描述步骤（使用预编译壳模板）
4. **Capacitor Mobile 导出**：描述步骤（使用预编译壳模板）

---

## 6. 双模 AI 接入规范 (Dual AI Integration)

为支持用户使用不同的 AI 工具来辅助制作游戏，系统**同时支持**以下两种 AI 接入模式。

### 6.1 模式 A：外部 MCP（Model Context Protocol）桥接

**文件：`src/mcp/server.ts`**

外部 AI 客户端（Claude Desktop、Cursor、Antigravity 等）通过标准 MCP 协议调用工具来操作编辑器中的项目。

**通信机制**：
- **Stdio 协议**：对接外部大模型客户端的标准输入/输出
- **WebSocket 总线 (`ws://localhost:3001`)**：将 AI 的工具调用结果**实时广播**到浏览器编辑器

**MCP Server 元数据**：

```typescript
{
  name: 'stg-maker',                   // 服务名 (不得包含任何特定游戏名)
  version: '0.1.0'
}
```

**MCP Resources (只读数据资源)**：

| URI | 名称 | 描述 |
|---|---|---|
| `project://current` | 当前项目配置 | 返回完整 `ProjectConfig` JSON |
| `library://emitter_templates` | 弹幕模板库 | 返回所有预设发射器模板列表 |

**MCP Tools (操作工具)**：

| 工具名 | 参数 | 描述 |
|---|---|---|
| `get_project_state` | 无 | 获取当前项目完整配置 |
| `preview_emitter` | `emitter: EmitterConfig` | 即时预览一个发射器 (不保存到项目) |
| `create_phase` | `name, bossName, duration, health, emitters[]` | 新建一个 Boss 阶段 |
| `add_emitter` | `phaseId, emitter: EmitterConfig` | 向指定阶段添加发射器 |
| `update_emitter` | `phaseId, emitterId, changes: Partial<EmitterConfig>` | 修改发射器参数 |
| `remove_emitter` | `phaseId, emitterId` | 删除发射器 |
| `update_player` | `changes: Partial<PlayerConfig>` | 修改自机配置 |
| `update_phase` | `phaseId, changes: Partial<PhaseConfig>` | 修改阶段配置 |
| `generate_pattern` | `archetype: string` | 基于数学模型生成弹幕 (见 6.3) |
| `export_project` | `format: 'json' \| 'html'` | 导出项目 |

**外部客户端配置文件示例 (`claude_desktop_config.json`)**：

```json
{
  "mcpServers": {
    "stg-maker": {
      "command": "npx",
      "args": ["-y", "tsx", "src/mcp/server.ts"],
      "cwd": "d:\\game"
    }
  }
}
```

### 6.2 模式 B：编辑器内置 AI 对话面板

**组件：`src/editor/components/AiCopilotPanel.tsx`**

用户在编辑器底栏直接输入自然语言指令。面板将文本解析为结构化操作并调用 `GameEngine` API。

**工作流程**：

```
用户输入: "生成一个 16 路螺旋弹幕，速度 3，角速度 2.5"
    ↓
AiCopilotPanel 解析为:
    EmitterConfig { pattern: 'spiral', ways: 16, speed: 3.0, angleVelocity: 2.5, ... }
    ↓
调用 engine.fireEmitter(config) 预览
    ↓
用户确认后，添加到当前阶段
```

**内置解析器应基于数学参数关键词提取**（路数、速度、角速度、弹形、颜色等），而**不是硬编码特定角色名称的 if-else 分支**。

**快捷按钮**应来自发射器模板库（`EMITTER_TEMPLATES`），使用通用的数学描述名称：
- `16 环扩散 (Ring 16-way)`
- `双向螺旋 (Double Spiral)`
- `自机狙扇形 (Aimed Fan)`
- `黄金螺旋花开 (Fibonacci Bloom)`

### 6.3 `generate_pattern` 工具的数学原型

此 MCP 工具根据数学原型名称生成 `EmitterConfig`。原型名使用**几何学/数学术语**，不使用角色名：

| archetype | 数学描述 | 生成结果 |
|---|---|---|
| `spiral_rose` | 玫瑰线 $r = \cos(k\theta)$ | 多瓣旋转螺旋 |
| `fibonacci_bloom` | 黄金角 137.5° 逐发偏转 | 斐波那契花开 |
| `aimed_fan_spread` | 朝自机方向展开扇面 | N 路自机狙 |
| `pulsing_ring` | 环扩散 + 减速-加速 action | 脉冲环阵 |
| `cross_laser_grid` | 十字方向激光段连续排列 | 交叉网格 |
| `random_scatter` | 随机角度+随机速度 | 散弹 |

---

## 7. 双模移动端触控规范 (Dual Touch Control)

在手机端运行的 STG 游戏需要精确的触控操作。**两种触控模式必须同时实现**，由 `InputConfig.touchMode` 控制启用哪种（或 `'hybrid'` 模式允许用户切换）。

### 7.1 模式 1：指尖相对滑动 (Relative Touch Drag)

**原理**：玩家手指在屏幕**任意非按键区域**按下并滑动，自机按手指移动量的相对偏移移动。

**算法**：

$$\Delta X = Touch_X(t) - Touch_X(t-1)$$
$$\Delta Y = Touch_Y(t) - Touch_Y(t-1)$$
$$Player_X = Player_X + \Delta X \times Sensitivity$$
$$Player_Y = Player_Y + \Delta Y \times Sensitivity$$

其中 $Sensitivity$ 来自 `InputConfig.touchSensitivity`。

**优势**：手指不遮挡自机和判定点，盲操即可获得像素级微移，最适合高密度弹幕微避。

### 7.2 模式 2：虚拟摇杆 (Virtual Joystick)

**原理**：屏幕左下角（或手指初始触摸点）生成双层圆形摇杆。

**算法**：

1. 计算手指相对摇杆中心的向量 $(dx, dy)$ 与距离 $R$
2. 限制最大活动半径 $R_{max}$ = `InputConfig.joystickRadius`
3. 归一化输入向量：$V_{dir} = \frac{(dx, dy)}{\min(R, R_{max})}$
4. 传递连续模拟量速度给自机，支持 360° 任意角度平滑移动

**VirtualJoystick 组件**：渲染双层圆环（底座 + 操纵杆心），通过 CSS absolute 定位叠加在 Canvas 上。

### 7.3 移动端辅助按键

- **右下角**：
  - **Bomb/Special 按钮**（带冷却与余量提示）
  - **Focus 按钮**（按住进入低速模式，显示碰撞体指示器）
- **自动开火**：当 `InputConfig.fireMode` 为 `'auto'` 时，移动端默认持续开火
- **按钮文案使用通用术语**：`FOCUS`、`SPECIAL`（不得写"低速妖"等特定游戏用词）

---

## 8. 音频系统规范 (Audio System)

**文件：`src/runtime/AudioManager.ts`**

音频系统采用**槽位制 (Slot-Based)**架构。每个音效事件对应一个可配置的槽位，用户可以选择不同的音频来源。

### 8.1 音效槽位 `SfxSlotConfig`

```typescript
export interface SfxSlotConfig {
  event: SfxEvent;                     // 触发事件类型
  source: 'none' | 'custom_file' | 'procedural_synth';

  // source='custom_file' 时
  fileUrl?: string;                    // 音频文件 URL (wav/mp3/ogg)
  volume?: number;                     // 音量 (0.0~1.0)

  // source='procedural_synth' 时
  synth?: SynthSoundConfig;            // 参数化合成配置
}

export type SfxEvent =
  | 'player_shoot'       // 自机射击
  | 'player_death'       // 自机被击落
  | 'player_bomb'        // 使用 Bomb
  | 'graze'              // 擦弹
  | 'enemy_hit'          // 击中 Boss
  | 'enemy_destroy'      // Boss 阶段被击破
  | 'phase_start'        // 阶段开始 (原"符卡发动")
  | 'phase_clear'        // 阶段通过
  | 'item_collect'       // 收集道具
  | 'menu_select';       // 菜单操作

export interface SynthSoundConfig {
  oscillatorType: 'sine' | 'square' | 'sawtooth' | 'triangle';
  frequencyStart: number;              // 起始频率 (Hz)
  frequencyEnd: number;                // 结束频率 (Hz)
  duration: number;                    // 持续时间 (秒)
  gainStart: number;                   // 起始音量 (0.0~1.0)
  gainEnd: number;                     // 结束音量
  // 可选：多层叠加
  layers?: SynthSoundConfig[];         // 额外叠加的振荡层
}
```

### 8.2 背景音乐 `BgmConfig`

```typescript
export interface BgmConfig {
  fileUrl: string;                     // BGM 音频文件 URL
  volume: number;                      // 音量 (0.0~1.0)
  loop: boolean;                       // 是否循环
  loopStartSeconds?: number;           // 循环起始点 (秒, 用于跳过前奏)
}
```

### 8.3 `AudioManager` 类设计

```typescript
class AudioManager {
  constructor(config: AudioConfig);

  playEvent(event: SfxEvent): void;    // 触发音效事件
  playBgm(): void;                     // 开始播放 BGM
  stopBgm(): void;
  setMasterVolume(v: number): void;
  setMuted(muted: boolean): void;
  updateConfig(config: AudioConfig): void;  // 热更新音频配置

  dispose(): void;
}
```

**关键设计**：
- 当槽位 `source='none'` 时，该事件静默不播放
- 当槽位 `source='custom_file'` 时，使用 `Audio` 或 `AudioBufferSourceNode` 播放用户上传的文件
- 当槽位 `source='procedural_synth'` 时，使用 Web Audio API 的 `OscillatorNode` + `GainNode` 按参数合成
- **不得硬编码任何特定音效的波形参数**。如需提供默认音效，应作为 `SynthSoundConfig` 预设模板存放在 `presets.ts` 中

---

## 9. 多端导出管线 (Multi-Platform Export)

制作工具导出的不是"半成品代码"，而是通过预编译壳模板即可生成的客户端程序。

### 9.1 纯 Web 独立包 (Standalone HTML)

- 导出为一个内嵌所有代码和样式的单一 `index.html` 文件
- 游戏数据通过 `<script>window.STG_PROJECT_DATA = { ... }</script>` 内嵌
- 运行时代码通过 Vite 的 `build --mode standalone` 打包为单文件 IIFE
- 可直接拖入浏览器运行，无需任何服务器

### 9.2 PC 桌面端 (Tauri v2)

- **模板目录**：`templates/tauri-shell/`
- **原理**：Tauri v2 调用系统自带的 Edge WebView2 (Windows) / WebKit (macOS)，不携带 Chromium
- **产物**：极小体积（约 15MB）的独立 `.exe` 或 `.app`
- **流程**：
  1. 将构建产物复制到 Tauri 壳模板的 `dist/` 目录
  2. 修改 `tauri.conf.json` 中的游戏标题和窗口尺寸
  3. 执行 `cargo tauri build` 生成安装包
- **预编译壳**：为最终用户提供预编译好的 Tauri 壳，使其无需安装 Rust 工具链

### 9.3 移动端 (Capacitor)

- **模板目录**：`templates/capacitor-shell/`
- **配置要点**：
  - 屏幕方向：竖屏锁定 `portrait`
  - 状态栏：沉浸式全屏
  - 保持屏幕常亮 (Keep Screen On)
  - 禁用弹性滚动 (overscroll)
- **流程**：
  1. 将构建产物复制到 Capacitor 壳模板的 `www/` 目录
  2. 修改 `capacitor.config.ts` 中的应用名和包名
  3. 执行 `npx cap sync` + Android Studio / Xcode 构建
- **预编译壳**：为最终用户提供预配置好的 Android/iOS 项目壳

---

## 10. 代码工程目录与开发指令

### 10.1 目录结构

```
d:/game/
├── DEVELOPMENT.md                    # [本文档] 跨 AI 唯一权威规范
├── package.json                      # npm 依赖与脚本 (name: stg-maker)
├── vite.config.ts                    # Vite 8 + React + Tailwind 配置
├── tsconfig.json                     # TypeScript 严格模式配置
├── index.html                        # 入口 HTML (title: STG_MAKER Studio)
│
├── src/
│   ├── main.tsx                      # React 挂载入口
│   ├── App.tsx                       # 编辑器主界面顶层组件
│   ├── index.css                     # 全局样式 (Tailwind + 暗色主题)
│   ├── vite-env.d.ts                 # Vite 类型声明
│   │
│   ├── schema/                       # ─── 数据协议层 ───
│   │   ├── types.ts                  # 所有 TypeScript 接口定义 (第 3 章)
│   │   └── presets.ts                # 空白项目 + 演示项目 + 发射器模板库
│   │
│   ├── runtime/                      # ─── 渲染运行时 (脱离 React 可独立运行) ───
│   │   ├── BulletPool.ts             # SoA Float32Array 弹幕对象池
│   │   ├── SpatialHashGrid.ts        # 2D 空间哈希网格碰撞检测
│   │   ├── Player.ts                 # 自机系统 (参数全部从 PlayerConfig 读取)
│   │   ├── DanmakuRenderer.ts        # Three.js 双层渲染 (背景从 BackgroundConfig 驱动)
│   │   ├── InputManager.ts           # 键盘/手柄/双模触屏统一输入
│   │   ├── AudioManager.ts           # 槽位制音频系统
│   │   └── GameEngine.ts             # 主循环状态机
│   │
│   ├── mcp/                          # ─── MCP 协议模块 ───
│   │   ├── types.ts                  # MCP 消息类型
│   │   └── server.ts                 # MCP 服务端 (Stdio + WS:3001)
│   │
│   └── editor/                       # ─── React 编辑器组件 ───
│       └── components/
│           ├── Viewport.tsx           # 游戏视口 + 播放控制
│           ├── PhaseListPanel.tsx      # 阶段列表 (左侧栏)
│           ├── PhaseInspector.tsx      # 阶段属性面板
│           ├── EmitterInspector.tsx    # 发射器参数滑杆面板
│           ├── BossInspector.tsx       # Boss 配置面板
│           ├── PlayerInspector.tsx     # 自机配置面板
│           ├── BackgroundEditor.tsx    # 背景层编辑器
│           ├── AudioEditor.tsx        # 音频槽位编辑器
│           ├── HudInspector.tsx       # HUD 配置面板
│           ├── InputInspector.tsx      # 输入配置面板
│           ├── EngineInspector.tsx     # 引擎参数面板
│           ├── AnnouncementEditor.tsx  # 阶段切换演出编辑器
│           ├── CustomGaugeEditor.tsx   # 自定义计量槽编辑器
│           ├── GameHud.tsx            # 游戏运行时 HUD (样式从 HudConfig 驱动)
│           ├── PhaseBanner.tsx        # 阶段切换横幅 (样式从配置驱动)
│           ├── AiCopilotPanel.tsx     # AI 对话面板 + MCP 桥接
│           ├── VirtualJoystick.tsx    # 虚拟摇杆叠加层
│           └── ExportModal.tsx        # 多平台导出对话框
│
├── templates/                        # ─── 导出壳模板 (后续开发) ───
│   ├── tauri-shell/                  # Tauri PC 导出壳
│   └── capacitor-shell/              # Capacitor 移动端导出壳
│
└── node_modules/                     # npm 依赖 (已安装)
```

### 10.2 开发指令

| 指令 | 功能 |
|---|---|
| `npm run dev` | 启动 Web Studio 编辑器 (`http://localhost:3000`) |
| `npm run mcp` | 启动外部 MCP 服务端 (Stdio + `ws://localhost:3001`) |
| `npm run build` | TypeScript 编译 + Vite 生产构建 |
| `npm run preview` | 预览生产构建产物 |

---

## 11. 实施路线图 (Roadmap)

### Phase 1：核心引擎 ✅
> **目标**：最小可用的弹幕引擎 + 空白编辑器框架

- [x] `src/schema/types.ts` — 完整的类型定义 (按第 3 章)
- [x] `src/schema/presets.ts` — 空白项目 + 演示项目 + 模板库
- [x] `src/runtime/BulletPool.ts` — SoA 弹幕池 (容量可配置)
- [x] `src/runtime/SpatialHashGrid.ts` — 碰撞检测 (擦弹可选)
- [x] `src/runtime/Player.ts` — 自机系统 (全参数化)
- [x] `src/runtime/InputManager.ts` — 键盘输入 (按键可配置)
- [x] `src/runtime/DanmakuRenderer.ts` — 双层渲染 (背景数据驱动)
- [x] `src/runtime/AudioManager.ts` — 槽位制音频
- [x] `src/runtime/GameEngine.ts` — 主循环状态机

### Phase 2：编辑器 UI ✅
> **目标**：完整的可视化编辑器

- [x] `src/App.tsx` + 主布局 (左/中/右三栏 + 底栏)
- [x] `Viewport.tsx` — 动态尺寸 Canvas + 控制条
- [x] `PhaseListPanel.tsx` — 阶段增删排序
- [x] `PhaseInspector.tsx` + `EmitterInspector.tsx` — 核心编辑面板
- [x] `BossInspector.tsx` — Boss 移动模式编辑
- [x] `PlayerInspector.tsx` — 自机武器/参数编辑
- [x] `BackgroundEditor.tsx` — 多层背景编辑
- [x] `AudioEditor.tsx` — 音效/BGM 管理
- [x] `GameHud.tsx` + `PhaseBanner.tsx` — 运行时覆盖层
- [x] `HudInspector.tsx` + `InputInspector.tsx` + `EngineInspector.tsx`
- [x] `CustomGaugeEditor.tsx` + `AnnouncementEditor.tsx`
- [x] `ExportModal.tsx` — JSON + HTML 导出

### Phase 3：AI 接入 ✅
> **目标**：双模 AI 可操作编辑器

- [x] `src/mcp/server.ts` — 通用 MCP 服务端 (Stdio + WS)
- [x] `src/mcp/types.ts` — MCP 消息类型
- [x] `AiCopilotPanel.tsx` — 内置 AI 对话面板 (通用解析器)

### Phase 4：移动端触控 ✅
> **目标**：手机端可玩

- [x] `InputManager.ts` 扩展 — 双模触屏 (相对滑动 + 虚拟摇杆)
- [x] `VirtualJoystick.tsx` — 触屏覆盖层 (通用文案)
- [x] 触控模式切换 UI

### Phase 5：多端导出

> **目标**：一键导出到 PC 和移动端

- [ ] `templates/tauri-shell/` — Tauri PC 壳模板
- [ ] `templates/capacitor-shell/` — Capacitor 移动端壳模板
- [ ] 独立 HTML 单文件导出
- [ ] ExportModal 完善

---

> **文档结束。本文档为 STG_MAKER 项目的唯一权威规范。所有参与开发的 AI 和开发者必须在开始编码前完整阅读本文档。**
