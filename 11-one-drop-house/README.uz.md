# 11 Bir tomchi me’morchilik

[English](README.md)

[![Bir tomchi me’morchilik](preview.jpg)](https://lab.soddalab.uz/11-one-drop-house/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/11-one-drop-house/?lang=uz)**

Siyoh tomchisi chizma qog‘oziga tushib, uy rejasiga aylanadi. Chiziqlar ko‘tarilib sinch bo‘ladi, qog‘oz devor va tom bo‘lib buklanadi, keyin to‘lqin o‘tib, qog‘ozni tosh, jez va shishaga aylantiradi. Oxirida uy ichiga kirasiz, so‘ng butun uy yana bitta tomchiga yig‘iladi. Shtampdagi o‘lchamlar uyni quradigan rejaning o‘zidan hisoblanadi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har bir bosqich sizni kutadi.

| Harakat | Natija |
|---|---|
| Kursorni siljitib, qog‘ozni bosish | Tomchi ortingizdan yuradi va bosgan joyingizga tushadi |
| G‘ildirakni aylantirish, telefonda yuqoriga surish | Devorlar ko‘tariladi; qaytarsangiz, pasayadi |
| **Devor balandligi** surgichi | Devor balandligini belgilaydi |
| Yonga surish | Uyni buradi; ichkarida atrofga qaraysiz |
| Raqamli bosqichlar | O‘sha bosqichga o‘tadi |
| Tosh va oyna namunalari | To‘lqin uyning materialini almashtiradi |
| **Uyga kirish** | Ichkariga olib kiradi |
| **Tomchiga qaytarish** | Uy yig‘iladi va hikoya boshidan boshlanadi |
| **To‘g‘ri uyga** | Darrov tayyor uyga o‘tadi |
| Sahnada strelkalar | Xuddi shu harakatlar sichqonchasiz |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Reja** (`plan.js`): metrdagi yagona o‘lchamlar ro‘yxatidan chizma, sinch, tayyor uy va shtamp chiqadi.
- **Ssenariy** (`film.js`): bosqichlar, kamera va quyosh faqat vaqtdan hisoblanadi, shuning uchun hammasi orqaga ham yuradi.
- **Siyoh** (`ink-drop.js`, `lines.js`): tomchi, uning sachrashi va yassi rejadan sinchga o‘sadigan chiziqlar.
- **Qog‘oz** (`paper.js`): varaqlar ko‘tariladi, buklanadi va devor bilan tomga qo‘nadi.
- **Materiallar** (`house-mat.js`, `glsl.js`): qog‘oz va tosh bitta shaderda, ular orasida to‘lqin yuradi.
- **Mehmon** (`visitor.js`, `interface.js`): sichqoncha, g‘ildirak, barmoq, klaviatura va shtamp bitta vaqtni suradi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
