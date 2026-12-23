# 16 Soat ichidagi laboratoriya

[English](README.md)

[![Soat ichidagi laboratoriya](preview.jpg)](https://lab.soddalab.uz/16-clock-lab/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/16-clock-lab/?lang=uz)**

Muhandislik laboratoriyasidan o‘n oltita oq bo‘lakli diskda bir soat band qilasiz. Band soatlarda yashil shisha turadi, bo‘sh soatlar bo‘sh uya bo‘lib ko‘rinadi. Markazdagi robot qo‘li sizning soatingizni olib, uyasiga qo‘yadi. Kimdir oldinroq ulgursa, uya qizaradi va robot keyingi bo‘sh soatni taklif qiladi. Keyin qisqichda shisha kalit o‘sib chiqadi va talon taqvimga saqlashga tayyor bo‘ladi. Ma’lumotlar namunaviy: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har qadam sizni kutadi.

| Harakat | Natija |
|---|---|
| Paneldagi **Jihoz**, **Kun** va **Soat** | Ro‘yxat ochiladi, kerakligini tanlaysiz |
| Shisha gumbazni bosish | Jihoz tanlanadi va band qilish boshlanadi |
| Kun tanlashda diskni surish | Disk boshqa kunga aylanadi |
| Diskdagi bo‘sh uyani bosish | Robot o‘sha soatni olib keladi |
| Yonib turgan bo‘lakni surish | Soatingiz boshqa uyaga ko‘chadi |
| **Tasdiqlash** | Robot bo‘lakni qo‘yadi. Soat hozirgina band bo‘lgan bo‘lsa, yonib turgan yoki boshqa bo‘sh uyani tanlaysiz |
| **Talonni olish** | Shisha kalit o‘sib chiqadi va talon ochiladi |
| **Taqvimga saqlash** | Band qilingan vaqt `.ics` fayl bo‘lib yuklanadi |
| **Yangi band qilish** | Boshidan boshlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Holat** (`state.js`, `controls.js`): namoyish vaqtdan hisoblanadi; mehmon aralashsa, har darvoza tanlovni kutadi.
- **Robot qo‘li** (`robot.js`, `kinematics.js`, `motion.js`): teskari kinematika har bo‘g‘im burchagini topadi, shuning uchun qisqich har uyaga aniq yetadi.
- **Disk** (`dial.js`): soat bo‘laklari, uyalar, jez relslar va shisha bo‘laklar, har uyada haqiqiy soya bor.
- **Sudrash** (`dragging.js`): ko‘rsatkichdan chiqqan nur uyani topadi, bo‘lak sichqoncha yoki barmoq ortidan yuradi.
- **Shisha** (`dome.js`, `key.js`): gumbaz va beda boshli kalit formulalardan quriladi.
- **Panel** (`panel.js`, `data.js`): haqiqiy HTML, shu holatning o‘zidan chiziladi; bo‘sh soatlar bitta jadvaldan sanaladi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
