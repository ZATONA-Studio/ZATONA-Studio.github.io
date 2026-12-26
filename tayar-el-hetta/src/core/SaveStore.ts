export interface Settings {
  sound: boolean;
  haptics: boolean;
  controls: 'auto' | 'touch' | 'keyboard';
}

export interface Progress {
  version: number;
  /** أبعد مسافة وصلها اللاعب في المرحلة الأولى (متر) */
  bestDistance: number;
  /** عدد الجلسات اللي لعبها */
  rides: number;
  settings: Settings;
}

const KEY = 'tayar-el-hetta.save.v1';
const LEGACY_KEYS = ['talabatak.save.v1'];

const DEFAULT_PROGRESS: Progress = {
  version: 1,
  bestDistance: 0,
  rides: 0,
  settings: { sound: true, haptics: true, controls: 'auto' },
};

/** حفظ محلي بسيط — شغال أوفلاين ومش محتاج أي حساب. */
export class SaveStore {
  private data: Progress;

  constructor() {
    this.data = this.read();
  }

  get progress(): Progress {
    return this.data;
  }

  private read(): Progress {
    try {
      let raw = localStorage.getItem(KEY);
      // Migrate existing progress from the previous game name without deleting the old key.
      if (!raw) {
        for (const legacyKey of LEGACY_KEYS) {
          raw = localStorage.getItem(legacyKey);
          if (raw) {
            localStorage.setItem(KEY, raw);
            break;
          }
        }
      }
      if (!raw) return { ...DEFAULT_PROGRESS, settings: { ...DEFAULT_PROGRESS.settings } };
      const parsed = JSON.parse(raw) as Partial<Progress>;
      return {
        ...DEFAULT_PROGRESS,
        ...parsed,
        settings: { ...DEFAULT_PROGRESS.settings, ...(parsed.settings ?? {}) },
      };
    } catch {
      return { ...DEFAULT_PROGRESS, settings: { ...DEFAULT_PROGRESS.settings } };
    }
  }

  private write(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* التخزين ممكن يكون مقفول في وضع التصفح الخاص — مش مشكلة */
    }
  }

  recordRide(): void {
    this.data.rides += 1;
    this.write();
  }

  recordDistance(meters: number): boolean {
    if (meters <= this.data.bestDistance) return false;
    this.data.bestDistance = Math.round(meters);
    this.write();
    return true;
  }

  updateSettings(patch: Partial<Settings>): void {
    this.data.settings = { ...this.data.settings, ...patch };
    this.write();
  }
}
