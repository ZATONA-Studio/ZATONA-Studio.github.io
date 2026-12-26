export type TouchAction = 'left' | 'right' | 'gas' | 'brake';

/**
 * مدخلات موحّدة: كيبورد للكمبيوتر، أزرار لمس للموبايل.
 * القيم بتتنعم شوية (smoothing) عشان القيادة تبقى ناعمة مش تقطيع.
 */
export class Input {
  steer = 0; // -1 شمال … +1 يمين
  throttle = 0; // 0..1
  brake = 0; // 0..1

  onPause: (() => void) | null = null;

  private keys = new Set<string>();
  private touch: Record<TouchAction, boolean> = {
    left: false,
    right: false,
    gas: false,
    brake: false,
  };

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (!e.repeat) this.onPause?.();
      return;
    }
    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.touch = { left: false, right: false, gas: false, brake: false };
  };

  setTouch(action: TouchAction, active: boolean): void {
    this.touch[action] = active;
  }

  releaseAll(): void {
    this.keys.clear();
    this.touch = { left: false, right: false, gas: false, brake: false };
    this.steer = 0;
    this.throttle = 0;
    this.brake = 0;
  }

  private get left(): boolean {
    return this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touch.left;
  }

  private get right(): boolean {
    return this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touch.right;
  }

  private get gas(): boolean {
    return this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touch.gas;
  }

  private get stop(): boolean {
    return this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.keys.has('Space') || this.touch.brake;
  }

  update(dt: number): void {
    const steerTarget = (this.right ? 1 : 0) - (this.left ? 1 : 0);
    const throttleTarget = this.gas ? 1 : 0;
    const brakeTarget = this.stop ? 1 : 0;

    const steerLambda = steerTarget === 0 ? 16 : 11;
    this.steer += (steerTarget - this.steer) * (1 - Math.exp(-steerLambda * dt));
    this.throttle += (throttleTarget - this.throttle) * (1 - Math.exp(-10 * dt));
    this.brake += (brakeTarget - this.brake) * (1 - Math.exp(-14 * dt));
  }
}
