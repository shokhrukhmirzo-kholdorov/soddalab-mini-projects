# 38 Uch shahar sig‘gan soat

[English](README.md)

[![Uch shahar sig‘gan soat](preview.jpg)](https://lab.soddalab.uz/38-three-city-clock/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/38-three-city-clock/?lang=uz)**

Bir necha shaharga qulay uchrashuv vaqtini toping. Toshkentni belgilang, Tokio, Dubay yoki boshqa olti shahardan qo‘shing, soat hamma ishda bo‘ladigan vaqtni ko‘rsatadi. Boshlanish vaqtini tanlash uchun halqani aylantiring, tasdiqlang va uchrashuvni qurilmangizning o‘zida yaratilgan taqvim fayli qilib oling. Vaqt mintaqalari va yozgi vaqt brauzerdan olinadi, shuning uchun soatlar tanlangan sanaga to‘g‘ri keladi. Hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, soat sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| **Toshkentni belgilash** | Globusga birinchi shaharni qo‘yadi |
| **Tokioni qo‘shish**, **Dubayni qo‘shish** yoki **+ Shahar** ro‘yxati | Shahar qo‘shadi, jami oltitagacha |
| Shahar yonidagi **×** | O‘sha shaharni olib tashlaydi |
| Sana maydoni | Uchrashuv kunini belgilaydi |
| **Umumiy vaqtni ochish** | Soatni ochadi va hammaga qulay vaqtni belgilaydi |
| Halqani surish, surgich yoki strelkalar | Boshlanish vaqtini 30 daqiqadan siljitadi |
| **Tasdiqlash** | Vaqtni belgilaydi va oltin konvert tayyor bo‘ladi |
| **Taqvim faylini olish** yoki konvertni bosish | Uchrashuvni `.ics` fayl qilib yuklab beradi |
| **Yangi uchrashuv** | Boshidan boshlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Holat** (`state.js`): namoyish faqat vaqtdan hisoblanadi; mehmonning har bir amali keyingi bosqichni ochadi.
- **Vaqt mintaqalari** (`timezones.js`): farqlar brauzerning `Intl` ma’lumotidan olinadi, yozgi vaqt ham hisobga kiradi; umumiy vaqt ish kunlarining kesishmasidir.
- **Mexanizm** (`mechanism.js`): tishli g‘ildiraklar tishlari soniga qarab aylanadi, mos soatlar 24 soatlik halqada yashil yonadi.
- **Globus** (`globe.js`, `continents.js`): Yer qalin shishadan, qit’alari xira; u ikkiga ochilib, ichidagi mexanizmni ko‘rsatadi.
- **Shaharlar** (`tashkent.js`, `tokyo.js`, `dubai.js`, `small-cities.js`): globus atrofidagi halqalarda shaharlarning mashhur binolari bor kichik maketlari turadi.
- **Taqvim fayli** (`envelope.js`, `interface.js`): `.ics` fayl brauzerda yoziladi, boshlanish vaqti unda umumjahon vaqtida turadi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
