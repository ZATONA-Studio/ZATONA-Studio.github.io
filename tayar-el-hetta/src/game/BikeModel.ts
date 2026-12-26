import * as THREE from 'three';

export interface BikeModel {
  group: THREE.Group;
  frontWheel: THREE.Mesh;
  rearWheel: THREE.Mesh;
  /** محور التوجيه الأمامي (بيلف مع الدركسيون) */
  steerPivot: THREE.Group;
  rider: THREE.Group;
}

const UP = new THREE.Vector3(0, 1, 0);

function mat(color: number): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color, flatShading: true });
}

function box(w: number, h: number, d: number, material: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

/** أسطوانة بين نقطتين — للأرجل والإيدين. */
function limb(from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, 6);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
  return mesh;
}

function makeWheel(radius: number, width: number): THREE.Mesh {
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 12, 1);
  tireGeo.rotateZ(Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, mat(0x1d2126));
  const rimGeo = new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width * 1.06, 8, 1);
  rimGeo.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, mat(0xb8c0c8));
  tire.add(rim);
  return tire;
}

/**
 * موتوسيكل Low Poly مبني من مكعبات وأسطوانات — أصول أصلية بكود، مفيش أي علامة تجارية.
 * الموتوسيكل بيتقدم ناحية -Z.
 */
export function buildBikeModel(): BikeModel {
  const group = new THREE.Group();

  const bodyMat = mat(0xf2683a);
  const darkMat = mat(0x23272b);
  const metalMat = mat(0x8f98a3);
  const jacketMat = mat(0x2ec4b6);
  const skinMat = mat(0xd9a066);
  const helmetMat = mat(0xf4f7fb);
  const cargoMat = mat(0xf4c04f);

  const chassis = box(0.3, 0.26, 1.15, darkMat);
  chassis.position.set(0, 0.58, 0);
  group.add(chassis);

  const engine = box(0.34, 0.26, 0.36, mat(0x3a4149));
  engine.position.set(0, 0.5, 0.02);
  group.add(engine);

  const tank = box(0.4, 0.26, 0.5, bodyMat);
  tank.position.set(0, 0.82, -0.16);
  group.add(tank);

  const sidePanel = box(0.36, 0.2, 0.36, bodyMat);
  sidePanel.position.set(0, 0.68, 0.26);
  group.add(sidePanel);

  const seat = box(0.28, 0.12, 0.5, darkMat);
  seat.position.set(0, 0.9, 0.32);
  group.add(seat);

  const tail = box(0.24, 0.14, 0.26, bodyMat);
  tail.position.set(0, 0.92, 0.66);
  group.add(tail);

  // حامل خلفي + شنطة التوصيل عليه (واطية عشان الراكب يبان من الكاميرا)
  const rack = box(0.32, 0.04, 0.34, metalMat);
  rack.position.set(0, 0.9, 0.74);
  group.add(rack);

  const cargo = box(0.44, 0.32, 0.36, cargoMat);
  cargo.position.set(0, 1.08, 0.78);
  group.add(cargo);

  const lid = box(0.46, 0.05, 0.38, mat(0xe0a83c));
  lid.position.set(0, 1.26, 0.78);
  group.add(lid);

  const strap = box(0.46, 0.04, 0.05, darkMat);
  strap.position.set(0, 1.12, 0.62);
  group.add(strap);

  const tailLight = box(0.16, 0.08, 0.05, new THREE.MeshBasicMaterial({ color: 0xff4d3d }));
  tailLight.position.set(0, 1.08, 0.97);
  group.add(tailLight);

  const rearFender = box(0.3, 0.05, 0.46, bodyMat);
  rearFender.position.set(0, 0.74, 0.7);
  group.add(rearFender);

  const headlight = box(0.2, 0.16, 0.09, new THREE.MeshBasicMaterial({ color: 0xfff2c4 }));
  headlight.position.set(0, 0.9, -0.72);
  group.add(headlight);

  const fender = box(0.22, 0.05, 0.44, bodyMat);
  fender.position.set(0, 0.76, -0.62);
  group.add(fender);

  const steerPivot = new THREE.Group();
  steerPivot.position.set(0, 0.72, -0.5);
  group.add(steerPivot);

  const forkGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.6, 6);
  for (const sx of [-0.12, 0.12]) {
    const fork = new THREE.Mesh(forkGeo, metalMat);
    fork.position.set(sx, -0.28, -0.02);
    fork.rotation.x = 0.2;
    steerPivot.add(fork);
  }

  const barGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.62, 6);
  barGeo.rotateZ(Math.PI / 2);
  const bar = new THREE.Mesh(barGeo, darkMat);
  bar.position.set(0, 0.06, 0.02);
  steerPivot.add(bar);

  for (const sx of [-0.3, 0.3]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 4), metalMat);
    stalk.position.set(sx, 0.14, 0.02);
    steerPivot.add(stalk);
    const glass = box(0.1, 0.07, 0.02, mat(0x35455c));
    glass.position.set(sx, 0.23, 0.02);
    steerPivot.add(glass);
  }

  const frontWheel = makeWheel(0.33, 0.18);
  frontWheel.position.set(0, -0.39, -0.1);
  steerPivot.add(frontWheel);

  const rearWheel = makeWheel(0.33, 0.22);
  rearWheel.position.set(0, 0.33, 0.62);
  group.add(rearWheel);

  const rider = new THREE.Group();

  const torso = box(0.4, 0.5, 0.28, jacketMat);
  torso.position.set(0, 1.24, 0.12);
  torso.rotation.x = -0.2;
  rider.add(torso);

  const shoulders = box(0.46, 0.14, 0.26, jacketMat);
  shoulders.position.set(0, 1.44, 0.02);
  rider.add(shoulders);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), helmetMat);
  head.position.set(0, 1.6, -0.02);
  rider.add(head);

  const visor = box(0.24, 0.09, 0.05, darkMat);
  visor.position.set(0, 1.58, -0.15);
  rider.add(visor);

  for (const sx of [-1, 1]) {
    rider.add(
      limb(
        new THREE.Vector3(sx * 0.21, 1.42, 0.02),
        new THREE.Vector3(sx * 0.27, 1.12, -0.46),
        0.055,
        jacketMat,
      ),
    );
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), skinMat);
    hand.position.set(sx * 0.27, 1.1, -0.48);
    rider.add(hand);
  }

  for (const sx of [-1, 1]) {
    rider.add(
      limb(
        new THREE.Vector3(sx * 0.17, 1.02, 0.16),
        new THREE.Vector3(sx * 0.21, 0.68, 0.42),
        0.07,
        darkMat,
      ),
    );
    rider.add(
      limb(
        new THREE.Vector3(sx * 0.21, 0.68, 0.42),
        new THREE.Vector3(sx * 0.22, 0.46, 0.5),
        0.06,
        darkMat,
      ),
    );
  }

  group.add(rider);
  group.scale.setScalar(1.1);

  return { group, frontWheel, rearWheel, steerPivot, rider };
}
