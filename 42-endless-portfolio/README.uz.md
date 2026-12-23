# 42 Cheksiz portfolio

[English](README.md)

[![Cheksiz portfolio](preview.jpg)](https://lab.soddalab.uz/42-endless-portfolio/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/42-endless-portfolio/?lang=uz)**

Me’morning portfoliosi moviy hovuz ustidagi ravoqlar muzeyi bo‘lib, har ravoqda bittadan loyiha turadi. Loyihani oching, jez lavhaning o‘zida yangi nom yozing: harflar, ramka va surat shunga moslashadi. Keng, telefon va yonma-yon ko‘rinishlarda nom satrlarga qanday bo‘linishini tekshiring. Qoralama faqat brauzeringizda saqlanadi, hech narsa yuborilmaydi. Loyihalar namunaviy. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi.

| Harakat | Natija |
|---|---|
| Ravoqni yoki ro‘yxatdagi loyihani bosish | Kamera shu loyihaga boradi |
| Lavhani ikki marta bosish yoki **Tahrirlash** | Nom joyida tahrirlanadi |
| **Enter** yoki **Tayyor**, **Esc** yoki **Bekor qilish** | Yangi nom qoladi yoki bekor bo‘ladi |
| **Keng**, **Telefon**, **Yonma-yon** | Nom shu ko‘rinishda chiqadi |
| **Ravoq kengligi** yoki ravoq chetlari | Ramka kengayadi yoki torayadi |
| **Qoralamani saqlash** | Nomlaringiz shu brauzerda saqlanadi |
| **Tozalash**, keyin **Qaytarish** | Qoralama o‘chadi yoki qaytadi |
| **Loyihalar** | Muzeyga qaytaradi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Sarlavha** (`writing.js`): bitta hisob matnni o‘lchaydi, satrlarga bo‘ladi, shriftni moslaydi va harflarni har ko‘rinish uchun o‘yadi.
- **Ramka** (`frame.js`, `shape.js`): zarhal rom ravoqdan telefon shakligacha silliq o‘tadi.
- **Suratlar** (`photo.js`): har loyiha ramka oynasidan ko‘rinadigan kichik 3D sahna.
- **Muzey** (`museum.js`, `pool.js`): bitta ravoqli oraliq yorug‘lik jimirlagan suv ustida cheksiz takrorlanadi.
- **Holat** (`state.js`): namoyish vaqti, nom, ko‘rinish va qoralama; buzilgan qoralama e’tiborga olinmaydi.
- **Panel** (`panel.js`, `panel-parts.js`): haqiqiy HTML tugmalar va lavha ustiga aniq tushadigan matn maydoni.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
