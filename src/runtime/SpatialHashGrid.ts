import { BulletPool, SHAPE_RADIUS_MAP } from './BulletPool';
import { BulletShape } from '../schema/types';

const SHAPE_NAMES: BulletShape[] = [
  'circle_small',
  'circle_mid',
  'circle_big',
  'rice',
  'needle',
  'scale',
  'star',
  'butterfly',
  'laser_segment',
  'custom',
];

/**
 * 2D 空间哈希网格碰撞检测器
 * 将 O(N) 全局遍历降低到自机所在格及周边 8 格的 O(K) 检测
 */
export class SpatialHashGrid {
  private readonly cellSize: number;
  private readonly cols: number;
  private readonly rows: number;
  private readonly totalCells: number;

  // 网格单元：存储子弹索引
  private grid: Int32Array;
  private gridCounts: Int32Array;
  private readonly maxBulletsPerCell: number = 256;

  // 查询结果复用数组 (避免分配)
  readonly queryHitIndices: number[] = [];
  readonly queryGrazeIndices: number[] = [];

  constructor(stageWidth: number, stageHeight: number, cellSize: number = 32) {
    this.cellSize = cellSize;
    this.cols = Math.ceil(stageWidth / cellSize) + 2;
    this.rows = Math.ceil(stageHeight / cellSize) + 2;
    this.totalCells = this.cols * this.rows;

    this.grid = new Int32Array(this.totalCells * this.maxBulletsPerCell);
    this.gridCounts = new Int32Array(this.totalCells);
  }

  /**
   * 清空哈希网格计数 (每帧开始时调用)
   */
  clear(): void {
    this.gridCounts.fill(0);
    this.queryHitIndices.length = 0;
    this.queryGrazeIndices.length = 0;
  }

  private getCellIndex(x: number, y: number): number {
    const col = Math.floor(x / this.cellSize) + 1;
    const row = Math.floor(y / this.cellSize) + 1;
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return -1;
    return row * this.cols + col;
  }

  /**
   * 插入一颗子弹
   */
  insert(bulletIndex: number, x: number, y: number): void {
    const cell = this.getCellIndex(x, y);
    if (cell === -1) return;

    const count = this.gridCounts[cell];
    if (count < this.maxBulletsPerCell) {
      this.grid[cell * this.maxBulletsPerCell + count] = bulletIndex;
      this.gridCounts[cell] = count + 1;
    }
  }

  /**
   * 批量将弹池中的全部活跃子弹构建入网格
   */
  rebuild(pool: BulletPool): void {
    this.clear();
    const capacity = pool.capacity;
    const active = pool.active;
    const posX = pool.posX;
    const posY = pool.posY;

    for (let i = 0; i < capacity; i++) {
      if (active[i] === 1) {
        this.insert(i, posX[i], posY[i]);
      }
    }
  }

  /**
   * 查询自机碰撞与擦弹
   */
  queryPlayer(
    px: number,
    py: number,
    hitRadius: number,
    grazeEnabled: boolean,
    grazeRadius: number,
    pool: BulletPool
  ): { hits: number[]; grazes: number[] } {
    this.queryHitIndices.length = 0;
    this.queryGrazeIndices.length = 0;

    const searchRadius = grazeEnabled ? grazeRadius : hitRadius;
    const minCol = Math.max(0, Math.floor((px - searchRadius) / this.cellSize) + 1);
    const maxCol = Math.min(this.cols - 1, Math.floor((px + searchRadius) / this.cellSize) + 1);
    const minRow = Math.max(0, Math.floor((py - searchRadius) / this.cellSize) + 1);
    const maxRow = Math.min(this.rows - 1, Math.floor((py + searchRadius) / this.cellSize) + 1);

    const hitSq = hitRadius * hitRadius;
    const grazeSq = grazeRadius * grazeRadius;

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const cell = r * this.cols + c;
        const count = this.gridCounts[cell];
        const offset = cell * this.maxBulletsPerCell;

        for (let i = 0; i < count; i++) {
          const bIdx = this.grid[offset + i];
          if (pool.active[bIdx] === 0) continue;

          const bx = pool.posX[bIdx];
          const by = pool.posY[bIdx];
          const shapeIdx = pool.shapeIndex[bIdx];
          const bRadius = SHAPE_RADIUS_MAP[SHAPE_NAMES[shapeIdx] ?? 'circle_small'];

          const dx = bx - px;
          const dy = by - py;
          const distSq = dx * dx + dy * dy;

          // 核心中弹碰撞检测
          const totalHitR = hitRadius + bRadius;
          if (distSq < totalHitR * totalHitR) {
            this.queryHitIndices.push(bIdx);
            continue;
          }

          // 擦弹检测
          if (grazeEnabled) {
            const totalGrazeR = grazeRadius + bRadius;
            if (distSq < totalGrazeR * totalGrazeR) {
              this.queryGrazeIndices.push(bIdx);
            }
          }
        }
      }
    }

    return { hits: this.queryHitIndices, grazes: this.queryGrazeIndices };
  }
}
