import { BulletAction, BulletColor, BulletShape } from '../schema/types';

/**
 * 弹形与基础判定半径映射
 */
export const SHAPE_RADIUS_MAP: Record<BulletShape, number> = {
  circle_small: 3.0,
  circle_mid: 5.5,
  circle_big: 11.0,
  rice: 4.0,
  needle: 2.5,
  scale: 4.5,
  star: 6.0,
  butterfly: 7.0,
  laser_segment: 3.5,
  custom: 5.0,
};

export const SHAPE_INDEX_MAP: Record<BulletShape, number> = {
  circle_small: 0,
  circle_mid: 1,
  circle_big: 2,
  rice: 3,
  needle: 4,
  scale: 5,
  star: 6,
  butterfly: 7,
  laser_segment: 8,
  custom: 9,
};

export const COLOR_HEX_MAP: Record<BulletColor, number> = {
  red: 0xff2244,
  dark_red: 0xaa1122,
  orange: 0xff7711,
  yellow: 0xffdd22,
  green: 0x22ee66,
  cyan: 0x00e5ff,
  blue: 0x2277ff,
  dark_blue: 0x1133aa,
  purple: 0xaa33ff,
  magenta: 0xff22aa,
  white: 0xffffff,
  black: 0x222222,
  custom: 0xffffff,
};

export const COLOR_INDEX_MAP: Record<BulletColor, number> = {
  red: 0,
  dark_red: 1,
  orange: 2,
  yellow: 3,
  green: 4,
  cyan: 5,
  blue: 6,
  dark_blue: 7,
  purple: 8,
  magenta: 9,
  white: 10,
  black: 11,
  custom: 12,
};

export const COLOR_LIST: BulletColor[] = [
  'red',
  'dark_red',
  'orange',
  'yellow',
  'green',
  'cyan',
  'blue',
  'dark_blue',
  'purple',
  'magenta',
  'white',
  'black',
  'custom',
];

/**
 * 高性能 SoA (Structure of Arrays) 零 GC 弹幕对象池
 */
export class BulletPool {
  readonly capacity: number;

  // 连续内存物理属性
  readonly posX: Float32Array;
  readonly posY: Float32Array;
  readonly velX: Float32Array;
  readonly velY: Float32Array;
  readonly speed: Float32Array;
  readonly angle: Float32Array; // 弧度
  readonly speedAcc: Float32Array;
  readonly angleVel: Float32Array; // 弧度/帧
  readonly speedMin: Float32Array;
  readonly speedMax: Float32Array;

  // 状态与生命周期
  readonly active: Uint8Array;
  readonly frameAge: Uint32Array;
  readonly shapeIndex: Uint8Array;
  readonly colorIndex: Uint8Array;
  readonly customColorR: Float32Array;
  readonly customColorG: Float32Array;
  readonly customColorB: Float32Array;

  // 二次动作存储 (每个子弹最多关联一组动作)
  private bulletActions: (BulletAction[] | null)[];

  // 空闲索引扫描缓存
  private nextFreeIndex: number = 0;
  private activeCount: number = 0;

  // 越界与限制配置
  despawnMargin: number = 40;
  globalSpeedMin: number = 0.1;
  globalSpeedMax: number = 20.0;

  constructor(capacity: number = 6000) {
    this.capacity = capacity;

    this.posX = new Float32Array(capacity);
    this.posY = new Float32Array(capacity);
    this.velX = new Float32Array(capacity);
    this.velY = new Float32Array(capacity);
    this.speed = new Float32Array(capacity);
    this.angle = new Float32Array(capacity);
    this.speedAcc = new Float32Array(capacity);
    this.angleVel = new Float32Array(capacity);
    this.speedMin = new Float32Array(capacity);
    this.speedMax = new Float32Array(capacity);

    this.active = new Uint8Array(capacity);
    this.frameAge = new Uint32Array(capacity);
    this.shapeIndex = new Uint8Array(capacity);
    this.colorIndex = new Uint8Array(capacity);
    this.customColorR = new Float32Array(capacity);
    this.customColorG = new Float32Array(capacity);
    this.customColorB = new Float32Array(capacity);

    this.bulletActions = new Array(capacity).fill(null);
  }

  getActiveCount(): number {
    return this.activeCount;
  }

