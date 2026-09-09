import { PlayerConfig, PlayerWeaponConfig } from '../schema/types';

export interface PlayerBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  active: boolean;
}

/**
 * 玩家自机系统 (全参数化数据驱动)
 */
export class Player {
  // 坐标
  x: number;
  y: number;

  // 运行时参数 (从 PlayerConfig 读取)
  normalSpeed: number;
  focusSpeed: number;
  hitRadius: number;
  grazeEnabled: boolean;
  grazeRadius: number;
  grazeScore: number;

  lives: number;
  bombs: number;
  score: number = 0;
  graze: number = 0;

  deathbombEnabled: boolean;
  deathbombFrames: number;
  respawnInvulnerableFrames: number;
  bombInvulnerableFrames: number;
  bombDamage: number;
  bombClearsBullets: boolean;

  borderPadding: number;
  hitboxIndicatorColor: string;

  // 状态标志
  isFocus: boolean = false;
  isShooting: boolean = false;
  deathBombTimer: number = 0;
  invulnerableTimer: number = 0;

  // 武器与射击
  private weapons: PlayerWeaponConfig[];
  private activeWeaponIndex: number = 0;
  private shootCooldown: number = 0;

  // 自机子弹内存池 (避免每帧分配)
  readonly bullets: PlayerBullet[] = [];
  private readonly maxPlayerBullets: number = 100;

  constructor(config: PlayerConfig, stageWidth: number, stageHeight: number) {
    this.x = config.spawnX ?? stageWidth / 2;
    this.y = config.spawnY ?? stageHeight - 80;

    this.normalSpeed = config.normalSpeed;
    this.focusSpeed = config.focusSpeed;
    this.hitRadius = config.hitRadius;
    this.grazeEnabled = config.grazeEnabled;
    this.grazeRadius = config.grazeRadius;
    this.grazeScore = config.grazeScore;

    this.lives = config.initialLives;
    this.bombs = config.initialBombs;
    this.deathbombEnabled = config.deathbombEnabled;
    this.deathbombFrames = config.deathbombFrames;
    this.respawnInvulnerableFrames = config.respawnInvulnerableFrames;
    this.bombInvulnerableFrames = config.bombInvulnerableFrames;
    this.bombDamage = config.bombDamage;
    this.bombClearsBullets = config.bombClearsBullets;

    this.borderPadding = config.borderPadding ?? 12;
    this.hitboxIndicatorColor = config.hitboxIndicatorColor ?? '#ff0000';
    this.spriteUrl = config.spriteUrl;
    this.spriteWidth = config.spriteWidth ?? 32;
    this.spriteHeight = config.spriteHeight ?? 48;
    this.showHitbox = config.showHitbox ?? false;
    this.weapons = config.weapons && config.weapons.length > 0 ? config.weapons : [];

    for (let i = 0; i < this.maxPlayerBullets; i++) {
      this.bullets.push({ x: 0, y: 0, vx: 0, vy: 0, damage: 10, active: false });
    }
  }

  // 贴图与显示设置
  spriteUrl?: string;
  spriteWidth: number = 32;
  spriteHeight: number = 48;
  showHitbox: boolean = false;

  /**
   * 热更新玩家配置
   */
  updateConfig(config: PlayerConfig): void {
    this.normalSpeed = config.normalSpeed;
    this.focusSpeed = config.focusSpeed;
    this.hitRadius = config.hitRadius;
    this.grazeEnabled = config.grazeEnabled;
    this.grazeRadius = config.grazeRadius;
    this.grazeScore = config.grazeScore;
    this.deathbombEnabled = config.deathbombEnabled;
    this.deathbombFrames = config.deathbombFrames;
    this.respawnInvulnerableFrames = config.respawnInvulnerableFrames;
    this.bombInvulnerableFrames = config.bombInvulnerableFrames;
    this.bombDamage = config.bombDamage;
    this.bombClearsBullets = config.bombClearsBullets;
    this.borderPadding = config.borderPadding ?? 12;
    this.hitboxIndicatorColor = config.hitboxIndicatorColor ?? '#ff0000';
    this.spriteUrl = config.spriteUrl;
    this.spriteWidth = config.spriteWidth ?? 32;
    this.spriteHeight = config.spriteHeight ?? 48;
    this.showHitbox = config.showHitbox ?? false;
    if (config.weapons && config.weapons.length > 0) {
      this.weapons = config.weapons;
    }
  }

  reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.deathBombTimer = 0;
    this.invulnerableTimer = this.respawnInvulnerableFrames;
    for (let i = 0; i < this.bullets.length; i++) {
      this.bullets[i].active = false;
    }
  }

  /**
   * 触发受击 (进入决死或直接扣命)
   */
  takeHit(): boolean {
    if (this.invulnerableTimer > 0 || this.deathBombTimer > 0) return false;

    if (this.deathbombEnabled && this.deathbombFrames > 0 && this.bombs > 0) {
      this.deathBombTimer = this.deathbombFrames;
      return true;
    }

    return true; // 确认中弹
  }

  /**
   * 释放 Bomb (保命/清屏)
   */
  triggerBomb(): boolean {
    if (this.bombs <= 0) return false;
    this.bombs--;
    this.deathBombTimer = 0;
    this.invulnerableTimer = this.bombInvulnerableFrames;
    return true;
  }

  /**
   * 每帧更新物理与武器射击
   */
  update(
    dx: number,
    dy: number,
    isFocus: boolean,
    isShoot: boolean,
    stageW: number,
    stageH: number
  ): { diedThisFrame: boolean; firedShots: boolean } {
    this.isFocus = isFocus;
    this.isShooting = isShoot;
    let diedThisFrame = false;
    let firedShots = false;

    // 决死倒计时
    if (this.deathBombTimer > 0) {
      this.deathBombTimer--;
      if (this.deathBombTimer === 0) {
        // 决死窗口已过，正式扣命
        this.lives--;
        diedThisFrame = true;
        this.reset(stageW / 2, stageH - 80);
      }
    }

    // 无敌时间衰减
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer--;
    }

    // 移动计算
    const currentSpeed = isFocus ? this.focusSpeed : this.normalSpeed;
    if (dx !== 0 && dy !== 0) {
      const diag = 0.70710678;
      this.x += dx * currentSpeed * diag;
      this.y += dy * currentSpeed * diag;
    } else {
      this.x += dx * currentSpeed;
      this.y += dy * currentSpeed;
    }

    // 舞台边界限制
    const pad = this.borderPadding;
    if (this.x < pad) this.x = pad;
    if (this.x > stageW - pad) this.x = stageW - pad;
    if (this.y < pad) this.y = pad;
    if (this.y > stageH - pad) this.y = stageH - pad;

    // 武器发射冷却与子弹生成
    if (this.shootCooldown > 0) {
      this.shootCooldown--;
    }

    const currentWeapon = this.weapons[this.activeWeaponIndex];
    if (isShoot && currentWeapon && this.shootCooldown === 0) {
      this.spawnWeaponBullets(currentWeapon);
      this.shootCooldown = Math.max(1, currentWeapon.fireRate);
      firedShots = true;
    }

    // 更新已有自机子弹物理
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      if (!b.active) continue;

      b.x += b.vx;
      b.y += b.vy;

      if (b.y < -30 || b.y > stageH + 30 || b.x < -30 || b.x > stageW + 30) {
        b.active = false;
      }
    }

    return { diedThisFrame, firedShots };
  }

  private spawnWeaponBullets(weapon: PlayerWeaponConfig): void {
    const barrels = weapon.barrels;
    if (!barrels || barrels.length === 0) return;

    for (let i = 0; i < barrels.length; i++) {
      const barrel = barrels[i];
      const offsetX = this.isFocus && barrel.focusOffsetX !== undefined ? barrel.focusOffsetX : barrel.offsetX;
      const angleDeg = this.isFocus && barrel.focusAngle !== undefined ? barrel.focusAngle : barrel.angle;

      const rad = (angleDeg * Math.PI) / 180;
      const b = this.bullets.find(bullet => !bullet.active);
      if (b) {
        b.active = true;
        b.x = this.x + offsetX;
        b.y = this.y + barrel.offsetY;
        b.vx = Math.cos(rad) * weapon.bulletSpeed;
        b.vy = Math.sin(rad) * weapon.bulletSpeed;
        b.damage = weapon.bulletDamage;
      }
    }
  }
}
