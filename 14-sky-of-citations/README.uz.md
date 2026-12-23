# 14 Iqtiboslar osmoni

[English](README.md)

[![Iqtiboslar osmoni](preview.jpg)](https://lab.soddalab.uz/14-sky-of-citations/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/14-sky-of-citations/?lang=uz)**

Eski kutubxonada ilmiy maqolalar jadvali jonlanadi. Varaqlar stolga teriladi, iqtiboslar soniga qarab mis ustunlar o‘sadi, tanlangan maqolaning iqtiboslari esa havoda yulduz turkumi bo‘lib ko‘tariladi. Pat qalam uchidan oltin muhr o‘sadi, hisobot kitob bo‘lib muqovalanadi va uni HTML fayl qilib yuklab olsa bo‘ladi. Maqolalar va mualliflar o‘ylab topilgan: hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, jadval sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| **Jadvalni ochish** | Varaqlar stolga teriladi |
| Ustun nomini bosish | Jadvalni saralaydi; **Iqtibos** mis ustunlarni ham ko‘taradi |
| Holatni bosish, masalan **Taqrizda** | Faqat shu holatdagi maqolalar qoladi |
| Maqolani bosish | Uning sahifasi va yulduz turkumi ochiladi |
| Iqtibos bergan ishni bosish | Ikki ish yonma-yon ko‘rinadi; yana bosish yoki Esc yopadi |
| Sahifada boshqa holatni tanlash | Pat qalam maqolaga muhr bosadi |
| **Hisobotni saqlash** | Hisobot kitob bo‘lib muqovalanadi |
| **Faylni yuklab olish** | Hisobotni HTML fayl qilib saqlaydi |
| **Jadvalga qaytish**, **Jadvalni yopish** | Bir qadam orqaga qaytaradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Ma’lumot** (`data.js`, `papers.js`): ishlar va iqtiboslar bitta graf, har bir son shundan chiqadi.
- **Holat** (`state.js`): nima tanlangani bosqichlarni belgilaydi; namoyishda u vaqtdan, keyin mehmondan keladi.
- **Varaqlar** (`sheets.js`, `placement.js`): hamma varaq bitta obyekt nusxalari, ular stol, filtr qatori va osmon orasida ko‘chadi.
- **Iplar** (`threads.js`): maqolani unga iqtibos bergan ishlar bilan bog‘laydigan yorug‘ tasmalar.
- **Muhr va kitob** (`seal.js`, `book.js`): oltin muhr pat qalam uchidan o‘sadi, keyin charm muqova hisobotni yopadi.
- **Hisobot** (`report.js`): iqtibos xaritasi SVG qilib chizilgan alohida HTML sahifa.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
