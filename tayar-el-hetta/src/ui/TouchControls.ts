import type { Input, TouchAction } from '../core/Input';

/** أزرار اللمس: شمال/يمين + غاز/فرامل. كل زر بيمسك نفسه لوحده (multi-touch). */
export class TouchControls {
  private readonly root: HTMLElement;

  constructor(private readonly input: Input) {
    this.root = document.getElementById('touch-controls') as HTMLElement;
    const buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.tbtn'));
    for (const btn of buttons) {
      const action = btn.dataset.act as TouchAction | undefined;
      if (!action) continue;

      const press = (e: PointerEvent): void => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        btn.classList.add('is-active');
        this.input.setTouch(action, true);
      };
      const release = (e: PointerEvent): void => {
        e.preventDefault();
        btn.classList.remove('is-active');
        this.input.setTouch(action, false);
      };

      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', (e) => {
        if (e.buttons === 0) release(e);
      });
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
  }
}
