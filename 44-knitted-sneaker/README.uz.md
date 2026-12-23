# 44 Havoda to‘qilgan krossovka

[English](README.md)

[![Havoda to‘qilgan krossovka](preview.jpg)](https://lab.soddalab.uz/44-knitted-sneaker/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/44-knitted-sneaker/?lang=uz)**

O‘lchamingizni topib, juftni ko‘z oldingizda to‘qiydigan do‘kon sahifasi. Ikkala oyoq uzunligini yozing: shisha oyoqlar shu uzunlikka keladi, tilla o‘lchagichlar ularni o‘lchaydi. Sahifa uzunroq oyoqqa mos o‘lchamni tavsiya qiladi, keyin ko‘k iplar qolip atrofida aylanib, halqama-halqa matoga aylanadi, taglik ulanadi, bog‘ich o‘zi o‘tadi. Do‘kon, narx va savat namunaviy. Hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, sahifa sizning raqamlaringizni kutadi.

| Harakat | Natija |
|---|---|
| **O‘lchamni topish** | O‘lcham topgich ochiladi |
| Chap va o‘ng oyoq uzunligini yozish | Shisha oyoqlar o‘zgaradi va o‘lcham tavsiya qilinadi |
| Jadvaldagi o‘lchamni bosish yoki u yerda strelkalar | O‘lchamni o‘zingiz tanlaysiz |
| **Tasdiqlash** | Juft to‘qiladi |
| Krossovkani surish yoki chap va o‘ng strelka | Uni aylantiradi |
| **−** va **+**, keyin **Savatga qo‘shish** | Shuncha juft savatga tushadi |
| **Savat**, **Olib tashlash** | Savatni ochadi yoki juftni chiqarib tashlaydi |
| **O‘lchamni o‘zgartirish** | O‘lcham topgichga qaytaradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **O‘lcham jadvali** (`chart.js`): uzunliklar butun millimetrda, oraliqsiz va ustma-ust tushmaydi; vergul ham, nuqta ham bo‘ladi.
- **To‘qima** (`cloth.js`, `upper.js`): halqalar kodda chiziladi, yuza to‘qish tartibida halqama-halqa ochiladi.
- **Iplar** (`threads.js`): cho‘qqi shaderida egiladigan ingichka naychalar qolipni o‘raydi.
- **Oyoq** (`foot.js`): silliq birlashgan shakllarning masofa maydonidan olingan shisha oyoq.
- **Taglik va bog‘ich** (`sole.js`, `lace.js`): o‘yilgan ko‘pik, panjara, rezina bo‘laklar va bitta uzun bog‘ich.
- **Holat** (`state.js`): raqamlaringiz, tavsiya qilingan o‘lcham va savat.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
