/** واجهة اللاعب: سرعة، مسافة، تنبيهات. كل النصوص عربية RTL. */
export class Hud {
  private readonly speedEl: HTMLElement;
  private readonly distanceEl: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly flashEl: HTMLElement;
  private toastTimer = 0;
  private flashTimer = 0;
  private lastSpeed = -1;
  private lastDistance = -1;

  constructor() {
    this.speedEl = document.getElementById('speed-value') as HTMLElement;
    this.distanceEl = document.getElementById('distance-value') as HTMLElement;
    this.toastEl = document.getElementById('toast') as HTMLElement;
    this.flashEl = document.getElementById('flash') as HTMLElement;
  }

  setSpeed(kmh: number): void {
    const rounded = Math.round(kmh);
    if (rounded === this.lastSpeed) return;
    this.lastSpeed = rounded;
    this.speedEl.textContent = String(rounded);
  }

  setDistance(meters: number): void {
    const rounded = Math.round(meters);
    if (rounded === this.lastDistance) return;
    this.lastDistance = rounded;
    this.distanceEl.textContent = `${rounded} م`;
  }

  toast(text: string, ms = 2200): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('is-visible');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
    }, ms);
  }

  flash(): void {
    this.flashEl.classList.add('is-on');
    window.clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => {
      this.flashEl.classList.remove('is-on');
    }, 90);
  }
}
