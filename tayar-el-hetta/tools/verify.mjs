import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const PORT = process.env.PORT || '8099';
const URL = `http://127.0.0.1:${PORT}/talabatak/`;
const OUT = '/downloads/shots';
mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const report = { url: URL, shots: [], errors: [], states: {} };

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
  ],
});

const page = await browser.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') report.errors.push('console: ' + m.text());
});
page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => report.errors.push('reqfail: ' + r.url() + ' ' + (r.failure()?.errorText ?? '')));

const state = () => page.evaluate(() => window.__talabatak.state());
async function shot(name) {
  const path = `${OUT}/${name}.png`;
  await page.screenshot({ path });
  report.shots.push(path);
}

// ---------- desktop ----------
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
await page.goto(URL, { waitUntil: 'networkidle0', timeout: 45000 });
await page.waitForSelector('#btn-start', { visible: true });
await sleep(400);
await shot('01-desktop-start');

await page.click('#btn-start');
await sleep(1200);
await shot('02-desktop-ready');
report.states.idle = await state();

await page.keyboard.down('ArrowUp');
await sleep(1200);
report.states.accel_1_2s = await state();
await sleep(1300);
report.states.accel_2_5s = await state();
await shot('03-desktop-driving');

await page.keyboard.down('ArrowRight');
await sleep(800);
await page.keyboard.up('ArrowRight');
report.states.after_turn = await state();
await shot('04-desktop-turn');
await page.keyboard.up('ArrowUp');

await page.keyboard.down('ArrowDown');
await sleep(900);
await page.keyboard.up('ArrowDown');
report.states.after_brake = await state();

// pause menu
await page.click('#btn-pause');
await sleep(400);
report.states.pause_open = await page.evaluate(() => !document.getElementById('pause-overlay').hidden);
await shot('05-desktop-pause');
await page.click('#btn-resume');
await sleep(300);

// drive further to see obstacles up the street
await page.keyboard.down('ArrowUp');
await sleep(4500);
await page.keyboard.up('ArrowUp');
report.states.far = await state();
await shot('06-desktop-far');

// ---------- collision test ----------
const cols = await page.evaluate(() => window.__talabatak.colliders());
const car = cols.find((c) => Math.abs(c.hx - 1) < 0.01 && Math.abs(c.x) < 3.5);
if (car) {
  await page.evaluate((c) => window.__talabatak.teleport(c.x, c.z + 6, 0), car);
  await sleep(250);
  await page.keyboard.down('ArrowUp');
  await sleep(6000);
  await page.keyboard.up('ArrowUp');
  await sleep(200);
  const hit = await page.evaluate(() => window.__talabatak.state());
  const carFrontEdge = car.z + car.hz;
  report.collisionTest = {
    car,
    carFrontEdge,
    bikeAfter: hit,
    reachedCar: hit.z < carFrontEdge + 1.5,
    didNotPassThrough: hit.z >= carFrontEdge,
    note: 'bike teleported 6m in front of a parked car, full throttle 6s',
  };
  await shot('06b-desktop-collision');
}

// ---------- phone ----------
const phone = await browser.newPage();
phone.on('pageerror', (e) => report.errors.push('phone pageerror: ' + e.message));
await phone.setViewport({ width: 412, height: 915, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await phone.goto(URL, { waitUntil: 'networkidle0', timeout: 45000 });
await phone.waitForSelector('#btn-start', { visible: true });
await sleep(300);
await shot2(phone, '07-phone-start');
await phone.tap('#btn-start');
await sleep(900);
await shot2(phone, '08-phone-hud');
report.states.phone_idle = await phone.evaluate(() => window.__talabatak.state());

const gasBox = await phone.evaluate(() => {
  const b = document.querySelector('[data-act="gas"]').getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
});
const client = await phone.createCDPSession();
await client.send('Input.dispatchTouchEvent', {
  type: 'touchStart',
  touchPoints: [{ x: gasBox.x, y: gasBox.y, radiusX: 12, radiusY: 12, force: 1 }],
});
await sleep(2400);
report.states.phone_driving = await phone.evaluate(() => window.__talabatak.state());
await shot2(phone, '09-phone-driving');
await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await sleep(300);

async function shot2(p, name) {
  const path = `${OUT}/${name}.png`;
  await p.screenshot({ path });
  report.shots.push(path);
}

// ---------- phone landscape ----------
const land = await browser.newPage();
land.on('pageerror', (e) => report.errors.push('landscape pageerror: ' + e.message));
await land.setViewport({ width: 915, height: 412, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await land.goto(URL, { waitUntil: 'networkidle0', timeout: 45000 });
await land.waitForSelector('#btn-start', { visible: true });
await sleep(300);
await shot2(land, '10-landscape-start');
await land.tap('#btn-start');
await sleep(700);
await shot2(land, '11-landscape-hud');
const lb = await land.evaluate(() => {
  const g = document.querySelector('[data-act="gas"]').getBoundingClientRect();
  const l = document.querySelector('[data-act="left"]').getBoundingClientRect();
  return {
    gas: { x: g.x + g.width / 2, y: g.y + g.height / 2 },
    left: { x: l.x + l.width / 2, y: l.y + l.height / 2 },
  };
});
const lc = await land.createCDPSession();
await lc.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lb.gas.x, y: lb.gas.y, force: 1 }] });
await sleep(1800);
await lc.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lb.gas.x, y: lb.gas.y, force: 1 }, { x: lb.left.x, y: lb.left.y, force: 1 }] });
await sleep(900);
report.states.landscape_driving = await land.evaluate(() => window.__talabatak.state());
await shot2(land, '12-landscape-driving');
await lc.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

// ---------- output ----------
console.log(JSON.stringify(report, null, 2));
await browser.close();
