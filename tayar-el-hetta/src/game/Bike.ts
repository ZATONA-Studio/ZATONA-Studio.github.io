import * as THREE from 'three';
import { BIKE, WORLD } from '../data/tuning';
import type { Input } from '../core/Input';
import type { World } from './World';
import { buildBikeModel, type BikeModel } from './BikeModel';

const FORWARD = new THREE.Vector3();

/** حالة الموتوسيكل الفيزيائية + الشكل. */
export class Bike {
  readonly group = new THREE.Group();
  readonly position = new THREE.Vector3(0, 0, WORLD.startZ);
  yaw = 0;
  speed = 0;
  lean = 0;
  /** اهتزاز الكاميرا المطلوب (0..1) بعد خبطة */
  shake = 0;
  /** آخر خبطة كانت قوية — الـ HUD بيستخدمها */
  crashed = false;
  /** إزاحة الخضّة الرأسية (بتستخدمها الكاميرا) */
  jolt = 0;

  private readonly tilt = new THREE.Group();
  private readonly model: BikeModel;
  private spin = 0;
  private joltVel = 0;

  constructor(scene: THREE.Scene) {
    this.model = buildBikeModel();
    this.tilt.add(this.model.group);
    this.group.add(this.tilt);

    // ظل بسيط تحت الموتوسيكل (أرخص من ظلال حقيقية وبيدي نفس الإحساس)
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.015;
    this.group.add(shadow);

    scene.add(this.group);
    this.syncTransform();
  }

  get speedKmh(): number {
    return Math.abs(this.speed) * 3.6;
  }

