/**
 * STG_MAKER - 核心数据协议规范 (Core Data Schema)
 * 所有游戏数据均采用纯 JSON 序列化，严禁挂载生命周期方法或复杂原型链。
 */

// ─── 弹形与色彩 ───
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
  | 'custom';         // 自定义贴图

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
  | 'aim_player'      // 自机狙 (直线射向自机)
  | 'aim_spread'      // 自机狙扇面
  | 'rose'            // 玫瑰线数学曲线
  | 'fibonacci'       // 黄金角斐波那契螺旋
  | 'flower_burst';   // 炸裂式花朵

// ─── 子弹二次动作 (状态机关键帧) ───
export interface BulletAction {
  triggerFrame: number;                // 触发时机 (子弹生成后第 N 帧)
  type:
    | 'change_speed'                   // 改变速度
    | 'change_angle'                   // 改变角度 (增量)
    | 'aim_player'                     // 转向瞄准自机
    | 'turn'                           // 绝对转向
    | 'accelerate'                     // 改变加速度
    | 'color_transform';               // 变色
  value: number;                       // 目标值 (速度 / 角度增量 / 加速度)
  value2?: number;                     // 辅助参数 (过渡帧数等)
  newColor?: BulletColor;
  newColorHex?: string;
}

// ─── 发射器配置 ───
export interface EmitterConfig {
  id: string;
  name: string;                        // 发射器自定义名称
  pattern: EmitterPattern;
  bulletShape: BulletShape;
  color: BulletColor;
  customColorHex?: string;             // 当 color === 'custom' 时
  bulletSpriteUrl?: string;            // 当 bulletShape === 'custom' 时
  bulletSpriteWidth?: number;
  bulletSpriteHeight?: number;

  // 空间与分布
  ways: number;                        // 每次发射条数
  rings: number;                       // 连续环数
  ringInterval: number;                // 重环间隔帧数
  spreadAngle: number;                 // 展开角度 (度数, 360 为全方位)

  // 速度与运动
  speed: number;                       // 初速度 (像素/帧)
  speedAcc: number;                    // 加速度 (像素/帧²)
  speedMin?: number;                   // 最小速度限制
  speedMax?: number;                   // 最大速度限制

  // 角度与旋转
  angle: number;                       // 基础射角 (度, 0=右, 90=下, 270=上)
  angleVelocity: number;               // 角速度 (度/帧, 正为顺时针)
  angleAccel?: number;                 // 角加速度

  // 发射频率
  interval: number;                    // 发射间隔 (帧数)
  delay: number;                       // 阶段开始后延迟启动帧数
  duration: number;                    // 持续发射帧数 (-1 为无限持续)

  // 相对 Boss 偏移
  offsetX: number;
  offsetY: number;

  // 二次动作事件队列
  actions: BulletAction[];
}

// ─── Boss 行为与移动 ───
export interface BossMovementConfig {
  type: 'hover' | 'waypoints' | 'tracking' | 'stationary';

  // type === 'hover' 参数
  hoverCenterX?: number;               // 飘浮中心 X (像素)
  hoverCenterY?: number;               // 飘浮中心 Y (像素)
  hoverAmplitudeX?: number;            // X 方向振幅
  hoverAmplitudeY?: number;            // Y 方向振幅
  hoverSpeedX?: number;                // X 方向角速度
  hoverSpeedY?: number;                // Y 方向角速度

  // type === 'waypoints' 参数
  waypoints?: { x: number; y: number; duration: number }[];

  // type === 'tracking' 参数
  trackingSpeed?: number;              // 追踪速度系数 (0~1)
  trackingY?: number;                  // 追踪时固定的 Y 坐标
}

export interface BossConfig {
  spriteUrl?: string;                  // 自定义立绘贴图 (DataURL 或网络路径)
  spriteWidth?: number;                // 贴图显示宽度 (像素, 默认 64)
  spriteHeight?: number;               // 贴图显示高度 (像素, 默认 64)
  hitRadius: number;                   // 受击判定半径 (像素, 建议 28)
  showHitbox?: boolean;                // 是否显示 Hitbox 辅助线圈
  hitboxColor?: string;                // Hitbox 颜色 (hex)
  defaultColor: string;                // 默认占位几何体颜色 (hex)
  movement: BossMovementConfig;
}

