import * as THREE from 'three';
import { BulletPool, COLOR_HEX_MAP, COLOR_LIST } from './BulletPool';
import { Player } from './Player';
import { BackgroundConfig, BackgroundLayerConfig, BossConfig } from '../schema/types';

/**
 * Three.js 东方级双相机双层渲染引擎 (DanmakuRenderer)
 * - 3D 透视相机 (PerspectiveCamera): 渲染数据驱动的可滚动 3D / 图片 / 视频背景图层
 * - 2D 像素正交相机 (OrthographicCamera): 渲染像素级精度的弹幕、自机立绘/判定与 Boss 立绘/Hitbox
 * - 零 GC: 循环内复用矩阵与向量对象
 */
export class DanmakuRenderer {
  readonly stageW: number;
  readonly stageH: number;

  // WebGL 渲染器与场景
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;

  // 双相机
  readonly orthoCamera: THREE.OrthographicCamera;
  readonly perspCamera: THREE.PerspectiveCamera;

  // 渲染分层 Group
  private readonly bgGroup: THREE.Group;
  private readonly gameGroup: THREE.Group;

  // 弹幕批量 InstancedMesh
  private bulletMesh: THREE.InstancedMesh;
  private readonly bulletCapacity: number;

  // 自机子弹批量 InstancedMesh
  private playerBulletMesh: THREE.InstancedMesh;
  private readonly playerBulletCapacity: number = 100;

  // 自机网格对象
  private playerMesh: THREE.Group;
  private playerShapeMesh: THREE.Mesh;
  private playerSpriteMesh: THREE.Mesh | null = null;
  private playerHitboxMesh: THREE.Mesh;
  private playerGrazeRingMesh: THREE.Mesh;
  private lastPlayerSpriteUrl: string | undefined = undefined;

  // Boss 网格对象
  private bossMesh: THREE.Group;
  private bossCoreMesh: THREE.Mesh;
  private bossSpriteMesh: THREE.Mesh | null = null;
  private bossAuraMesh: THREE.Mesh;
  private bossHitboxRingMesh: THREE.Mesh;
  private lastBossSpriteUrl: string | undefined = undefined;

  // 动态背景层对象缓存与动画状态
  private bgLayerObjects: {
    config: BackgroundLayerConfig;
    object: THREE.Object3D;
    update?: (delta: number) => void;
  }[] = [];

  // 背景视频元素缓存 (用于切换时暂停与清理)
  private activeVideoElements: HTMLVideoElement[] = [];

  // 贴图缓存
  private textureLoader = new THREE.TextureLoader();
  private textureCache = new Map<string, THREE.Texture>();

