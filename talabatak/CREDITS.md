# الأصول والرخص — «طيار الحتة»

الأصول المرئية إما اتعملت للمشروع، أو مستخدمة بالرخص المذكورة هنا. ما استخدمناش أصول من أي لعبة مرجعية أو شعارات تجارية.

## المحرك والأدوات

| العنصر | المصدر | الرخصة |
| --- | --- | --- |
| three.js r188 | https://threejs.org | MIT |
| Vite 8 + TypeScript | npm | MIT / Apache-2.0 |

## صور الواجهات (المباني)

أصول أصلية مولدة خصيصاً للمشروع، مش مقتبسة من حزمة أصول طرف ثالث. اتولدت بأداة توليد صور، بناءً على طلبنا (واجهة مصرية أمامية مسطحة بدون منظور).
مش متاخدة من أي لعبة أو موقع، ومفيش فيها أي لافتة أو علامة تجارية حقيقية.

| الملف | المقاس | الحجم | مكانها في المشهد |
| --- | --- | --- | --- |
| `public/tex/facade-01.jpg` | 512×682 | 92 KB | صندوق مبنى كامل على جانبي الشارع (واجهة طوب/بيج ببلكونات وغسيل وتكييف) |
| `public/tex/facade-02.jpg` | 512×682 | 95 KB | نفس الاستخدام — واجهة طوب أحمر بشيش خشب |
| `public/tex/facade-03.jpg` | 512×682 | 96 KB | نفس الاستخدام — واجهة تركواز باهتة |
| `public/tex/facade-04.jpg` | 512×682 | 85 KB | نفس الاستخدام — واجهة رملية بشبابيك زرقا |

## خامات الأرضية

| الملف | المقاس | الحجم | المصدر | الرخصة | مكانها |
| --- | --- | --- | --- | --- | --- |
| `public/tex/asphalt_02_diff.jpg` | 512×512 | 80 KB | Poly Haven — Asphalt 02 | CC0 | الأسفلت (متكررة 4× طولاً) |
| `public/tex/concrete_floor_02_diff.jpg` | 512×512 | 86 KB | Poly Haven — Concrete Floor 02 | CC0 | الرصيف على الجانبين |

## أصول مرسومة بالكود (أصلية 100%)

- **الموتوسيكل والراكب الاحتياطيان**: مبني من مكعبات وأسطوانات في `src/game/BikeModel.ts` — 872 مثلث (الظل البسيط 16 مثلث منفصل).
- **الأشكال الاحتياطية للعربيات والتوكتوك والعربية والمشاة، والصناديق والأقماع والمطبات والحفر والعواميد والحاجز**: كلها هندسة في `src/game/World.ts`.
- **يفط المحلات**: أطلس بيتعمل وقت التشغيل على canvas بأسماء محلات عامة (مطعم الفول والطعمية، بقالة النور…) — مفيش أسماء أو علامات حقيقية. راجع `src/game/Signs.ts`.
- **السما المتدرجة**: تدرّج canvas في `src/game/Sky.ts`.
- **الأيقونة**: `public/icon.svg` مرسومة SVG بكود.
- **الخطوط**: خطوط الجهاز نفسه (Segoe UI / Tahoma / Noto Naskh Arabic) — مفيش ملف خط في التطبيق.

## اللي لسه محتاجينه (مش موجود في النسخة دي)

| الأصل | المقاس المقترح | مكانه | حالته |
| --- | --- | --- | --- |
| صور واجهات إضافية | 512×682 لكل واحدة | `public/tex/` | عايز 4-6 واجهات زيادة لتنويع أكبر |
| خامة رصيف بلاط مصري | 512×512 | `public/tex/` | بديل أدق من الخرسانة الحالية |

## موديل الموتوسيكل والراكب المستخدم

`public/models/delivery-scooter-dusty-street.glb`: 9,962 مثلث، بدون خرائط صور، 359,192 بايت. الراكب ثابت، والميل وحركة العجل بيتحسبوا في اللعبة.

Food delivery rider (https://polyfork.dev/asset/food-delivery-rider-base) by Polyfork (https://polyfork.dev), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Modified: resized and reposed for the scooter, pose baked into the mesh, combined with a CC0 scooter, and revised the normals and materials.

Scooter: CC0 1.0 Universal, no attribution required — https://3dassets.dev/assets/motorcycle-racing-and-street-bikes-commuter-scooter-6889697c

## موديلات الشارع

"Street Vendor Cart" by Alan Zimmerman, CC BY 3.0, via poly.pizza — https://poly.pizza/m/f_LuAcP2_Yh — modified: recoloured, decal graphics removed, scaled and grounded.

Indian Auto Rickshaw, CC0 1.0, mint.gg — https://mint.gg/free-3d-models/indian-auto-rickshaw — modified: V-flipped UVs corrected, textures downscaled to 1024, scaled and grounded.

1970s Compact Hatchback, CC0 1.0, mint.gg — https://mint.gg/free-3d-models/1970s-compact-hatchback — modified: V-flipped UVs corrected, textures downscaled to 1024, scaled and grounded.

Low Poly Character Figures, CC0 1.0, 3dassets.dev — https://3dassets.dev/assets/low-poly-character-figures-civilian-standing-idle-514e9033

Quaternius "Man", CC0 1.0, via poly.pizza — https://poly.pizza/m/HMnuH5geEG and https://poly.pizza/m/fjHyMd5Wxw

نص الرخص: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) و[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
