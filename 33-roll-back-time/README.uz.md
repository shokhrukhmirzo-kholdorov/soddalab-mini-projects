# 33 Vaqtni gilamdek o‘rang

[English](README.md)

[![Vaqtni gilamdek o‘rang](preview.jpg)](https://lab.soddalab.uz/33-roll-back-time/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/33-roll-back-time/?lang=uz)**

Odatdagi to‘g‘ri chiziqsiz «avval va hozir» taqqoslashi. Eski beton chordoq gilamdek o‘raladi, ortidan ta’mirlangan xona chiqadi, mebel esa ochiladigan kitobdagidek tik turadi. O‘ramni istalgan joyda to‘xtating, kechki yorug‘likni yoqing yoki o‘tmishga dumaloq tuynuk oching. Loyiha ma’lumoti namunaviy. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, sizga bo‘ysunadi.

| Harakat | Natija |
|---|---|
| Chetini yoki dumaloq dastani surish | O‘ram barmoq ostida yuradi |
| Xonaning biror joyini bosish | O‘ram o‘sha yerga boradi |
| Paneldagi surgich | Yangi xona ulushini belgilaydi |
| ← →, Shift bilan kattaroq qadam | O‘ram suriladi |
| Home, End | Faqat eski yoki faqat yangi xona ko‘rinadi |
| **Kunduzi**, **Oqshom** | Derazadagi va chiroqlardagi yorug‘lik o‘zgaradi |
| **O‘tmishga qarang** tugmasini bosib turish | Eski xonaga tuynuk ochiladi; qo‘yib yubormay surilsa yoki strelkalar bosilsa, tuynuk yuradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **O‘ram** (`roll.js`): cheti, niqobi, to‘ri va barmoq nishoni bitta jadvaldan o‘qiladi, shuning uchun doim mos keladi.
- **Ikki xona** (`room.js`, `material.js`): ikkala davrning derazasi va materiali bitta, sahifa shuning uchun tez ochiladi.
- **Mebel** (`furniture.js`, `tree.js`): har guruh o‘zi tik turadi; daraxtning har bir bargi alohida.
- **Bog‘** (`garden.js`): deraza ortidagi quyoshli barglar kod bilan chizilgan, uzoq qatlamlar xiralashgan.
- **Holat** (`state.js`, `script.js`): namoyish vaqtdan hisoblanadi; tegilgach o‘ram, tuynuk va yorug‘lik mehmonga bo‘ysunadi.
- **Panel** (`panel.js`): haqiqiy HTML, sahna bilan bitta holatdan yangilanadi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
