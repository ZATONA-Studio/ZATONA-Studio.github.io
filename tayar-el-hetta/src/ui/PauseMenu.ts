/** قائمة الإيقاف المؤقت: استمرار أو رجوع من أول الشارع. */
export class PauseMenu {
  private readonly overlay: HTMLElement;
  private readonly pauseBtn: HTMLButtonElement;

  private readonly bestEl: HTMLElement;

  constructor(
    private readonly onResume: () => void,
    private readonly onRestart: () => void,
    private readonly onPause: () => void,
    private readonly getBestDistance: () => number,
  ) {
    this.bestEl = document.getElementById('best-distance') as HTMLElement;
    this.overlay = document.getElementById('pause-overlay') as HTMLElement;
    this.pauseBtn = document.getElementById('btn-pause') as HTMLButtonElement;

    (document.getElementById('btn-resume') as HTMLButtonElement).addEventListener('click', () => {
      this.hide();
      this.onResume();
    });
    (document.getElementById('btn-restart') as HTMLButtonElement).addEventListener('click', () => {
      this.hide();
      this.onRestart();
    });
    this.pauseBtn.addEventListener('click', () => this.onPause());
  }

  show(): void {
    this.bestEl.textContent = String(Math.round(this.getBestDistance()));
    this.overlay.hidden = false;
  }

  hide(): void {
    this.overlay.hidden = true;
  }

  get isOpen(): boolean {
    return !this.overlay.hidden;
  }

  setVisible(visible: boolean): void {
    this.pauseBtn.style.visibility = visible ? 'visible' : 'hidden';
  }
}