// ─── 阶段切换演出 ───
export interface PhaseAnnouncementConfig {
  enabled: boolean;
  style: 'banner_slide' | 'fade_center' | 'none';
  durationFrames: number;              // 持续帧数 (建议 120~180)
  backgroundColor: string;             // 横幅背景色 (hex)
  textColor: string;                   // 标题文字颜色 (hex)
  showBossName: boolean;
  showClearBonus: boolean;
  iconText?: string;                   // 装饰图标或徽章文字 (如 '★', '⚠', 可留空)
  iconColor?: string;
}

// ─── 背景层配置 ───
export interface BackgroundLayerConfig {
  id: string;
  type: '2d_scroll' | 'image' | 'video' | '3d_geometry' | 'particle' | 'shader';

  // 2d_scroll / image (静态或滚动贴图层)
  textureUrl?: string;
  scrollSpeedX?: number;
  scrollSpeedY?: number;
  repeatX?: boolean;
  repeatY?: boolean;
  scale?: number;
  opacity?: number;
  blending?: 'normal' | 'additive';

  // video (视频背景层)
  videoUrl?: string;
  playbackRate?: number;

  // 3d_geometry
  geometryType?: 'cylinders' | 'spheres' | 'cubes' | 'ring' | 'grid';
  geometryCount?: number;
  geometryColor?: string;
  geometryColorAlt?: string;
  geometrySpread?: number;
  geometryScale?: { x: number; y: number; z: number };
  geometryRotationSpeed?: number;
  positionZ?: number;

  // particle
  particleCount?: number;
  particleColor?: string;
  particleSize?: number;
  particleSpeedY?: number;
  particleSpread?: number;

  // shader
  shaderCode?: string;
}

export interface BackgroundConfig {
  layers: BackgroundLayerConfig[];
  ambientColor?: string;
}

// ─── 阶段配置 (Phase) ───
export interface PhaseConfig {
  id: string;
  name: string;                        // 阶段名称
  subtitle?: string;                   // 副标题 (可选)
  bossName: string;                    // Boss 名字
  duration: number;                    // 倒计时秒数
  health: number;                      // 阶段血量
  clearBonus: number;                  // 阶段击破奖分

  boss: BossConfig;
  emitters: EmitterConfig[];
  background: BackgroundConfig;
  announcement: PhaseAnnouncementConfig;
}

// ─── 玩家(自机)武器 ───
export interface PlayerBarrelConfig {
  offsetX: number;
  offsetY: number;
  angle: number;                       // 射击角度 (度, 270 为正上方)
  focusOffsetX?: number;               // Focus 低速模式下收束 X 偏移
  focusAngle?: number;                 // Focus 低速模式下收束角度
}

export interface PlayerWeaponConfig {
  id: string;
  name: string;
  fireRate: number;                    // 发射间隔帧数
  bulletSpeed: number;                 // 子弹速度
  bulletDamage: number;                // 每发伤害
  bulletSpriteUrl?: string;
  maxBullets: number;
  barrels: PlayerBarrelConfig[];
}

export interface PlayerConfig {
  // 移动参数
  normalSpeed: number;
  focusSpeed: number;

  // 碰撞判定
  hitRadius: number;
  grazeEnabled: boolean;
  grazeRadius: number;
  grazeScore: number;

  // 生存机制
  initialLives: number;
  initialBombs: number;
  deathbombEnabled: boolean;
  deathbombFrames: number;             // 决死缓冲窗口帧数 (0为关闭)
  respawnInvulnerableFrames: number;   // 复活无敌帧数
  bombInvulnerableFrames: number;      // Bomb 期间无敌帧数
  bombDamage: number;                  // Bomb 造成的全屏伤害
  bombClearsBullets: boolean;          // Bomb 是否清除所有敌弹

  // 自机武器与位置
  weapons: PlayerWeaponConfig[];
  spawnX: number;
  spawnY: number;
  borderPadding: number;

  // 视觉与指示器
  spriteUrl?: string;                  // 自机自定义立绘贴图 (DataURL 或网络路径)
  spriteWidth?: number;                // 贴图渲染宽度 (默认 32)
  spriteHeight?: number;               // 贴图渲染高度 (默认 48)
  showHitbox?: boolean;                // 是否常态显示自机判定辅助圈
  hitboxIndicatorColor: string;
}

