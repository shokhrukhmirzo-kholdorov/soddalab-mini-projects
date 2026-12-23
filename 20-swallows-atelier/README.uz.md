# 20 Qaldirg‘ochlar atelyesi

[English](README.md)

[![Qaldirg‘ochlar atelyesi](preview.jpg)](https://lab.soddalab.uz/20-swallows-atelier/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/20-swallows-atelier/?lang=uz)**

Florensiyadagi atelyeda kostyumni bosqichma-bosqich buyurtma qilasiz. Mato g‘altakdan oqib chiqib, buklama qaldirg‘ochlarga ajraladi, har qush kiyimning bir bo‘lagi bo‘lib qo‘nadi va choksiz yoyiladi. Ko‘krak o‘lchami, mato, bichim, yoqa va tugmani tanlaysiz; yoqani almashtirsangiz, qushlar faqat o‘sha joyni qayta buklaydi. Oxirida yelkadagi qush o‘lchov va yakuniy narxni ochadi. Narxlar namunaviy, hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har qadam sizni kutadi.

| Harakat | Natija |
|---|---|
| Ko‘krak o‘lchami: yozish yoki **+**, **−** va surgich | Sariq tasma va maneken moslashadi, 80 dan 130 sm gacha |
| **O‘lchamni tasdiqlash** | Mato tanlashga o‘tadi |
| Mato, bichim, yoqa yoki tugmani bosish | Kostyum va narx o‘zgaradi |
| **Tugma tanlashga o‘tish**, **Tayyor kostyumni ko‘rish** | Keyingi bosqich |
| Yelkadagi qush yoki **Buyurtmani ochish** | Xulosa ochiladi |
| Sariq tasmadagi raqamlar | Oldingi bosqichga qaytadi |
| Sahnani surish | Kostyum buriladi |
| **Yangi buyurtma** | Boshidan boshlaydi |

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
- **Gala** (`flock.js`, `bird.js`): har qush matodagi joyini, uchish yo‘lini va kiyimdagi bo‘lagini biladi.
- **Kostyum** (`suit.js`, `shape.js`): astarli va cheti yumaloq qalin mato qobiqlari; uch xil yoqa bitta to‘rdan.
- **Mato** (`cloth-material.js`): sarja, archa, yo‘l-yo‘l va katak naqsh shaderda ip-ip to‘qiladi.
- **Xona** (`atelier.js`, `props.js`, `florence.js`): yog‘och devorlar, asboblar va deraza ortidagi shahar.
- **Buyurtma** (`order.js`, `panel.js`): mato metri va narx bitta joyda hisoblanib, haqiqiy HTMLda ko‘rsatiladi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
