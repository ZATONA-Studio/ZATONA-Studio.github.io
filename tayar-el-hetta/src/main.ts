import { Game } from './game/Game';
import { SaveStore } from './core/SaveStore';
import { TouchControls } from './ui/TouchControls';
import { PauseMenu } from './ui/PauseMenu';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const startOverlay = document.getElementById('start-overlay') as HTMLElement;
const startBtn = document.getElementById('btn-start') as HTMLButtonElement;

const save = new SaveStore();
const game = new Game(canvas, save);
const touch = new TouchControls(game.input);

// أزرار اللمس بتظهر على الأجهزة اللي بتلمس فعلاً (موبايل/تابلت)
const coarse = window.matchMedia('(pointer: coarse)').matches;
const hasTouch = navigator.maxTouchPoints > 0;
const touchWanted = hasTouch || coarse || save.progress.settings.controls === 'touch';
touch.setVisible(touchWanted);
document.body.classList.toggle('has-touch', touchWanted);

const pause = new PauseMenu(
  () => game.setPaused(false),
  () => game.restart(),
  () => game.togglePause(),
  () => save.progress.bestDistance,
);

game.onPauseChange = (isPaused) => {
  if (isPaused) pause.show();
  else pause.hide();
};

let started = false;

startBtn.addEventListener('click', () => {
  startOverlay.hidden = true;
  pause.setVisible(true);
  started = true;
  game.start();

  // نصيحة واحدة على الموبايل بالطول: اللعب بالعرض أريح
  if (touchWanted && window.innerHeight > window.innerWidth) {
    window.setTimeout(() => {
      if (!game.isPaused) game.hud.toast('لف الموبايل بالعرض عشان تلعب مرتاح', 2600);
    }, 2600);
  }
});

pause.setVisible(false);

// نقطة تفتيش للاختبار الآلي: بتقرا حالة اللعبة الحقيقية
(window as unknown as { __talabatak: unknown }).__talabatak = {
  state: () => game.debugState(),
  start: () => {
    startOverlay.hidden = true;
    started = true;
    game.start();
  },
  pause: () => game.setPaused(true),
  resume: () => game.setPaused(false),
  restart: () => game.restart(),
  touchVisible: () => !document.getElementById('touch-controls')!.hidden,
  teleport: (x: number, z: number, yaw = 0) => game.teleport(x, z, yaw),
  colliders: () => game.colliders(),
};

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* الأوفلاين مش أساسي في المرحلة الأولى */
    });
  });
}

void started;
