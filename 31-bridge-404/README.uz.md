# 31 Bu sahifa ko‘chib ketgan

[English](README.md)

[![Bu sahifa ko‘chib ketgan](preview.jpg)](https://lab.soddalab.uz/31-bridge-404/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/31-bridge-404/?lang=uz)**

Foydasi tegadigan 404 sahifasi. Kichkina robot bulutlar ustidagi jar labida turibdi, siz izlagan sahifa esa boshqa orolda. Darsni qidirsangiz, robot kabelni ulaydi: mis plitalar birma-bir ochilib, ko‘prikka aylanadi. Narigi tomonda servo motor darsi ochiladi, burchak surgichi sahnadagi motorni aylantiradi. Sayt va darslar namunaviy: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, sizga bo‘ysunadi.

| Harakat | Natija |
|---|---|
| **Darsni izlash**, keyin qidiruv maydoniga yozish | Mos darslar chiqadi, kichik xato bo‘lsa ham topiladi |
| Qidiruvda ↑ ↓ va Enter | Ro‘yxatdan dars tanlanadi |
| Servo darsini tanlash | Kabel ulanadi, ko‘prik ochiladi, robot yugurib o‘tadi |
| Boshqa darsni tanlash | Yo‘l unga yetmaydi, darsni to‘g‘ridan to‘g‘ri ochish mumkin |
| Darsdagi burchak surgichi | Servo motor buriladi, impuls va kod o‘zgaradi |
| Orolni yoki robotni bosish | O‘sha dars tanlanadi; robot sakraydi |
| **Bosh sahifa** | Hamma darslar ro‘yxati ochiladi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Voqea** (`state.js`, `controls.js`): namoyish vaqtdan hisoblanadi; mehmon aralashsa, har qadam uning tanlovini kutadi.
- **Robot** (`robot.js`, `pose.js`): qo‘l va oyoqlari ikki bo‘g‘imli, butun holati voqeaning bitta lahzasidan hisoblanadi.
- **Kabel va ko‘prik** (`cable.js`, `bridge.js`): kabel haqiqiy otilish yoyi bo‘ylab uchadi, uning ustida mis plitalar ochiladi.
- **Lupa** (`magnifier.js`): oynasi sahnani ikkinchi kamera bilan haqiqatan kattalashtiradi.
- **Qidiruv** (`catalog.js`): har bir so‘z sarlavha va kalit so‘zlar bilan solishtiriladi, kichik xato kechiriladi.
- **Dunyo** (`sky.js`, `stone.js`, `world.js`): bulutlar dengizi, jarlar, suzuvchi orollar va sharsharalar formulalardan quriladi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