// ─── HUD 面板配置 ───
export interface HudConfig {
  showScore: boolean;
  showHiScore: boolean;
  showLives: boolean;
  showBombs: boolean;
  showGraze: boolean;
  showBossHealth: boolean;
  showPhaseTimer: boolean;
  showPhaseName: boolean;
  showFps: boolean;
  showBulletCount: boolean;

  panelPosition: 'right' | 'left' | 'overlay';
  fontFamily?: 'mono' | 'pixel' | 'sans' | 'serif';
  themeStyle?: 'modern_glass' | 'retro_arcade' | 'minimal' | 'solid_dark';
  backgroundColor: string;
  backgroundOpacity?: number;          // 面板底色透明度 (0.0~1.0)
  borderColor?: string;                // 边框色
  textColor: string;
  accentColor: string;
  barColorStart?: string;              // 血槽渐变起始色 (hex)
  barColorEnd?: string;                // 血槽渐变结束色 (hex)

  lifeIcon: string;                    // 如 '★', '♥', '▲'
  bombIcon: string;                    // 如 '☆', '◆', '💣'
  showCustomGauges: boolean;
}

// ─── 自定义计量槽 ───
export interface GaugeRule {
  trigger: 'on_graze' | 'on_kill' | 'on_hit' | 'on_focus' | 'on_unfocus' | 'per_frame';
  delta: number;
}

export interface CustomGaugeConfig {
  id: string;
  name: string;
  minValue: number;
  maxValue: number;
  initialValue: number;
  color: string;
  showInHud: boolean;
  rules: GaugeRule[];
}

// ─── 输入配置 ───
export interface KeyBindingsConfig {
  moveUp: string[];
  moveDown: string[];
  moveLeft: string[];
  moveRight: string[];
  shoot: string[];
  bomb: string[];
  focus: string[];
  pause: string[];
}

export interface InputConfig {
  touchMode: 'relative_drag' | 'virtual_joystick' | 'hybrid';
  fireMode: 'auto' | 'manual' | 'selectable';
  showVirtualControls?: boolean;       // 是否在视口画面上直接显示虚拟触控按钮 (默认 false)
  keyBindings: KeyBindingsConfig;
  touchSensitivity: number;
  joystickRadius: number;
}

// ─── 音频系统配置 ───
export type SfxEvent =
  | 'player_shoot'
  | 'player_death'
  | 'player_bomb'
  | 'graze'
  | 'enemy_hit'
  | 'enemy_destroy'
  | 'phase_start'
  | 'phase_clear'
  | 'item_collect'
  | 'menu_select';

export interface SynthSoundConfig {
  oscillatorType: 'sine' | 'square' | 'sawtooth' | 'triangle';
  frequencyStart: number;
  frequencyEnd: number;
  duration: number;                    // 持续时间 (秒)
  gainStart: number;                   // 初始音量 (0~1)
  gainEnd: number;
  layers?: SynthSoundConfig[];
}

export interface SfxSlotConfig {
  event: SfxEvent;
  source: 'none' | 'custom_file' | 'procedural_synth';
  fileUrl?: string;
  volume?: number;
  synth?: SynthSoundConfig;
}

export interface BgmConfig {
  fileUrl: string;
  volume: number;
  loop: boolean;
  loopStartSeconds?: number;
}

export interface AudioConfig {
  masterVolume: number;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  bgm?: BgmConfig;
  sfxSlots: SfxSlotConfig[];
}

// ─── 弹幕引擎基础设置 ───
export interface EngineConfig {
  bulletPoolSize: number;              // 弹池容量 (默认 6000)
  spatialGridCellSize: number;         // 网格大小 (默认 32)
  bulletDespawnMargin: number;         // 越界回收外沿边距 (默认 40)
  bulletSpeedMin: number;
  bulletSpeedMax: number;
}

// ─── 顶层项目配置 (ProjectConfig) ───
export interface ProjectConfig {
  id: string;
  title: string;
  author: string;
  version: string;
  description: string;

  stageWidth: number;
  stageHeight: number;

  player: PlayerConfig;
  input: InputConfig;
  audio: AudioConfig;
  phases: PhaseConfig[];
  currentPhaseIndex: number;
  hud: HudConfig;
  engine: EngineConfig;
  customGauges: CustomGaugeConfig[];
}
