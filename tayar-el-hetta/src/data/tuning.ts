/**
 * كل أرقام التحكم في مكان واحد: أي تعديل على إحساس الموتوسيكل يبدأ من هنا.
 * الوحدات: متر، ثانية، راديان.
 */
export const BIKE = {
  /** أقصى سرعة أمامية (م/ث) — حوالي ٧٠ كم/س */
  maxSpeed: 19.4,
  /** أقصى سرعة للخلف */
  maxReverse: 3.2,
  /** قوة الدفع عند السرعة صفر */
  engineAccel: 10.5,
  /** قوة الفرامل */
  brakeDecel: 15,
  /** تسارع الرجوع للخلف */
  reverseAccel: 4.5,
  /** مقاومة الدوران (لكل ثانية) */
  rollingDrag: 0.45,
  /** مقاومة الهواء (مربع السرعة) */
  airDrag: 0.014,
  /** مقاومة إضافية على الرمل/الرصيف */
  offroadDrag: 3.2,
  /** أقصى سرعة مسموحة خارج الأسفلت */
  offroadMaxSpeed: 7.5,
  /** أقصى معدل دوران (راديان/ث) */
  maxSteerRate: 2.15,
  /** نسبة تقليل الدوران عند السرعات العالية */
  steerFalloff: 0.55,
  /** أقصى ميل للموتوسيكل */
  leanMax: 0.46,
  /** سرعة استجابة الميل */
  leanResponse: 7.5,
  /** نص قطر عجلة الموتوسيكل (للتصادم) */
  bodyRadius: 0.62,
  /** فقدان سرعة عند الاحتكاك بشيء */
  crashSpeedKeep: 0.18,
} as const;

export const CAMERA = {
  distance: 5.1,
  height: 2.65,
  lookAhead: 5.5,
  lookHeight: 1.05,
  /** ثابت التمويه (كل ما زاد، الكاميرا بتلحق أسرع) */
  followLambda: 5.5,
  lookLambda: 7.5,
  fovBase: 62,
  fovSpeedGain: 11,
} as const;

export const WORLD = {
  /** بداية الشارع (اللاعب بيبدأ هنا) */
  startZ: 10,
  /** حدود الخريطة الجانبية */
  sideLimit: 19.5,
} as const;