  // 零 GC 临时变量池
  private readonly dummyMatrix = new THREE.Matrix4();
  private readonly tempColor = new THREE.Color();
  private readonly tempPos = new THREE.Vector3();
  private readonly tempRot = new THREE.Euler();
  private readonly tempScale = new THREE.Vector3();
  private readonly hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);

  // 调试辅助
  showHitboxes: boolean = true;

  constructor(
    canvas: HTMLCanvasElement,
    stageW: number = 448,
    stageH: number = 512,
    bulletCapacity: number = 6000
  ) {
    this.stageW = stageW;
    this.stageH = stageH;
    this.bulletCapacity = bulletCapacity;

    // 1. 初始化 WebGL 渲染器
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(stageW, stageH);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.autoClear = false;

    // 2. 场景与相机
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0815);

    this.bgGroup = new THREE.Group();
    this.gameGroup = new THREE.Group();
    this.scene.add(this.bgGroup);
    this.scene.add(this.gameGroup);

    // 3D 远景透视相机 (背景)
    this.perspCamera = new THREE.PerspectiveCamera(55, stageW / stageH, 0.1, 1000);
    this.perspCamera.position.set(0, 0, 45);
    this.perspCamera.lookAt(0, 0, 0);

    // 2D 像素正交相机 (游戏物理与弹幕: 左上角 0,0 到 右下角 stageW,stageH)
    this.orthoCamera = new THREE.OrthographicCamera(0, stageW, 0, stageH, -500, 500);
    this.orthoCamera.position.set(0, 0, 100);
    this.orthoCamera.lookAt(0, 0, 0);

    // 3. 构建敌方子弹批量 InstancedMesh
    const bulletGeo = new THREE.CircleGeometry(1, 16);
    const bulletMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.bulletMesh = new THREE.InstancedMesh(bulletGeo, bulletMat, bulletCapacity);
    this.bulletMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.gameGroup.add(this.bulletMesh);

    // 4. 构建自机子弹批量 InstancedMesh
    const pBulletGeo = new THREE.PlaneGeometry(6, 20);
    const pBulletMat = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.playerBulletMesh = new THREE.InstancedMesh(pBulletGeo, pBulletMat, this.playerBulletCapacity);
    this.playerBulletMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.gameGroup.add(this.playerBulletMesh);

    // 5. 构建自机对象
    this.playerMesh = new THREE.Group();

    // 自机默认占位机体 (几何多边形飞船)
    const shipShape = new THREE.Shape();
    shipShape.moveTo(0, -14);
    shipShape.lineTo(10, 12);
    shipShape.lineTo(0, 7);
    shipShape.lineTo(-10, 12);
    shipShape.closePath();
    const shipGeo = new THREE.ShapeGeometry(shipShape);
    const shipMat = new THREE.MeshBasicMaterial({ color: 0x00ccff });
    this.playerShapeMesh = new THREE.Mesh(shipGeo, shipMat);
    this.playerMesh.add(this.playerShapeMesh);

    // 核心判定红点 (Focus 或常态显示)
    const hitGeo = new THREE.CircleGeometry(3, 16);
    const hitMat = new THREE.MeshBasicMaterial({ color: 0xff0044, depthTest: false });
    this.playerHitboxMesh = new THREE.Mesh(hitGeo, hitMat);
    this.playerHitboxMesh.position.z = 2;
    this.playerHitboxMesh.visible = false;
    this.playerMesh.add(this.playerHitboxMesh);

    // 擦弹光环
    const grazeGeo = new THREE.RingGeometry(18, 20, 32);
    const grazeMat = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthTest: false,
    });
    this.playerGrazeRingMesh = new THREE.Mesh(grazeGeo, grazeMat);
    this.playerGrazeRingMesh.position.z = 1;
    this.playerGrazeRingMesh.visible = false;
    this.playerMesh.add(this.playerGrazeRingMesh);

    this.gameGroup.add(this.playerMesh);

    // 6. 构建 Boss 对象
    this.bossMesh = new THREE.Group();

    // Boss 默认占位核心球
    const coreGeo = new THREE.CircleGeometry(26, 32);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xaa33ff });
    this.bossCoreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.bossMesh.add(this.bossCoreMesh);

    // Boss 威严外环气场
    const auraGeo = new THREE.RingGeometry(28, 33, 40);
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xff00aa,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    this.bossAuraMesh = new THREE.Mesh(auraGeo, auraMat);
    this.bossAuraMesh.position.z = -1;
    this.bossMesh.add(this.bossAuraMesh);

    // Boss 实际 Hitbox 辅助线框 (精确受击圈)
    const bossHitboxGeo = new THREE.RingGeometry(27.5, 29, 48);
    const bossHitboxMat = new THREE.MeshBasicMaterial({
      color: 0xff2255,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
    });
    this.bossHitboxRingMesh = new THREE.Mesh(bossHitboxGeo, bossHitboxMat);
    this.bossHitboxRingMesh.position.z = 3;
    this.bossMesh.add(this.bossHitboxRingMesh);

    this.gameGroup.add(this.bossMesh);
  }

  /**
   * 根据 BackgroundConfig 动态构建 3D/2D 图片/视频背景层
   */
  setupBackground(config: BackgroundConfig): void {
    // 销毁并清理旧视频和几何体
    for (const vid of this.activeVideoElements) {
      try {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      } catch {}
    }
    this.activeVideoElements = [];

    while (this.bgGroup.children.length > 0) {
      const child = this.bgGroup.children[0];
      this.bgGroup.remove(child);
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    }
    this.bgLayerObjects = [];

    if (config.ambientColor) {
      this.scene.background = new THREE.Color(config.ambientColor);
    }

    const layers = config.layers || [];
    for (const layer of layers) {
      this.createBackgroundLayer(layer);
    }
  }

  private createBackgroundLayer(layer: BackgroundLayerConfig): void {
    const group = new THREE.Group();

    // A. 2D 滚动图片背景层 (本地图片贴图)
    if (layer.type === 'image' || layer.type === '2d_scroll') {
      if (layer.textureUrl) {
        let tex = this.textureCache.get(layer.textureUrl);
        if (!tex) {
          tex = this.textureLoader.load(layer.textureUrl);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          this.textureCache.set(layer.textureUrl, tex);
        } else {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
        }

        const scale = layer.scale || 1.0;
        const geo = new THREE.PlaneGeometry(160 * scale, 200 * scale);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: layer.opacity ?? 0.9,
          blending: layer.blending === 'additive' ? THREE.AdditiveBlending : THREE.NormalBlending,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(0, 0, layer.positionZ ?? -14);
        group.add(mesh);

        this.bgLayerObjects.push({
          config: layer,
          object: group,
          update: () => {
            if (tex) {
              tex.offset.x += (layer.scrollSpeedX || 0) * 0.002;
              tex.offset.y += (layer.scrollSpeedY !== undefined ? layer.scrollSpeedY : 1.0) * 0.002;
            }
          },
        });
        this.bgGroup.add(group);
        return;
      }
    }

    // B. 视频背景层 (MP4 / WebM 本地无缝循环播放)
    if (layer.type === 'video' && layer.videoUrl) {
      const vid = document.createElement('video');
      vid.src = layer.videoUrl;
      vid.crossOrigin = 'anonymous';
      vid.loop = true;
      vid.muted = true;
      vid.playsInline = true;
      vid.autoplay = true;
      vid.playbackRate = layer.playbackRate || 1.0;
      vid.play().catch(() => {});
      this.activeVideoElements.push(vid);

      const vTex = new THREE.VideoTexture(vid);
      vTex.wrapS = THREE.ClampToEdgeWrapping;
      vTex.wrapT = THREE.ClampToEdgeWrapping;

      const scale = layer.scale || 1.0;
      const vGeo = new THREE.PlaneGeometry(160 * scale, 200 * scale);
      const vMat = new THREE.MeshBasicMaterial({
        map: vTex,
        transparent: true,
        opacity: layer.opacity ?? 0.85,
        depthWrite: false,
      });
      const vMesh = new THREE.Mesh(vGeo, vMat);
      vMesh.position.set(0, 0, layer.positionZ ?? -14);
      group.add(vMesh);

      this.bgLayerObjects.push({
        config: layer,
        object: group,
      });
      this.bgGroup.add(group);
      return;
    }

    // C. 3D 几何体群层
    if (layer.type === '3d_geometry') {
      const count = layer.geometryCount || 16;
      const color = layer.geometryColor ? parseInt(layer.geometryColor.replace('#', ''), 16) : 0x442266;
      const colorAlt = layer.geometryColorAlt ? parseInt(layer.geometryColorAlt.replace('#', ''), 16) : color;

      if (layer.geometryType === 'grid') {
        const grid = new THREE.GridHelper(160, 40, color, colorAlt);
        grid.rotation.x = Math.PI / 2.4;
        grid.position.set(0, 0, layer.positionZ ?? -10);
        group.add(grid);
      } else if (layer.geometryType === 'ring') {
        const ringGeo = new THREE.RingGeometry(12, 12.8, 48);
        const ringMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(0, 5, layer.positionZ ?? -8);
        group.add(ring);
        this.bgLayerObjects.push({
          config: layer,
          object: group,
          update: () => {
            ring.rotation.z += layer.geometryRotationSpeed || 0.006;
          },
        });
        this.bgGroup.add(group);
        return;
      } else {
        // 柱状体 / 几何体群
        const spread = layer.geometrySpread || 30;
        for (let i = 0; i < count; i++) {
          const geo = new THREE.CylinderGeometry(0.6, 0.8, 40, 8);
          const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? color : colorAlt });
          const mesh = new THREE.Mesh(geo, mat);
          const isLeft = i % 2 === 0;
          const x = isLeft ? -spread - Math.random() * 15 : spread + Math.random() * 15;
          const y = (i / count) * 80 - 40;
          const z = (Math.random() - 0.5) * 8 + (layer.positionZ ?? -12);
          mesh.position.set(x, y, z);
          group.add(mesh);
        }
      }

      this.bgLayerObjects.push({
        config: layer,
        object: group,
        update: () => {
          group.position.y -= 0.15;
          if (group.position.y < -30) group.position.y = 0;
        },
      });
      this.bgGroup.add(group);
      return;
    }

    // D. 粒子层
    if (layer.type === 'particle') {
      const count = layer.particleCount || 100;
      const color = layer.particleColor ? parseInt(layer.particleColor.replace('#', ''), 16) : 0xaa44ff;
      const spread = layer.particleSpread || 60;

      const pGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count * 3; i += 3) {
        positions[i] = (Math.random() - 0.5) * spread;
        positions[i + 1] = (Math.random() - 0.5) * 80;
        positions[i + 2] = (Math.random() - 0.5) * 20 - 5;
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const pMat = new THREE.PointsMaterial({
        color,
        size: layer.particleSize || 2.5,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
      });
      const points = new THREE.Points(pGeo, pMat);

      this.bgLayerObjects.push({
        config: layer,
        object: points,
        update: () => {
          const pos = pGeo.attributes.position.array as Float32Array;
          const spd = layer.particleSpeedY || 0.6;
          for (let i = 1; i < pos.length; i += 3) {
            pos[i] -= spd;
            if (pos[i] < -40) pos[i] = 40;
          }
          pGeo.attributes.position.needsUpdate = true;
        },
      });
      this.bgGroup.add(points);
      return;
    }
  }

  /**
   * 渲染帧主流程
   */
  render(
    pool: BulletPool,
    player: Player,
    bossX: number,
    bossY: number,
    bossHp: number,
    bossMaxHp: number,
    bossConfig?: BossConfig
  ): void {
    // 1. 更新背景动画
    for (let i = 0; i < this.bgLayerObjects.length; i++) {
      const obj = this.bgLayerObjects[i];
      if (obj.update) obj.update(1 / 60);
    }

    // 2. 更新自机对象位置、贴图与判定点
    this.playerMesh.position.set(player.x, player.y, 0);

    // 自机立绘更新逻辑
    if (player.spriteUrl !== this.lastPlayerSpriteUrl) {
      this.lastPlayerSpriteUrl = player.spriteUrl;
      if (player.spriteUrl) {
        this.playerShapeMesh.visible = false;
        let tex = this.textureCache.get(player.spriteUrl);
        if (!tex) {
          tex = this.textureLoader.load(player.spriteUrl);
          this.textureCache.set(player.spriteUrl, tex);
        }
        if (!this.playerSpriteMesh) {
          const pGeo = new THREE.PlaneGeometry(player.spriteWidth, player.spriteHeight);
          const pMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false });
          this.playerSpriteMesh = new THREE.Mesh(pGeo, pMat);
          this.playerMesh.add(this.playerSpriteMesh);
        } else {
          (this.playerSpriteMesh.material as THREE.MeshBasicMaterial).map = tex;
          (this.playerSpriteMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
          this.playerSpriteMesh.scale.set(player.spriteWidth / 32, player.spriteHeight / 48, 1);
          this.playerSpriteMesh.visible = true;
        }
      } else {
        this.playerShapeMesh.visible = true;
        if (this.playerSpriteMesh) this.playerSpriteMesh.visible = false;
      }
    } else if (this.playerSpriteMesh && player.spriteUrl) {
      this.playerSpriteMesh.scale.set(player.spriteWidth / 32, player.spriteHeight / 48, 1);
    }

    this.playerHitboxMesh.visible =
      this.showHitboxes && (player.isFocus || player.showHitbox);
    this.playerGrazeRingMesh.visible =
      this.showHitboxes && (player.isFocus || player.showHitbox) && player.grazeEnabled;
    if (this.playerGrazeRingMesh.visible) {
      this.playerGrazeRingMesh.rotation.z += 0.03;
    }

    // 无敌闪烁
    if (player.invulnerableTimer > 0) {
      this.playerMesh.visible = Math.floor(player.invulnerableTimer / 4) % 2 === 0;
    } else {
      this.playerMesh.visible = true;
    }

    // 3. 更新 Boss 对象、立绘与 Hitbox 辅助线框
    this.bossMesh.position.set(bossX, bossY, 0);
    this.bossAuraMesh.rotation.z -= 0.02;
    const hpRatio = Math.max(0, Math.min(1, bossHp / (bossMaxHp || 1)));
    this.bossAuraMesh.scale.setScalar(0.7 + hpRatio * 0.3);

    // Boss 立绘更新逻辑
    if (bossConfig) {
      if (bossConfig.spriteUrl !== this.lastBossSpriteUrl) {
        this.lastBossSpriteUrl = bossConfig.spriteUrl;
        if (bossConfig.spriteUrl) {
          this.bossCoreMesh.visible = false;
          let tex = this.textureCache.get(bossConfig.spriteUrl);
          if (!tex) {
            tex = this.textureLoader.load(bossConfig.spriteUrl);
            this.textureCache.set(bossConfig.spriteUrl, tex);
          }
          if (!this.bossSpriteMesh) {
            const bGeo = new THREE.PlaneGeometry(bossConfig.spriteWidth || 64, bossConfig.spriteHeight || 64);
            const bMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false });
            this.bossSpriteMesh = new THREE.Mesh(bGeo, bMat);
            this.bossMesh.add(this.bossSpriteMesh);
          } else {
            (this.bossSpriteMesh.material as THREE.MeshBasicMaterial).map = tex;
            (this.bossSpriteMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
            this.bossSpriteMesh.scale.set((bossConfig.spriteWidth || 64) / 64, (bossConfig.spriteHeight || 64) / 64, 1);
            this.bossSpriteMesh.visible = true;
          }
        } else {
          this.bossCoreMesh.visible = true;
          if (this.bossSpriteMesh) this.bossSpriteMesh.visible = false;
        }
      } else if (this.bossSpriteMesh && bossConfig.spriteUrl) {
        this.bossSpriteMesh.scale.set((bossConfig.spriteWidth || 64) / 64, (bossConfig.spriteHeight || 64) / 64, 1);
      }

      // Hitbox 辅助圈尺度与显隐更新
      const hitR = bossConfig.hitRadius || 28;
      this.bossHitboxRingMesh.scale.set(hitR / 28, hitR / 28, 1);
      this.bossHitboxRingMesh.visible = this.showHitboxes && (bossConfig.showHitbox ?? true);
      if (bossConfig.hitboxColor) {
        (this.bossHitboxRingMesh.material as THREE.MeshBasicMaterial).color.set(bossConfig.hitboxColor);
      }
    }

    // 4. 更新自机子弹 InstancedMesh
    let pCount = 0;
    for (let i = 0; i < player.bullets.length; i++) {
      const b = player.bullets[i];
      if (b.active) {
        this.tempPos.set(b.x, b.y, 0);
        this.dummyMatrix.makeTranslation(this.tempPos.x, this.tempPos.y, 0);
        this.playerBulletMesh.setMatrixAt(pCount, this.dummyMatrix);
        pCount++;
      }
    }
    for (let i = pCount; i < this.playerBulletCapacity; i++) {
      this.playerBulletMesh.setMatrixAt(i, this.hiddenMatrix);
    }
    this.playerBulletMesh.instanceMatrix.needsUpdate = true;

    // 5. 更新全屏敌机弹幕 InstancedMesh (零 GC)
    const capacity = pool.capacity;
    const active = pool.active;
    const posX = pool.posX;
    const posY = pool.posY;
    const angle = pool.angle;
    const shapeIndex = pool.shapeIndex;
    const colorIndex = pool.colorIndex;

    let visibleCount = 0;
    for (let i = 0; i < capacity; i++) {
      if (active[i] === 1) {
        const x = posX[i];
        const y = posY[i];
        const ang = angle[i];
        const sIdx = shapeIndex[i];
        const cIdx = colorIndex[i];

        // 依据弹形设定拉伸尺度与旋转
        const scaleBase = sIdx === 2 ? 11.0 : sIdx === 1 ? 5.5 : sIdx === 0 ? 3.0 : 4.5;
        this.tempScale.set(scaleBase, scaleBase * (sIdx === 3 || sIdx === 4 || sIdx === 8 ? 2.2 : 1.0), 1);
        this.tempRot.set(0, 0, ang + Math.PI / 2);
        this.tempPos.set(x, y, 0);

        this.dummyMatrix.makeRotationFromEuler(this.tempRot);
        this.dummyMatrix.scale(this.tempScale);
        this.dummyMatrix.setPosition(this.tempPos);

        this.bulletMesh.setMatrixAt(visibleCount, this.dummyMatrix);

        // 颜色映射
        if (cIdx === 12) {
          this.tempColor.setRGB(pool.customColorR[i], pool.customColorG[i], pool.customColorB[i]);
        } else {
          const colorName = COLOR_LIST[cIdx] || 'cyan';
          this.tempColor.setHex(COLOR_HEX_MAP[colorName] || 0x00e5ff);
        }
        this.bulletMesh.setColorAt(visibleCount, this.tempColor);

        visibleCount++;
      }
    }

    // 隐藏剩余槽位
    for (let i = visibleCount; i < this.bulletCapacity; i++) {
      this.bulletMesh.setMatrixAt(i, this.hiddenMatrix);
    }

    this.bulletMesh.instanceMatrix.needsUpdate = true;
    if (this.bulletMesh.instanceColor) {
      this.bulletMesh.instanceColor.needsUpdate = true;
    }

    // 6. 执行双通道相机渲染 (底层 3D 背景 -> 顶层 2D 弹幕)
    this.renderer.clear();
    this.renderer.render(this.scene, this.perspCamera);
    this.renderer.clearDepth();
    this.renderer.render(this.scene, this.orthoCamera);
  }

  dispose(): void {
    for (const vid of this.activeVideoElements) {
      try {
        vid.pause();
        vid.removeAttribute('src');
        vid.load();
      } catch {}
    }
    this.activeVideoElements = [];
    this.renderer.dispose();
    this.bulletMesh.geometry.dispose();
    if (Array.isArray(this.bulletMesh.material)) {
      this.bulletMesh.material.forEach(m => m.dispose());
    } else {
      this.bulletMesh.material.dispose();
    }
  }
}
