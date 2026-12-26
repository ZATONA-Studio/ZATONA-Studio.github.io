import * as THREE from 'three';
import type { LevelSpec } from '../data/levels';
import { WORLD } from '../data/tuning';
import { makeRng, range } from '../core/rng';

export interface BoxCollider {
  x: number;
  z: number;
  hx: number;
  hz: number;
  rot: number;
}

export interface SurfacePatch {
  x: number;
  z: number;
  hx: number;
  hz: number;
  kind: 'bump' | 'pothole';
}

const BUILDING_COLORS = [0xe4b98a, 0xd9a26a, 0xcf8f6a, 0xe9d5b0, 0xa9c6b5, 0xc3b2cc, 0xf0c9a0, 0xd7b48f];
const SIGN_COLORS = [0xe4572e, 0x2ec4b6, 0xf4c04f, 0x4f9d69, 0x3f7fb5, 0xd94f4f];

function lambert(color: number): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color, flatShading: true });
}

function instanced(geometry: THREE.BufferGeometry, material: THREE.Material, count: number): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * الشارع: أسفلت ورصيف وعمارات ونخل وعربيات واقفة وعقبات.
 * كل حاجة متكررة بتتبني InstancedMesh عشان عدد الـ draw calls يفضل صغير.
 */
export class World {
  readonly group = new THREE.Group();
  readonly colliders: BoxCollider[] = [];
  readonly patches: SurfacePatch[] = [];
  readonly roadHalf: number;
  readonly length: number;
  readonly endZ: number;

  private readonly dummy = new THREE.Object3D();

  constructor(readonly level: LevelSpec) {
    this.roadHalf = level.roadWidth / 2;
    this.length = level.length;
    this.endZ = -(level.length + 4);

    this.buildGround();
    this.buildRoad();
    this.buildBuildings();
    this.buildPalmsAndLamps();
    this.buildObstacles();
    this.buildEndBarrier();
    this.buildSkyline();
  }

  isOnRoad(x: number, z: number): boolean {
    return Math.abs(x) <= this.roadHalf + 0.25 && z < WORLD.startZ + 4 && z > this.endZ;
  }

  distanceFrom(z: number): number {
    return Math.max(0, WORLD.startZ - z);
  }

  private buildGround(): void {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(420, this.length + 320, 1, 1),
      lambert(0xd9c6a3),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -this.length / 2;
    ground.position.y = -0.02;
    this.group.add(ground);
  }

  private buildRoad(): void {
    const roadLength = this.length + 60;
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(this.level.roadWidth, roadLength, 1, 1),
      lambert(0x3b4048),
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -this.length / 2 + 12);
    this.group.add(road);

