import { InputConfig, KeyBindingsConfig } from '../schema/types';

export interface InputState {
  dx: number;
  dy: number;
  shoot: boolean;
  bomb: boolean;
  focus: boolean;
  pause: boolean;
}

/**
 * 统一跨端输入管理器 (键盘 + 手柄 + 触屏双模)
 */
export class InputManager {
  private keyBindings: KeyBindingsConfig;
  private touchMode: 'relative_drag' | 'virtual_joystick' | 'hybrid';
  private fireMode: 'auto' | 'manual' | 'selectable';
  private touchSensitivity: number;
  private joystickRadius: number;

  // 键盘状态
  private pressedKeys = new Set<string>();

  // 触屏相对滑动状态
  private activeTouchId: number | null = null;
  private lastTouchX: number = 0;
  private lastTouchY: number = 0;
  private touchDeltaX: number = 0;
  private touchDeltaY: number = 0;

  // 虚拟摇杆输入状态 (-1 ~ 1)
  private joystickX: number = 0;
  private joystickY: number = 0;

  // 移动端辅助按键状态
  isVirtualFocus: boolean = false;
  isVirtualBomb: boolean = false;
  isVirtualShoot: boolean = false;

  constructor(config: InputConfig) {
    this.keyBindings = config.keyBindings;
    this.touchMode = config.touchMode;
    this.fireMode = config.fireMode;
    this.touchSensitivity = config.touchSensitivity ?? 1.0;
    this.joystickRadius = config.joystickRadius ?? 45;

    this.bindWindowEvents();
  }

  updateConfig(config: InputConfig): void {
    this.keyBindings = config.keyBindings;
    this.touchMode = config.touchMode;
    this.fireMode = config.fireMode;
    this.touchSensitivity = config.touchSensitivity ?? 1.0;
    this.joystickRadius = config.joystickRadius ?? 45;
  }

  setTouchMode(mode: 'relative_drag' | 'virtual_joystick' | 'hybrid'): void {
    this.touchMode = mode;
  }

  setFireMode(mode: 'auto' | 'manual' | 'selectable'): void {
    this.fireMode = mode;
  }

  private isActionPressed(keys: string[]): boolean {
    for (let i = 0; i < keys.length; i++) {
      if (this.pressedKeys.has(keys[i])) return true;
    }
    return false;
  }

  private bindWindowEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.pressedKeys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.pressedKeys.delete(e.code);
  };

  /**
   * 触屏相对滑动开始
   */
  handleTouchStart(touchId: number, clientX: number, clientY: number): void {
    if (this.touchMode === 'virtual_joystick') return;
    if (this.activeTouchId === null) {
      this.activeTouchId = touchId;
      this.lastTouchX = clientX;
      this.lastTouchY = clientY;
      this.touchDeltaX = 0;
      this.touchDeltaY = 0;
    }
  }

  /**
   * 触屏相对滑动移动
   */
  handleTouchMove(touchId: number, clientX: number, clientY: number): void {
    if (this.activeTouchId === touchId) {
      const dx = clientX - this.lastTouchX;
      const dy = clientY - this.lastTouchY;
      this.touchDeltaX += dx * this.touchSensitivity;
      this.touchDeltaY += dy * this.touchSensitivity;
      this.lastTouchX = clientX;
      this.lastTouchY = clientY;
    }
  }

  /**
   * 触屏相对滑动结束
   */
  handleTouchEnd(touchId: number): void {
    if (this.activeTouchId === touchId) {
      this.activeTouchId = null;
      this.touchDeltaX = 0;
      this.touchDeltaY = 0;
    }
  }

  /**
   * 虚拟摇杆向量输入
   */
  setJoystickVector(normalizedX: number, normalizedY: number): void {
    this.joystickX = normalizedX;
    this.joystickY = normalizedY;
  }

  /**
   * 每帧计算当前合并输入状态 (零分配，返回复用对象)
   */
  update(): InputState {
    // 1. 键盘方向
    let kx = 0;
    let ky = 0;
    if (this.isActionPressed(this.keyBindings.moveLeft)) kx -= 1;
    if (this.isActionPressed(this.keyBindings.moveRight)) kx += 1;
    if (this.isActionPressed(this.keyBindings.moveUp)) ky -= 1;
    if (this.isActionPressed(this.keyBindings.moveDown)) ky += 1;

    // 2. 触控输入合成
    let tx = 0;
    let ty = 0;

    // 相对滑动
    if (this.touchMode === 'relative_drag' || this.touchMode === 'hybrid') {
      if (Math.abs(this.touchDeltaX) > 0.01 || Math.abs(this.touchDeltaY) > 0.01) {
        tx += this.touchDeltaX;
        ty += this.touchDeltaY;
        // 消耗该帧位移
        this.touchDeltaX = 0;
        this.touchDeltaY = 0;
      }
    }

    // 虚拟摇杆
    if (this.touchMode === 'virtual_joystick' || this.touchMode === 'hybrid') {
      if (Math.abs(this.joystickX) > 0.05 || Math.abs(this.joystickY) > 0.05) {
        tx += this.joystickX;
        ty += this.joystickY;
      }
    }

    // 3. 合并最终方向向量
    let finalDx = kx !== 0 ? kx : tx;
    let finalDy = ky !== 0 ? ky : ty;

    // 4. 按键动作状态
    const isKeyShoot = this.isActionPressed(this.keyBindings.shoot);
    const isAutoFire = this.fireMode === 'auto';
    const shoot = isAutoFire || isKeyShoot || this.isVirtualShoot;

    const bomb = this.isActionPressed(this.keyBindings.bomb) || this.isVirtualBomb;
    const focus = this.isActionPressed(this.keyBindings.focus) || this.isVirtualFocus;
    const pause = this.isActionPressed(this.keyBindings.pause);

    // 重置单次触发的虚拟按键状态
    this.isVirtualBomb = false;

    return {
      dx: finalDx,
      dy: finalDy,
      shoot,
      bomb,
      focus,
      pause,
    };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }
}
