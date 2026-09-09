import { ProjectConfig, EmitterConfig, PhaseConfig } from '../schema/types';
import { BulletPool } from './BulletPool';
import { SpatialHashGrid } from './SpatialHashGrid';
import { Player } from './Player';
import { DanmakuRenderer } from './DanmakuRenderer';
import { InputManager } from './InputManager';
import { AudioManager } from './AudioManager';

export enum GameState {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  PHASE_ANNOUNCEMENT = 'PHASE_ANNOUNCEMENT',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY',
}

export interface GameEngineStats {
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
  currentPhaseIndex: number;
  totalPhases: number;
  gameState: GameState;
  announcementBanner: {
    active: boolean;
    name: string;
    subtitle?: string;
    bossName: string;
    bonus: number;
    timer: number;
    maxTimer: number;
    backgroundColor: string;
    textColor: string;
    iconText?: string;
  } | null;
  customGauges: Record<string, number>;
}

/**
 * STG_MAKER 主驱动游戏引擎
 * 纯数据驱动，完全解耦自具体游戏规则
 */
export class GameEngine {
  project: ProjectConfig;
  readonly stageW: number;
  readonly stageH: number;

  // 核心子系统
  readonly pool: BulletPool;
  readonly grid: SpatialHashGrid;
  readonly player: Player;
  readonly renderer: DanmakuRenderer;
  readonly input: InputManager;
  readonly audio: AudioManager;

  // 游戏运行态
  gameState: GameState = GameState.PLAYING;
  currentPhaseIndex: number = 0;
  frameCount: number = 0;

  // Boss 状态
  bossX: number = 224;
  bossY: number = 110;
  bossHp: number = 3000;
  bossMaxHp: number = 3000;
  phaseTimerFrames: number = 3600;

  // 阶段横幅演出
  announcementTimer: number = 0;
  announcementMaxTimer: number = 180;

  // 自定义计量槽数值
  customGaugeValues: Record<string, number> = {};

  // 发射器运行追踪 (记录每个发射器的运行时计数器)
  private emitterCounters = new Map<string, number>();

  // 性能统计
  private lastFpsTime: number = performance.now();
  private framesThisSec: number = 0;
  private currentFps: number = 60;

  // RAF 循环句柄
  private animFrameId: number | null = null;
  private isRunning: boolean = false;

  constructor(project: ProjectConfig, canvas: HTMLCanvasElement) {
    this.project = project;
    this.stageW = project.stageWidth;
    this.stageH = project.stageHeight;
    this.currentPhaseIndex = project.currentPhaseIndex || 0;

    const engineCfg = project.engine;
    this.pool = new BulletPool(engineCfg.bulletPoolSize || 6000);
    this.pool.despawnMargin = engineCfg.bulletDespawnMargin || 40;
    this.pool.globalSpeedMin = engineCfg.bulletSpeedMin || 0.1;
    this.pool.globalSpeedMax = engineCfg.bulletSpeedMax || 20.0;

    this.grid = new SpatialHashGrid(this.stageW, this.stageH, engineCfg.spatialGridCellSize || 32);
    this.player = new Player(project.player, this.stageW, this.stageH);
    this.renderer = new DanmakuRenderer(canvas, this.stageW, this.stageH, engineCfg.bulletPoolSize || 6000);
    this.input = new InputManager(project.input);
    this.audio = new AudioManager(project.audio);

    // 初始化自定义计量槽
    if (project.customGauges) {
      for (const g of project.customGauges) {
        this.customGaugeValues[g.id] = g.initialValue;
      }
    }

    this.loadPhase(this.currentPhaseIndex);
  }

  /**
   * 加载指定 Boss 阶段
   */
  loadPhase(index: number): void {
    if (!this.project.phases || this.project.phases.length === 0) {
      this.currentPhaseIndex = 0;
      this.bossHp = 1000;
      this.bossMaxHp = 1000;
      return;
    }

    this.currentPhaseIndex = Math.max(0, Math.min(this.project.phases.length - 1, index));
    const phase = this.project.phases[this.currentPhaseIndex];

    this.bossHp = phase.health;
    this.bossMaxHp = phase.health;
    this.phaseTimerFrames = phase.duration * 60;
    this.bossX = phase.boss.movement.hoverCenterX ?? this.stageW / 2;
    this.bossY = phase.boss.movement.hoverCenterY ?? 110;

    this.pool.clear();
    this.emitterCounters.clear();

    // 重新构建该阶段的 3D 背景
    if (phase.background) {
      this.renderer.setupBackground(phase.background);
    }

    // 阶段切换横幅演出
    if (phase.announcement && phase.announcement.enabled) {
      this.announcementTimer = phase.announcement.durationFrames || 180;
      this.announcementMaxTimer = this.announcementTimer;
      this.gameState = GameState.PHASE_ANNOUNCEMENT;
    } else {
      this.announcementTimer = 0;
      this.gameState = GameState.PLAYING;
    }

    this.audio.playEvent('phase_start');
  }

