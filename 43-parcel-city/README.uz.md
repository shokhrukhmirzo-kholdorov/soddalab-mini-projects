# 43 Posilka kuzatuvi

[English](README.md)

[![Posilka kuzatuvi](preview.jpg)](https://lab.soddalab.uz/43-parcel-city/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/43-parcel-city/?lang=uz)**

Posilka kodini yozing: yong‘oq stoldagi quti ochiladi. Ichidan koshinli peshtoq, gumbaz va ko‘prikli karton shahar ko‘tariladi, to‘q sariq mashina yetkazish yo‘lidan yuradi. Tarixdagi har qayd shahardagi joyini ko‘rsatadi. Posilkani olganingizni tasdiqlasangiz, shahar yana buklanib, qutiga aylanadi. Kodlar namunaviy. Hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har qadam sizni kutadi.

| Harakat | Natija |
|---|---|
| Kodni yozib **Topish**ni yoki namunaviy kodni bosish | Posilka stolga keladi |
| Tugunni yoki birinchi qaydni bosish | Quti ochilib, shahar ko‘tariladi |
| Tarixdagi qaydni yoki uning shahardagi joyini bosish | Mashina o‘sha yerga boradi |
| Tarixda tepa va past strelkalar | Qaydlar orasida yuradi |
| **Oldim** | Qabul tasdiqlanadi, shahar buklanadi |
| **Qaytarish** | Tasdiq bekor bo‘ladi |
| **Boshqa kod** | Boshqa posilkadan boshlaydi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Quti** (`box.js`): uch buklamli to‘rtta gofrokarton yaproq yopiq qutini ham, ochilgan yulduzni ham yasaydi.
- **Karton shahar** (`city.js`, `buildings.js`, `materials.js`): har bino shaderda o‘z chizig‘i bo‘yicha buklanadi, shuning uchun bir-biridan o‘tib ketmaydi.
- **Yo‘l** (`path.js`, `motion.js`): mashina, aravacha va feruza iz shaharning bitta rejasidan yuradi.
- **Ip** (`thread.js`): tugun yechilib, uchlari stolga tushadi.
- **Shtrix-kod** (`barcode.js`): Code 39 chiziqlari posilka kodining o‘zidan hisoblanadi.
- **Holat** (`state.js`): posilka kodlari, qaydlar, soat va qabul tasdig‘i.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