  get forward(): THREE.Vector3 {
    return FORWARD.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  reset(): void {
    this.position.set(0, 0, WORLD.startZ);
    this.yaw = 0;
    this.speed = 0;
    this.lean = 0;
    this.shake = 0;
    this.crashed = false;
    this.jolt = 0;
    this.joltVel = 0;
    this.syncTransform();
  }

  update(dt: number, input: Input, world: World): void {
    const onRoad = world.isOnRoad(this.position.x, this.position.z);
    const speedAbs = Math.abs(this.speed);
    let accel = 0;

    if (input.throttle > 0.01) {
      const headroom = Math.max(0, 1 - speedAbs / BIKE.maxSpeed);
      accel += input.throttle * BIKE.engineAccel * (0.35 + 0.65 * headroom);
    }

    if (input.brake > 0.01) {
      if (this.speed > 0.5) {
        accel -= input.brake * BIKE.brakeDecel;
      } else {
        accel -= input.brake * BIKE.reverseAccel;
      }
    }

    accel -= this.speed * BIKE.rollingDrag;
    accel -= Math.sign(this.speed) * BIKE.airDrag * this.speed * this.speed;
    if (!onRoad) accel -= this.speed * BIKE.offroadDrag;

    this.speed += accel * dt;
    const maxFwd = onRoad ? BIKE.maxSpeed : BIKE.offroadMaxSpeed;
    if (this.speed > maxFwd) this.speed = maxFwd;
    if (this.speed < -BIKE.maxReverse) this.speed = -BIKE.maxReverse;
    if (Math.abs(this.speed) < 0.03 && input.throttle < 0.01) this.speed = 0;

    // الدركسيون: مفيش دوران والموتوسيكل واقف، والدوران بيوسّع مع السرعة
    const grip = Math.min(1, speedAbs / 2.6);
    const highSpeed = 1 - BIKE.steerFalloff * Math.min(1, speedAbs / BIKE.maxSpeed);
    const turnLeftRate = -input.steer * BIKE.maxSteerRate * grip * highSpeed;
    const dir = this.speed >= 0 ? 1 : -1;
    this.yaw += turnLeftRate * dt * dir;

    // الدوران بياكل من السرعة شوية (إحساس وزن)
    this.speed -= Math.abs(turnLeftRate) * speedAbs * 0.12 * dt * dir;

    const fwd = this.forward;
    this.position.x += fwd.x * this.speed * dt;
    this.position.z += fwd.z * this.speed * dt;

    this.resolveCollisions(world);
    this.resolveSurface(world, dt);

    const leanTarget = (turnLeftRate / BIKE.maxSteerRate) * BIKE.leanMax * grip;
    this.lean += (leanTarget - this.lean) * (1 - Math.exp(-BIKE.leanResponse * dt));

    // نابض بسيط لخضّة المطبات
    this.jolt += this.joltVel * dt;
    this.joltVel += (-this.jolt * 55 - this.joltVel * 9) * dt;

    this.shake = Math.max(0, this.shake - dt * 2.2);
    if (this.shake <= 0) this.crashed = false;

    this.spin += (this.speed / 0.33) * dt;
    this.syncTransform(input);
  }

  private resolveCollisions(world: World): void {
    const r = BIKE.bodyRadius;

    for (const c of world.colliders) {
      const dx = this.position.x - c.x;
      const dz = this.position.z - c.z;
      if (Math.abs(dx) > c.hx + r + 1 || Math.abs(dz) > c.hz + r + 1) continue;

      const cos = Math.cos(c.rot);
      const sin = Math.sin(c.rot);
      // تحويل لمساحة الصندوق
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const cx = Math.max(-c.hx, Math.min(c.hx, lx));
      const cz = Math.max(-c.hz, Math.min(c.hz, lz));
      let nx = lx - cx;
      let nz = lz - cz;
      let dist = Math.hypot(nx, nz);

      if (dist >= r) continue;

      if (dist < 1e-4) {
        // الموتوسيكل جوّه الصندوق: نخرجه من أقرب وش
        const px = c.hx - Math.abs(lx);
        const pz = c.hz - Math.abs(lz);
        if (px < pz) {
          nx = Math.sign(lx) || 1;
          nz = 0;
          dist = 0.0001;
        } else {
          nx = 0;
          nz = Math.sign(lz) || 1;
          dist = 0.0001;
        }
      }

      const inv = 1 / dist;
      const ux = nx * inv;
      const uz = nz * inv;
      const push = r - Math.min(dist, r);

      // رجوع للمساحة العالمية
      const wx = ux * cos + uz * sin;
      const wz = -ux * sin + uz * cos;
      this.position.x += wx * push;
      this.position.z += wz * push;

      if (Math.abs(this.speed) > 3.5) {
        this.shake = 1;
        this.crashed = true;
      }
      this.speed *= BIKE.crashSpeedKeep;
    }

    // حدود الخريطة الجانبية
    if (this.position.x > WORLD.sideLimit) {
      this.position.x = WORLD.sideLimit;
      this.speed *= 0.2;
    } else if (this.position.x < -WORLD.sideLimit) {
      this.position.x = -WORLD.sideLimit;
      this.speed *= 0.2;
    }
    if (this.position.z > WORLD.startZ + 6) {
      this.position.z = WORLD.startZ + 6;
      this.speed *= 0.3;
    }
    if (this.position.z < world.endZ + 1.4) {
      this.position.z = world.endZ + 1.4;
      this.speed *= 0.2;
    }
  }

  private resolveSurface(world: World, dt: number): void {
    for (const p of world.patches) {
      if (Math.abs(this.position.x - p.x) > p.hx || Math.abs(this.position.z - p.z) > p.hz) continue;
      const speedAbs = Math.abs(this.speed);
      if (p.kind === 'bump') {
        if (speedAbs > 2) {
          this.joltVel = Math.min(2.4, this.joltVel + speedAbs * 0.09);
          this.speed *= 1 - 0.9 * dt;
          this.shake = Math.max(this.shake, 0.25);
        }
      } else if (speedAbs > 3) {
        this.joltVel = Math.min(3.2, this.joltVel + speedAbs * 0.13);
        this.speed *= 1 - 2.2 * dt;
        this.shake = Math.max(this.shake, 0.5);
      }
    }
  }

  private syncTransform(input?: Input): void {
    const rumble = Math.sin(this.spin * 3) * 0.004 * Math.min(1, Math.abs(this.speed) / 6);
    this.group.position.set(this.position.x, Math.max(-0.06, this.jolt * 0.06) + rumble, this.position.z);
    this.group.rotation.y = this.yaw;
    this.tilt.rotation.z = this.lean;
    this.model.frontWheel.rotation.x = this.spin;
    this.model.rearWheel.rotation.x = this.spin;
    if (input) {
      this.model.steerPivot.rotation.y = -input.steer * 0.28;
      this.model.rider.rotation.z = this.lean * 0.25;
    }
  }
}