  nextPhase(): void {
    if (this.currentPhaseIndex + 1 < this.project.phases.length) {
      this.loadPhase(this.currentPhaseIndex + 1);
    } else {
      this.gameState = GameState.VICTORY;
      this.audio.playEvent('phase_clear');
    }
  }

  restartCurrentPhase(): void {
    this.player.reset(this.stageW / 2, this.stageH - 80);
    this.loadPhase(this.currentPhaseIndex);
  }

  updateProject(newProject: ProjectConfig): void {
    this.project = newProject;
    this.player.updateConfig(newProject.player);
    this.input.updateConfig(newProject.input);
    this.audio.updateConfig(newProject.audio);

    if (newProject.currentPhaseIndex !== this.currentPhaseIndex) {
      this.loadPhase(newProject.currentPhaseIndex);
    } else {
      const curPhase = newProject.phases[this.currentPhaseIndex];
      if (curPhase && curPhase.background) {
        this.renderer.setupBackground(curPhase.background);
      }
    }
  }

  /**
   * 启动游戏主循环
   */
  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.audio.playBgm();

    const loop = () => {
      if (!this.isRunning) return;
      this.tick();
      this.animFrameId = requestAnimationFrame(loop);
    };
    this.animFrameId = requestAnimationFrame(loop);
  }

  pause(): void {
    if (this.gameState === GameState.PLAYING || this.gameState === GameState.PHASE_ANNOUNCEMENT) {
      this.gameState = GameState.PAUSED;
    }
  }

  resume(): void {
    if (this.gameState === GameState.PAUSED) {
      this.gameState = GameState.PLAYING;
    }
  }

  /**
   * 即时试射一个发射器 (供 AI Copilot 或发射器调试器无保存预览)
   */
  fireEmitter(emitter: EmitterConfig): void {
    this.spawnEmitterBullets(emitter, this.bossX, this.bossY);
  }

  /**
   * 主循环单帧步进 (零 GC)
   */
  tick(): void {
    this.frameCount++;
    this.updateFps();

    // 1. 获取输入状态
    const inputState = this.input.update();
    if (inputState.pause) {
      if (this.gameState === GameState.PAUSED) this.resume();
      else this.pause();
    }

    if (this.gameState === GameState.PAUSED) {
      return;
    }

    // 2. 阶段演出倒计时
    if (this.announcementTimer > 0) {
      this.announcementTimer--;
      if (this.announcementTimer <= 0 && this.gameState === GameState.PHASE_ANNOUNCEMENT) {
        this.gameState = GameState.PLAYING;
      }
    }

    // 3. 阶段倒计时
    if (this.gameState === GameState.PLAYING) {
      if (this.phaseTimerFrames > 0) {
        this.phaseTimerFrames--;
        if (this.phaseTimerFrames <= 0) {
          // 超时切关
          this.nextPhase();
          return;
        }
      }
    }

    // 4. 更新自机
    const { diedThisFrame, firedShots } = this.player.update(
      inputState.dx,
      inputState.dy,
      inputState.focus,
      inputState.shoot,
      this.stageW,
      this.stageH
    );

    if (firedShots) {
      this.audio.playEvent('player_shoot');
    }

    if (inputState.bomb) {
      const bombFired = this.player.triggerBomb();
      if (bombFired) {
        this.audio.playEvent('player_bomb');
        if (this.player.bombClearsBullets) {
          this.pool.clear();
        }
        this.bossHp = Math.max(0, this.bossHp - this.player.bombDamage);
        if (this.bossHp <= 0) {
          this.handleBossDefeated();
        }
      }
    }

    if (diedThisFrame) {
      this.audio.playEvent('player_death');
      if (this.player.lives < 0) {
        this.gameState = GameState.GAME_OVER;
      }
    }

    // 5. 更新 Boss 走位与发射器
    const currentPhase = this.project.phases[this.currentPhaseIndex];
    if (currentPhase && this.gameState === GameState.PLAYING) {
      this.updateBossMovement(currentPhase.boss.movement);
      this.updateEmitters(currentPhase.emitters);
    }

    // 6. 更新全场子弹物理
    this.pool.update(this.stageW, this.stageH, this.player.x, this.player.y);

    // 7. 空间哈希网格碰撞与擦弹检测
    this.grid.rebuild(this.pool);
    const colResult = this.grid.queryPlayer(
      this.player.x,
      this.player.y,
      this.player.hitRadius,
      this.player.grazeEnabled,
      this.player.grazeRadius,
      this.pool
    );

    // 中弹判定
    if (colResult.hits.length > 0) {
      const hitConfirmed = this.player.takeHit();
      if (hitConfirmed) {
        // 销毁击中自机的子弹
        for (let i = 0; i < colResult.hits.length; i++) {
          this.pool.destroyBullet(colResult.hits[i]);
        }
        if (this.player.deathBombTimer === 0) {
          this.player.lives--;
          this.audio.playEvent('player_death');
          this.player.reset(this.stageW / 2, this.stageH - 80);
          if (this.player.lives < 0) {
            this.gameState = GameState.GAME_OVER;
          }
        }
      }
    }

    // 擦弹判定
    if (colResult.grazes.length > 0 && this.player.grazeEnabled) {
      this.player.graze += colResult.grazes.length;
      this.player.score += colResult.grazes.length * this.player.grazeScore;
      this.audio.playEvent('graze');
      this.triggerCustomGauge('on_graze', colResult.grazes.length);
    }

    // 8. 自机子弹击打 Boss
    const curBoss = currentPhase?.boss;
    const bossHitR = curBoss?.hitRadius || 28;
    const bossHitRSq = bossHitR * bossHitR;

    for (let i = 0; i < this.player.bullets.length; i++) {
      const b = this.player.bullets[i];
      if (!b.active) continue;

      const dx = b.x - this.bossX;
      const dy = b.y - this.bossY;
      if (dx * dx + dy * dy < bossHitRSq) {
        b.active = false;
        this.bossHp = Math.max(0, this.bossHp - b.damage);
        this.player.score += 20;
        this.audio.playEvent('enemy_hit');
        this.triggerCustomGauge('on_hit', 1);

        if (this.bossHp <= 0) {
          this.handleBossDefeated();
          break;
        }
      }
    }

    // 9. 渲染管线提交
    this.renderer.render(
      this.pool,
      this.player,
      this.bossX,
      this.bossY,
      this.bossHp,
      this.bossMaxHp,
      currentPhase?.boss
    );
  }

  private updateBossMovement(movement: PhaseConfig['boss']['movement']): void {
    switch (movement.type) {
      case 'hover': {
        const cx = movement.hoverCenterX ?? this.stageW / 2;
        const cy = movement.hoverCenterY ?? 110;
        const ax = movement.hoverAmplitudeX ?? 80;
        const ay = movement.hoverAmplitudeY ?? 16;
        const sx = movement.hoverSpeedX ?? 0.02;
        const sy = movement.hoverSpeedY ?? 0.03;
        this.bossX = cx + Math.sin(this.frameCount * sx) * ax;
        this.bossY = cy + Math.cos(this.frameCount * sy) * ay;
        break;
      }
      case 'tracking': {
        const spd = movement.trackingSpeed ?? 0.02;
        this.bossX += (this.player.x - this.bossX) * spd;
        this.bossY = movement.trackingY ?? 110;
        break;
      }
      case 'waypoints': {
        const pts = movement.waypoints;
        if (pts && pts.length > 0) {
          const idx = Math.floor(this.frameCount / 180) % pts.length;
          this.bossX += (pts[idx].x - this.bossX) * 0.04;
          this.bossY += (pts[idx].y - this.bossY) * 0.04;
        }
        break;
      }
      case 'stationary':
      default:
        break;
    }
  }

  private updateEmitters(emitters: EmitterConfig[]): void {
    for (let i = 0; i < emitters.length; i++) {
      const e = emitters[i];
      let counter = this.emitterCounters.get(e.id) ?? 0;
      counter++;
      this.emitterCounters.set(e.id, counter);

      if (counter >= e.delay) {
        const activeFrames = counter - e.delay;
        if (e.duration === -1 || activeFrames <= e.duration) {
          if (activeFrames % Math.max(1, e.interval) === 0) {
            const bx = this.bossX + (e.offsetX || 0);
            const by = this.bossY + (e.offsetY || 0);
            this.spawnEmitterBullets(e, bx, by);
          }
        }
      }
    }
  }

  private spawnEmitterBullets(e: EmitterConfig, originX: number, originY: number): void {
    const ways = Math.max(1, e.ways);
    const spread = e.spreadAngle || 360;
    const baseAngle = e.angle;
    const rotSpeed = e.angleVelocity || 0;
    const currentAngle = baseAngle + rotSpeed * this.frameCount;

    let targetAngle = currentAngle;
    if (e.pattern === 'aim_player' || e.pattern === 'aim_spread') {
      const dx = this.player.x - originX;
      const dy = this.player.y - originY;
      targetAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
    }

    for (let r = 0; r < (e.rings || 1); r++) {
      const speed = e.speed + r * 0.4;

      for (let w = 0; w < ways; w++) {
        let finalAngle = 0;
        if (e.pattern === 'ring' || e.pattern === 'spiral') {
          finalAngle = currentAngle + (w * 360) / ways;
        } else if (e.pattern === 'fibonacci') {
          finalAngle = currentAngle + w * 137.5;
        } else if (e.pattern === 'spread' || e.pattern === 'aim_spread') {
          const step = ways > 1 ? spread / (ways - 1) : 0;
          finalAngle = targetAngle - spread / 2 + w * step;
        } else if (e.pattern === 'aim_player') {
          finalAngle = targetAngle;
        } else {
          finalAngle = currentAngle + (w * spread) / ways;
        }

        this.pool.spawn(
          originX,
          originY,
          speed,
          finalAngle,
          e.speedAcc || 0,
          e.angleAccel || 0,
          e.bulletShape,
          e.color,
          e.actions,
          e.speedMin,
          e.speedMax,
          e.customColorHex
        );
      }
    }
  }

  private handleBossDefeated(): void {
    this.audio.playEvent('enemy_destroy');
    const curPhase = this.project.phases[this.currentPhaseIndex];
    if (curPhase) {
      this.player.score += curPhase.clearBonus || 5000000;
    }
    this.triggerCustomGauge('on_kill', 1);
    this.pool.clear();
    this.nextPhase();
  }

  private triggerCustomGauge(triggerType: string, count: number): void {
    const gauges = this.project.customGauges;
    if (!gauges || gauges.length === 0) return;

    for (let i = 0; i < gauges.length; i++) {
      const g = gauges[i];
      for (let r = 0; r < g.rules.length; r++) {
        if (g.rules[r].trigger === triggerType) {
          const cur = this.customGaugeValues[g.id] ?? g.initialValue;
          const next = Math.max(g.minValue, Math.min(g.maxValue, cur + g.rules[r].delta * count));
          this.customGaugeValues[g.id] = next;
        }
      }
    }
  }

  private updateFps(): void {
    this.framesThisSec++;
    const now = performance.now();
    if (now - this.lastFpsTime >= 1000) {
      this.currentFps = this.framesThisSec;
      this.framesThisSec = 0;
      this.lastFpsTime = now;
    }
  }

  getStats(): GameEngineStats {
    const curPhase = this.project.phases[this.currentPhaseIndex];
    let banner = null;

    if (this.announcementTimer > 0 && curPhase?.announcement) {
      banner = {
        active: true,
        name: curPhase.name,
        subtitle: curPhase.subtitle,
        bossName: curPhase.bossName,
        bonus: curPhase.clearBonus,
        timer: this.announcementTimer,
        maxTimer: this.announcementMaxTimer,
        backgroundColor: curPhase.announcement.backgroundColor,
        textColor: curPhase.announcement.textColor,
        iconText: curPhase.announcement.iconText,
      };
    }

    return {
      fps: this.currentFps,
      bulletCount: this.pool.getActiveCount(),
      score: this.player.score,
      lives: this.player.lives,
      bombs: this.player.bombs,
      graze: this.player.graze,
      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      phaseTimerSeconds: Math.ceil(this.phaseTimerFrames / 60),
      currentPhaseName: curPhase ? curPhase.name : 'No Phase',
      currentPhaseIndex: this.currentPhaseIndex,
      totalPhases: this.project.phases.length,
      gameState: this.gameState,
      announcementBanner: banner,
      customGauges: { ...this.customGaugeValues },
    };
  }

  dispose(): void {
    this.isRunning = false;
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    this.input.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    this.pool.clear();
  }
}
