# 32 G‘ildirak ortida nima bor?

[English](README.md)

[![G‘ildirak ortida nima bor?](preview.jpg)](https://lab.soddalab.uz/32-behind-the-wheel/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/32-behind-the-wheel/?lang=uz)**

Aylantirib ko‘riladigan avtomobil taqdimoti. Qorong‘i siluetni suyuq kumush to‘lqini qoplaydi, g‘ildirak ko‘z qorachig‘idek ochiladi, kamera tormoz disklaridan qurilgan tunnel orqali salonga uchib kiradi. Oxirida mashina uch qatlamga ajraladi: kuzov, salon va shassi. Vaqt siz aylantirgan sari oldinga ham, orqaga ham yuradi. Mashina shu sahna uchun o‘ylab topilgan. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, sizga bo‘ysunadi.

| Harakat | Natija |
|---|---|
| Sichqoncha g‘ildiragi, barmoq bilan surish, strelkalar, probel, Page Up, Page Down | Voqea ikki tomonga yuradi |
| Home, End | Boshiga yoki oxiriga o‘tiladi |
| Yon ko‘rsatkich | Siluet, kuzov, g‘ildirak, tunnel, salon yoki qatlamlar bo‘limiga darhol o‘tadi |
| O‘z bo‘limida g‘ildirakni surish | G‘ildirak aylanadi va to‘qqiz qanoti ochiladi |
| Mitti mashinani bosish | Buriladi va chiroqlarini yoqib ko‘rsatadi |
| Oxirgi bo‘limdagi qatlam tugmalari | Bitta qatlam va uning raqamlari ko‘rinadi; hamma qatlamni qaytarish ham mumkin |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Vaqt chizig‘i** (`path.js`): kamera va har bir qismning holati faqat vaqtdan hisoblanadi, ikki yo‘nalishda ham bir xil.
- **Suyuq kumush** (`liquid.js`): mashina atrofida to‘lqin ko‘tariladi, uchlaridan oqim va tomchilar uziladi.
- **Kuzov** (`shape.js`, `car-body.js`): silliq sirt formuladan chiqadi va ingichka tirqishlar bilan qismlarga bo‘linadi.
- **G‘ildirak** (`wheel.js`): teshikli tormoz diski ustida to‘qqiz qanot qorachiqdek ochiladi.
- **Tunnel va salon** (`tunnel.js`, `cabin.js`): tunnel g‘ildirak ichida chorak o‘lchamda tayyor turadi, shuning uchun parvoz uzilmaydi.
- **Interfeys** (`ui.js`): sarlavhalar, ko‘rsatkich, qatlam tanlash va tavsif kartasi haqiqiy HTML.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
