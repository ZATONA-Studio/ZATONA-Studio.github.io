import * as THREE from 'three';
import { World } from './World';
import { Bike } from './Bike';
import { ChaseCamera } from './ChaseCamera';
import { Input } from '../core/Input';
import { Hud } from '../ui/Hud';
import type { SaveStore } from '../core/SaveStore';
import { LEVEL_1 } from '../data/levels';
import { WORLD } from '../data/tuning';

export interface GameDebugState {
  x: number;
  z: number;
  yaw: number;
  speedKmh: number;
  distance: number;
  fps: number;
  frames: number;
  paused: boolean;
  obstacles: number;
  drawCalls: number;
  triangles: number;
}

/** المحرك: المشهد، الحلقة، الإيقاف المؤقت، والتليتري للاختبار. */
export class Game {
  readonly input = new Input();
  readonly hud = new Hud();

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly chase: ChaseCamera;
  private readonly world: World;
  private readonly bike: Bike;

  private raf = 0;
  private last = 0;
  private paused = true;
  private started = false;
  private frames = 0;
  private fps = 0;
  private fpsTimer = 0;
  private wasCrashed = false;
  private endToastShown = false;
  private saveTimer = 0;
  private readonly fpsBadge: HTMLDivElement;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly save: SaveStore,
  ) {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !coarse,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x9fd7ee, 1);

    this.scene.background = new THREE.Color(0x9fd7ee);
    this.scene.fog = new THREE.Fog(0xb9dff0, 90, 340);

    // Lightweight on-screen performance monitor (also visible on touch devices).
    const fpsBadge = document.createElement('div');
    fpsBadge.id = 'performance-fps';
    fpsBadge.textContent = 'FPS --';
    Object.assign(fpsBadge.style, {
      position: 'fixed', top: 'calc(58px + env(safe-area-inset-top, 0px))',
      left: '10px', zIndex: '30', padding: '5px 8px', borderRadius: '8px',
      color: '#fff', background: 'rgba(8,12,18,.62)', border: '1px solid rgba(255,255,255,.2)',
      font: '700 11px/1.2 system-ui,sans-serif', direction: 'ltr', pointerEvents: 'none'
    });
    document.body.appendChild(fpsBadge);
    this.fpsBadge = fpsBadge;

    const hemi = new THREE.HemisphereLight(0xdff0ff, 0xd9c6a3, 1.55);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff2d0, 2.1);
    sun.position.set(38, 62, 24);
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0x9fc6e8, 0.45);
    fill.position.set(-30, 20, -40);
    this.scene.add(fill);

    this.world = new World(LEVEL_1);
    this.scene.add(this.world.group);

    this.bike = new Bike(this.scene);

    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.chase = new ChaseCamera(Math.max(0.2, w / Math.max(1, h)));
    this.chase.reset(this.bike);

    this.input.onPause = () => this.togglePause();

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    this.handleResize();
  }

  get isPaused(): boolean {
    return this.paused;
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.paused = false;
    this.save.recordRide();
    this.hud.toast('دوس غاز وانطلق', 2400);
    this.last = performance.now();
    this.loop(this.last);
  }

  togglePause(): void {
    if (!this.started) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.input.releaseAll();
      this.recordBest();
    } else {
      this.last = performance.now();
    }
    this.onPauseChange?.(this.paused);
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.togglePause();
  }

  onPauseChange: ((paused: boolean) => void) | null = null;

  restart(): void {
    this.bike.reset();
    this.chase.reset(this.bike);
    this.input.releaseAll();
    this.endToastShown = false;
    this.paused = false;
    this.last = performance.now();
    this.onPauseChange?.(false);
    this.hud.toast('من أول الشارع', 1600);
  }

  private recordBest(): void {
    const distance = this.world.distanceFrom(this.bike.position.z);
    this.save.recordDistance(distance);
  }

  private handleResize = (): void => {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.chase.resize(Math.max(0.2, width / Math.max(1, height)));
  };

  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const rawDt = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(0.05, Math.max(0, rawDt));

    if (!this.paused) {
      this.input.update(dt);
      this.bike.update(dt, this.input, this.world);
      this.chase.update(dt, this.bike);

      this.frames += 1;
      this.fpsTimer += dt;
      if (this.fpsTimer >= 0.5) {
        this.fps = Math.round(this.frames / this.fpsTimer);
        this.frames = 0;
        this.fpsTimer = 0;
        this.fpsBadge.textContent = `FPS ${this.fps}`;
        this.fpsBadge.style.color = this.fps >= 50 ? '#7dffb0' : this.fps >= 30 ? '#ffd36e' : '#ff8b8b';
      }

      this.hud.setSpeed(this.bike.speedKmh);
      this.hud.setDistance(this.world.distanceFrom(this.bike.position.z));

      if (this.bike.crashed && !this.wasCrashed) this.hud.flash();
      this.wasCrashed = this.bike.crashed;

      const distance = this.world.distanceFrom(this.bike.position.z);
      if (!this.endToastShown && distance >= this.world.length - 12) {
        this.endToastShown = true;
        this.hud.toast('وصلت لآخر الشارع — المرحلة الجاية: الاستلام والتوصيل', 3200);
      }

      this.saveTimer += dt;
      if (this.saveTimer > 5) {
        this.saveTimer = 0;
        this.save.recordDistance(distance);
      }
    }

    this.renderer.render(this.scene, this.chase.camera);
  };

  debugState(): GameDebugState {
    return {
      x: Number(this.bike.position.x.toFixed(2)),
      z: Number(this.bike.position.z.toFixed(2)),
      yaw: Number(this.bike.yaw.toFixed(3)),
      speedKmh: Number(this.bike.speedKmh.toFixed(1)),
      distance: Number(this.world.distanceFrom(this.bike.position.z).toFixed(1)),
      fps: this.fps,
      frames: this.frames,
      paused: this.paused,
      obstacles: this.world.colliders.length,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }

  /** أدوات اختبار فقط: تنقل الموتوسيكل وقراءة المصادمات. */
  teleport(x: number, z: number, yaw = 0): void {
    this.bike.position.set(x, 0, z);
    this.bike.yaw = yaw;
    this.bike.speed = 0;
    this.chase.reset(this.bike);
  }

  colliders(): { x: number; z: number; hx: number; hz: number }[] {
    return this.world.colliders.map((c) => ({ x: c.x, z: c.z, hx: c.hx, hz: c.hz }));
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    this.fpsBadge.remove();
    this.renderer.dispose();
  }
}