  /**
   * 生成一发新子弹 (零分配)
   */
  spawn(
    x: number,
    y: number,
    speed: number,
    angleDeg: number,
    speedAcc: number = 0,
    angleVelDeg: number = 0,
    shape: BulletShape = 'circle_small',
    color: BulletColor = 'cyan',
    actions?: BulletAction[],
    speedMin?: number,
    speedMax?: number,
    customColorHex?: string
  ): number {
    let idx = -1;

    // 从当前缓存索引开始环形查找空闲槽位
    for (let i = 0; i < this.capacity; i++) {
      const candidate = (this.nextFreeIndex + i) % this.capacity;
      if (this.active[candidate] === 0) {
        idx = candidate;
        this.nextFreeIndex = (candidate + 1) % this.capacity;
        break;
      }
    }

    if (idx === -1) return -1; // 弹池已满

    const rad = (angleDeg * Math.PI) / 180;
    const radVel = (angleVelDeg * Math.PI) / 180;

    this.active[idx] = 1;
    this.frameAge[idx] = 0;
    this.posX[idx] = x;
    this.posY[idx] = y;
    this.speed[idx] = speed;
    this.angle[idx] = rad;
    this.velX[idx] = Math.cos(rad) * speed;
    this.velY[idx] = Math.sin(rad) * speed;
    this.speedAcc[idx] = speedAcc;
    this.angleVel[idx] = radVel;

    this.speedMin[idx] = speedMin ?? this.globalSpeedMin;
    this.speedMax[idx] = speedMax ?? this.globalSpeedMax;

    this.shapeIndex[idx] = SHAPE_INDEX_MAP[shape] ?? 0;
    this.colorIndex[idx] = COLOR_INDEX_MAP[color] ?? 5;

    if (customColorHex && color === 'custom') {
      const hex = parseInt(customColorHex.replace('#', ''), 16) || 0xffffff;
      this.customColorR[idx] = ((hex >> 16) & 255) / 255;
      this.customColorG[idx] = ((hex >> 8) & 255) / 255;
      this.customColorB[idx] = (hex & 255) / 255;
    }

    this.bulletActions[idx] = actions && actions.length > 0 ? actions : null;
    this.activeCount++;
    return idx;
  }

  /**
   * 主循环每帧更新物理与动作 (零 GC)
   */
  update(stageW: number, stageH: number, playerX?: number, playerY?: number): void {
    const margin = this.despawnMargin;
    const minX = -margin;
    const maxX = stageW + margin;
    const minY = -margin;
    const maxY = stageH + margin;

    let count = 0;

    for (let i = 0; i < this.capacity; i++) {
      if (this.active[i] === 0) continue;

      const age = this.frameAge[i]++;

      // 执行二次动作触发
      const actions = this.bulletActions[i];
      if (actions) {
        for (let a = 0; a < actions.length; a++) {
          const act = actions[a];
          if (act.triggerFrame === age) {
            switch (act.type) {
              case 'change_speed':
                this.speed[i] = act.value;
                break;
              case 'accelerate':
                this.speedAcc[i] = act.value;
                break;
              case 'change_angle':
                this.angle[i] += (act.value * Math.PI) / 180;
                break;
              case 'turn':
                this.angle[i] = (act.value * Math.PI) / 180;
                break;
              case 'aim_player':
                if (playerX !== undefined && playerY !== undefined) {
                  this.angle[i] = Math.atan2(playerY - this.posY[i], playerX - this.posX[i]);
                }
                break;
              case 'color_transform':
                if (act.newColor) {
                  this.colorIndex[i] = COLOR_INDEX_MAP[act.newColor] ?? this.colorIndex[i];
                }
                break;
            }
          }
        }
      }

      // 加速度与角速度物理推进
      if (this.speedAcc[i] !== 0) {
        this.speed[i] += this.speedAcc[i];
        if (this.speed[i] < this.speedMin[i]) this.speed[i] = this.speedMin[i];
        if (this.speed[i] > this.speedMax[i]) this.speed[i] = this.speedMax[i];
      }

      if (this.angleVel[i] !== 0) {
        this.angle[i] += this.angleVel[i];
      }

      const spd = this.speed[i];
      const ang = this.angle[i];
      this.velX[i] = Math.cos(ang) * spd;
      this.velY[i] = Math.sin(ang) * spd;

      this.posX[i] += this.velX[i];
      this.posY[i] += this.velY[i];

      // 越界回收
      const x = this.posX[i];
      const y = this.posY[i];
      if (x < minX || x > maxX || y < minY || y > maxY) {
        this.active[i] = 0;
        this.bulletActions[i] = null;
      } else {
        count++;
      }
    }

    this.activeCount = count;
  }

  /**
   * 销毁指定子弹
   */
  destroyBullet(index: number): void {
    if (this.active[index] === 1) {
      this.active[index] = 0;
      this.bulletActions[index] = null;
      this.activeCount--;
    }
  }

  /**
   * 清空所有活跃子弹 (Bomb 或切关)
   */
  clear(): void {
    this.active.fill(0);
    this.bulletActions.fill(null);
    this.activeCount = 0;
    this.nextFreeIndex = 0;
  }
}
