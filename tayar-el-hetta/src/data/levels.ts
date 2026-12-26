import { makeRng, range } from '../core/rng';

export type ObstacleKind = 'car' | 'bin' | 'crate' | 'cone' | 'pothole' | 'bump';

export interface ObstacleSpec {
  kind: ObstacleKind;
  /** الإحداثي العرضي */
  x: number;
  /** الإحداثي الطولي */
  z: number;
  /** دوران حول المحور الرأسي */
  rot: number;
  /** لون اختياري (للعناصر الملوّنة) */
  color?: number;
}

export interface LevelSpec {
  id: number;
  name: string;
  subtitle: string;
  /** عرض الأسفلت بالمتر */
  roadWidth: number;
  /** طول الشارع بالمتر */
  length: number;
  /** عرض الرصيف */
  sidewalkWidth: number;
  /** بذرة توليد الشارع */
  seed: number;
  obstacles: ObstacleSpec[];
}

const CAR_COLORS = [0xd94f4f, 0x3f7fb5, 0xe8e2d4, 0x4f9d69, 0xf0b429, 0x8c6bb1, 0x2f3b4a];

function buildObstacles(seed: number, length: number, roadHalf: number): ObstacleSpec[] {
  const rng = makeRng(seed);
  const list: ObstacleSpec[] = [];

  // عربيات واقفة على الجانبين (بعضها بياخد جزء من الحارة)
  for (let z = -25; z > -length + 30; z -= range(rng, 34, 58)) {
    const side = rng() > 0.5 ? 1 : -1;
    const bite = rng() > 0.55 ? 1.9 : 3.4; // قد إيه العربية داخلة في الطريق
    list.push({
      kind: 'car',
      x: side * (roadHalf - bite),
      z,
      rot: side > 0 ? 0 : Math.PI,
      color: CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)] as number,
    });
  }

  // مطبات
  for (let z = -40; z > -length + 40; z -= range(rng, 70, 110)) {
    list.push({ kind: 'bump', x: range(rng, -1.5, 1.5), z, rot: 0 });
  }

  // حفر
  for (let z = -55; z > -length + 40; z -= range(rng, 45, 80)) {
    list.push({ kind: 'pothole', x: range(rng, -roadHalf + 1.6, roadHalf - 1.6), z, rot: 0 });
  }

  // صناديق وقمامة وأقماع
  for (let z = -30; z > -length + 30; z -= range(rng, 40, 75)) {
    const kind = rng() > 0.5 ? 'crate' : 'bin';
    const side = rng() > 0.5 ? 1 : -1;
    list.push({ kind, x: side * range(rng, 1.2, roadHalf - 1.2), z, rot: range(rng, 0, Math.PI) });
  }

  for (let z = -60; z > -length + 30; z -= range(rng, 55, 95)) {
    list.push({ kind: 'cone', x: range(rng, -roadHalf + 1, roadHalf - 1), z, rot: 0 });
  }

  return list.sort((a, b) => b.z - a.z);
}

const L1_LENGTH = 620;
const L1_ROAD_WIDTH = 12;

export const LEVEL_1: LevelSpec = {
  id: 1,
  name: 'المرحلة الأولى',
  subtitle: 'شارع الحي — تدريب',
  roadWidth: L1_ROAD_WIDTH,
  length: L1_LENGTH,
  sidewalkWidth: 2.6,
  seed: 20261226,
  obstacles: buildObstacles(20261226, L1_LENGTH, L1_ROAD_WIDTH / 2),
};

export const LEVELS: LevelSpec[] = [LEVEL_1];