    // رصيفين
    const sidewalkMat = lambert(0xcdc0aa);
    for (const side of [-1, 1]) {
      const sidewalk = new THREE.Mesh(
        new THREE.BoxGeometry(this.level.sidewalkWidth, 0.22, roadLength),
        sidewalkMat,
      );
      sidewalk.position.set(
        side * (this.roadHalf + this.level.sidewalkWidth / 2),
        0.11,
        -this.length / 2 + 12,
      );
      this.group.add(sidewalk);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, roadLength), lambert(0xe6e0d2));
      curb.position.set(side * (this.roadHalf + 0.09), 0.13, -this.length / 2 + 12);
      this.group.add(curb);
    }

    // الخط المتقطع في النص
    const dashCount = Math.floor(roadLength / 7);
    const dashes = instanced(new THREE.BoxGeometry(0.18, 0.02, 3), lambert(0xf2f2ee), dashCount);
    for (let i = 0; i < dashCount; i += 1) {
      this.dummy.position.set(0, 0.012, 14 - i * 7);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      dashes.setMatrixAt(i, this.dummy.matrix);
    }
    this.group.add(dashes);

    // خطين على الجانبين
    for (const side of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, roadLength), lambert(0xe8e4d8));
      edge.position.set(side * (this.roadHalf - 0.45), 0.012, -this.length / 2 + 12);
      this.group.add(edge);
    }
  }

  private buildBuildings(): void {
    const rng = makeRng(this.level.seed + 7);
    const buildings: { x: number; z: number; w: number; h: number; d: number; color: number }[] = [];
    const windows: { x: number; y: number; z: number }[] = [];
    const signs: { x: number; y: number; z: number; w: number; h: number; d: number; color: number }[] = [];

    for (const side of [-1, 1]) {
      let z = 22;
      while (z > -(this.length + 20)) {
        const depth = range(rng, 8, 15);
        const height = range(rng, 6.5, 18);
        const width = range(rng, 7, 13);
        const color = BUILDING_COLORS[Math.floor(rng() * BUILDING_COLORS.length)] as number;
        const x = side * (this.roadHalf + this.level.sidewalkWidth + width / 2);
        buildings.push({ x, z: z - depth / 2, w: width, h: height, d: depth, color });
        // جدار العمارة: يمنع إن اللاعب يعدي من جوه المباني
        this.colliders.push({ x, z: z - depth / 2, hx: width / 2, hz: depth / 2, rot: 0 });

        // شبابيك على الواجهة اللي ناحية الشارع
        const facadeX = side * (this.roadHalf + this.level.sidewalkWidth + 0.05);
        for (let fy = 4.2; fy < height - 1.4; fy += 3.4) {
          for (let fz = z - depth + 2.0; fz < z - 1.6; fz += 3.0) {
            windows.push({ x: facadeX, y: fy, z: fz });
          }
        }

        // لافتة محل على الأرض
        if (rng() > 0.45) {
          signs.push({
            x: side * (this.roadHalf + this.level.sidewalkWidth - 0.35),
            y: 3.0,
            z: z - depth / 2,
            w: 0.5,
            h: 1.0,
            d: Math.min(depth - 2, range(rng, 3, 6)),
            color: SIGN_COLORS[Math.floor(rng() * SIGN_COLORS.length)] as number,
          });
        }

        z -= depth + range(rng, 1.2, 3.5);
      }
    }

    const bodyMesh = instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), buildings.length);
    buildings.forEach((b, i) => {
      this.dummy.position.set(b.x, b.h / 2, b.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(b.w, b.h, b.d);
      this.dummy.updateMatrix();
      bodyMesh.setMatrixAt(i, this.dummy.matrix);
      bodyMesh.setColorAt(i, new THREE.Color(b.color));
    });
    bodyMesh.instanceColor!.needsUpdate = true;
    this.group.add(bodyMesh);

    const winMesh = instanced(new THREE.BoxGeometry(0.09, 0.95, 1.15), lambert(0x35455c), windows.length);
    windows.forEach((w, i) => {
      this.dummy.position.set(w.x, w.y, w.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      winMesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.group.add(winMesh);

    const signMesh = instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), signs.length);
    signs.forEach((s, i) => {
      this.dummy.position.set(s.x, s.y, s.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(s.w, s.h, s.d);
      this.dummy.updateMatrix();
      signMesh.setMatrixAt(i, this.dummy.matrix);
      signMesh.setColorAt(i, new THREE.Color(s.color));
    });
    signMesh.instanceColor!.needsUpdate = true;
    this.group.add(signMesh);

    // عمارات بعيدة في الخلفية عشان الأفق ميبقاش فاضي
    const far: { x: number; z: number; w: number; h: number; d: number; color: number }[] = [];
    for (let i = 0; i < 60; i += 1) {
      const side = rng() > 0.5 ? 1 : -1;
      far.push({
        x: side * range(rng, 30, 90),
        z: -range(rng, 0, this.length + 40),
        w: range(rng, 8, 20),
        h: range(rng, 8, 26),
        d: range(rng, 8, 20),
        color: BUILDING_COLORS[Math.floor(rng() * BUILDING_COLORS.length)] as number,
      });
    }
    const farMesh = instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), far.length);
    far.forEach((b, i) => {
      this.dummy.position.set(b.x, b.h / 2, b.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(b.w, b.h, b.d);
      this.dummy.updateMatrix();
      farMesh.setMatrixAt(i, this.dummy.matrix);
      farMesh.setColorAt(i, new THREE.Color(b.color).multiplyScalar(0.92));
    });
    farMesh.instanceColor!.needsUpdate = true;
    this.group.add(farMesh);
  }

  private buildPalmsAndLamps(): void {
    const rng = makeRng(this.level.seed + 21);
    const palms: { x: number; z: number; s: number }[] = [];
    const lamps: { x: number; z: number; side: number }[] = [];

    for (let z = 6; z > -(this.length + 10); z -= range(rng, 24, 40)) {
      const side = rng() > 0.5 ? 1 : -1;
      palms.push({
        x: side * (this.roadHalf + this.level.sidewalkWidth - 0.9),
        z,
        s: range(rng, 0.85, 1.25),
      });
    }

    for (let z = -4; z > -(this.length + 10); z -= 38) {
      const side = (Math.floor(-z / 38) % 2 === 0 ? 1 : -1) as number;
      lamps.push({ x: side * (this.roadHalf + 0.6), z, side });
    }

    const trunk = instanced(new THREE.CylinderGeometry(0.16, 0.24, 4.4, 6), lambert(0x8a6a4a), palms.length);
    const fronds = instanced(new THREE.ConeGeometry(1.5, 1.6, 7), lambert(0x3f8f4f), palms.length);
    palms.forEach((p, i) => {
      this.dummy.position.set(p.x, 2.2 * p.s, p.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(p.s, p.s, p.s);
      this.dummy.updateMatrix();
      trunk.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(p.x, 4.7 * p.s, p.z);
      this.dummy.rotation.set(0, i * 0.7, 0);
      this.dummy.updateMatrix();
      fronds.setMatrixAt(i, this.dummy.matrix);
    });
    this.group.add(trunk, fronds);

    const pole = instanced(new THREE.CylinderGeometry(0.075, 0.09, 5.4, 6), lambert(0x6d7683), lamps.length);
    const head = instanced(new THREE.BoxGeometry(0.55, 0.16, 0.32), new THREE.MeshLambertMaterial({ color: 0xffe6a8 }), lamps.length);
    lamps.forEach((l, i) => {
      this.dummy.position.set(l.x, 2.7, l.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      pole.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(l.x - l.side * 0.35, 5.4, l.z);
      this.dummy.updateMatrix();
      head.setMatrixAt(i, this.dummy.matrix);

      this.colliders.push({ x: l.x, z: l.z, hx: 0.16, hz: 0.16, rot: 0 });
    });
    this.group.add(pole, head);
  }

  private buildObstacles(): void {
    const cars = this.level.obstacles.filter((o) => o.kind === 'car');
    const bins = this.level.obstacles.filter((o) => o.kind === 'bin');
    const crates = this.level.obstacles.filter((o) => o.kind === 'crate');
    const cones = this.level.obstacles.filter((o) => o.kind === 'cone');

    // عربيات واقفة
    const carBody = instanced(new THREE.BoxGeometry(1.85, 0.62, 4.1), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), cars.length);
    const carCabin = instanced(new THREE.BoxGeometry(1.62, 0.52, 2.0), lambert(0x2b3440), cars.length);
    cars.forEach((c, i) => {
      this.dummy.position.set(c.x, 0.52, c.z);
      this.dummy.rotation.set(0, c.rot, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      carBody.setMatrixAt(i, this.dummy.matrix);
      carBody.setColorAt(i, new THREE.Color(c.color ?? 0xcccccc));

      this.dummy.position.set(c.x, 1.02, c.z);
      this.dummy.updateMatrix();
      carCabin.setMatrixAt(i, this.dummy.matrix);

      this.colliders.push({ x: c.x, z: c.z, hx: 1.0, hz: 2.1, rot: c.rot });
    });
    carBody.instanceColor!.needsUpdate = true;
    this.group.add(carBody, carCabin);

    // صناديق قمامة
    const binMesh = instanced(new THREE.CylinderGeometry(0.36, 0.32, 0.95, 8), lambert(0x2f7d4f), bins.length);
    bins.forEach((b, i) => {
      this.dummy.position.set(b.x, 0.48, b.z);
      this.dummy.rotation.set(0, b.rot, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      binMesh.setMatrixAt(i, this.dummy.matrix);
      this.colliders.push({ x: b.x, z: b.z, hx: 0.4, hz: 0.4, rot: 0 });
    });
    this.group.add(binMesh);

    // صناديق خشب
    const crateMesh = instanced(new THREE.BoxGeometry(0.8, 0.8, 0.8), lambert(0xc08b52), crates.length);
    crates.forEach((c, i) => {
      this.dummy.position.set(c.x, 0.4, c.z);
      this.dummy.rotation.set(0, c.rot, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      crateMesh.setMatrixAt(i, this.dummy.matrix);
      this.colliders.push({ x: c.x, z: c.z, hx: 0.45, hz: 0.45, rot: c.rot });
    });
    this.group.add(crateMesh);

    // أقماع
    const coneMesh = instanced(new THREE.ConeGeometry(0.26, 0.6, 8), lambert(0xff6b35), cones.length);
    cones.forEach((c, i) => {
      this.dummy.position.set(c.x, 0.3, c.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      coneMesh.setMatrixAt(i, this.dummy.matrix);
      this.colliders.push({ x: c.x, z: c.z, hx: 0.26, hz: 0.26, rot: 0 });
    });
    this.group.add(coneMesh);

    // مطبات
    const bumps = this.level.obstacles.filter((o) => o.kind === 'bump');
    const bumpMesh = instanced(new THREE.BoxGeometry(5.6, 0.14, 0.9), lambert(0xf4c04f), bumps.length);
    const bumpStripe = instanced(new THREE.BoxGeometry(5.62, 0.15, 0.18), lambert(0x23272b), bumps.length * 3);
    bumps.forEach((b, i) => {
      this.dummy.position.set(b.x, 0.07, b.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      bumpMesh.setMatrixAt(i, this.dummy.matrix);
      for (let s = 0; s < 3; s += 1) {
        this.dummy.position.set(b.x, 0.08, b.z - 0.28 + s * 0.28);
        this.dummy.updateMatrix();
        bumpStripe.setMatrixAt(i * 3 + s, this.dummy.matrix);
      }
      this.patches.push({ x: b.x, z: b.z, hx: 2.8, hz: 0.6, kind: 'bump' });
    });
    this.group.add(bumpMesh, bumpStripe);

    // حفر
    const holes = this.level.obstacles.filter((o) => o.kind === 'pothole');
    const holeMesh = instanced(new THREE.CircleGeometry(0.85, 10), lambert(0x24272c), holes.length);
    holes.forEach((h, i) => {
      this.dummy.position.set(h.x, 0.008, h.z);
      this.dummy.rotation.set(-Math.PI / 2, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      holeMesh.setMatrixAt(i, this.dummy.matrix);
      this.patches.push({ x: h.x, z: h.z, hx: 0.9, hz: 0.9, kind: 'pothole' });
    });
    this.group.add(holeMesh);
  }

  private buildEndBarrier(): void {
    const z = this.endZ;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(this.level.roadWidth + 6, 4.2, 1.2), lambert(0x8d99a6));
    wall.position.set(0, 2.1, z);
    this.group.add(wall);

    const banner = new THREE.Mesh(new THREE.BoxGeometry(this.level.roadWidth, 1.2, 0.3), lambert(0x2ec4b6));
    banner.position.set(0, 3.2, z + 0.8);
    this.group.add(banner);

    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 5.4, 1.0), lambert(0xe4b98a));
      pillar.position.set(side * (this.roadHalf + 0.6), 2.7, z + 0.6);
      this.group.add(pillar);
    }

    this.colliders.push({ x: 0, z: z + 0.2, hx: this.roadHalf + 3, hz: 0.9, rot: 0 });
  }

  private buildSkyline(): void {
    // تلال بعيدة بلون باهت عشان الأفق
    const hills = new THREE.Group();
    const rng = makeRng(this.level.seed + 99);
    for (let i = 0; i < 14; i += 1) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(range(rng, 30, 70), range(rng, 20, 55), 5),
        lambert(0xc9bda6),
      );
      cone.position.set(range(rng, -260, 260), 0, -this.length - range(rng, 30, 220));
      hills.add(cone);
    }
    this.group.add(hills);
  }
}
