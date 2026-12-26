import * as THREE from 'three';
import { CAMERA, BIKE } from '../data/tuning';
import type { Bike } from './Bike';

/** كاميرا مطاردة من ورا الموتوسيكل بتموّه ناعم وبتوسّع الـ FOV مع السرعة. */
export class ChaseCamera {
  readonly camera: THREE.PerspectiveCamera;

  private readonly desired = new THREE.Vector3();
  private readonly lookTarget = new THREE.Vector3();
  private readonly currentLook = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private currentFov = CAMERA.fovBase;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(CAMERA.fovBase, aspect, 0.1, 700);
    this.camera.position.set(0, CAMERA.height, 12);
    this.currentLook.set(0, CAMERA.lookHeight, 0);
    this.camera.lookAt(this.currentLook);
  }

  reset(bike: Bike): void {
    this.place(bike, 0, 1);
  }

  update(dt: number, bike: Bike): void {
    this.place(bike, dt, 1 - Math.exp(-CAMERA.followLambda * dt));
  }

  private place(bike: Bike, dt: number, follow: number): void {
    const sin = Math.sin(bike.yaw);
    const cos = Math.cos(bike.yaw);

    // على الشاشات الطويلة (موبايل بالطول) نبعد الكاميرا شوية عشان الموتوسيكل ميلزقش
    const narrow = this.camera.aspect < 1 ? 1 + (1 - this.camera.aspect) * 0.45 : 1;
    const dist = CAMERA.distance * narrow;
    this.offset.set(sin * dist, CAMERA.height * (narrow > 1 ? 1.06 : 1), cos * dist);
    this.desired.copy(bike.position).add(this.offset);
    this.desired.y = CAMERA.height + Math.max(0, bike.jolt * 0.05);

    if (dt <= 0) {
      this.camera.position.copy(this.desired);
    } else {
      this.camera.position.lerp(this.desired, follow);
    }

    // اهتزاز بعد الخبطة
    if (bike.shake > 0.01) {
      const s = bike.shake * bike.shake * 0.32;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
      this.camera.position.z += (Math.random() - 0.5) * s;
    }

    const fwdX = -sin;
    const fwdZ = -cos;
    this.lookTarget.set(
      bike.position.x + fwdX * CAMERA.lookAhead,
      CAMERA.lookHeight,
      bike.position.z + fwdZ * CAMERA.lookAhead,
    );
    const lookLambda = dt <= 0 ? 1 : 1 - Math.exp(-CAMERA.lookLambda * dt);
    this.currentLook.lerp(this.lookTarget, lookLambda);
    this.camera.lookAt(this.currentLook);

    const speedRatio = Math.min(1, Math.abs(bike.speed) / BIKE.maxSpeed);
    const targetFov = CAMERA.fovBase + CAMERA.fovSpeedGain * speedRatio;
    if (Math.abs(targetFov - this.currentFov) > 0.05) {
      this.currentFov += (targetFov - this.currentFov) * Math.min(1, dt * 4 || 1);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
