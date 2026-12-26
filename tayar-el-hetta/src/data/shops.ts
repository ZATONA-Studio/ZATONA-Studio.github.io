/**
 * بيانات المحلات — جاهزة للمرحلة الثالثة (المدينة والمحلات الخمسة).
 * المرحلة الأولى مش بتستخدمها في اللعب، بس موجودة هنا عشان البيانات تفضل منفصلة عن الكود.
 */
export interface ShopSpec {
  id: string;
  name: string;
  /** التحدي الخاص بالمحل */
  challenge: string;
  color: number;
  /** الوقت الأساسي لتوصيل طلب من المحل ده (ثانية) */
  baseTime: number;
  /** معامل مكافأة الطلب */
  rewardFactor: number;
}

export const SHOPS: ShopSpec[] = [
  {
    id: 'restaurant',
    name: 'المطعم',
    challenge: 'الأكل بيبرد — الوقت ضيق',
    color: 0xe4572e,
    baseTime: 95,
    rewardFactor: 1,
  },
  {
    id: 'pharmacy',
    name: 'الصيدلية',
    challenge: 'طلب عاجل بمكافأة أعلى',
    color: 0x2ec4b6,
    baseTime: 70,
    rewardFactor: 1.45,
  },
  {
    id: 'supermarket',
    name: 'السوبرماركت',
    challenge: 'حمولة تقيلة تبطّأ الموتوسيكل',
    color: 0x4f9d69,
    baseTime: 120,
    rewardFactor: 1.2,
  },
  {
    id: 'bakery',
    name: 'الحلواني',
    challenge: 'التورتة تتلف من الخبطات',
    color: 0xf4c04f,
    baseTime: 105,
    rewardFactor: 1.3,
  },
  {
    id: 'juice',
    name: 'محل العصير',
    challenge: 'العصير يتدلق مع الفرامل والملفات',
    color: 0xf07c3c,
    baseTime: 85,
    rewardFactor: 1.15,
  },
];
