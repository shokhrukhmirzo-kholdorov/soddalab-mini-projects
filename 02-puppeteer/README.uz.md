# 02 Qo‘g‘irchoqboz

[English](README.md)

[![Qo‘g‘irchoqboz](preview.jpg)](https://lab.soddalab.uz/02-puppeteer/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/02-puppeteer/?lang=uz)**

Kichik sahnada yog‘och qorbobo qo‘g‘irchoq raqsga tushadi, arqonni tortadi va sizga kirish formasini tushirib beradi. Formani to‘ldirib, **Kirish** tugmasini bosing: iplar uziladi, parda ochilib qorli Yangi yil kechasi ko‘rinadi, tepadan zanjirli “Xush kelibsiz!” lavhasi tushadi, qo‘g‘irchoq esa endi o‘zi qo‘l silkiydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

Bu namoyish formasi. Yozganlaringiz hech qayerga yuborilmaydi va saqlanmaydi, lekin baribir haqiqiy parolingizni yozmang.

## Boshqarish

| Harakat | Natija |
|---|---|
| Sichqonchani surish | Qo‘g‘irchoq sichqoncha tomonga qaraydi, kamera biroz siljiydi |
| Ikki maydonga yozish | Matn osilgan taxtachalarda ko‘rinadi |
| **Kirish** yoki Enter | Tomosha davom etadi. Maydon bo‘sh qolsa, qo‘g‘irchoq boshini chayqaydi. |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. Keyin sahna qurilma tezligiga o‘zi moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. 10 va undan katta bo‘lsa, forma ham o‘tkazib yuboriladi. |
| `lang` | `uz` bo‘lsa, forma o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Qo‘g‘irchoq:** qo‘l va oyoqlar ikki bo‘g‘imli, holati har kadrda hisoblanadi, iplar ularga ergashadi. Bo‘yalgan yog‘och, to‘qilgan qalpoq va sharf ham kodda chizilgan.
- **Forma:** taxtachalar canvas’da chiziladi. Ustida shaffof, haqiqiy HTML maydonlar turadi, shuning uchun yozish, Tab va Enter odatdagidek ishlaydi.
- **Tun:** parda ortidagi osmon, daraxtlar, qor va mushaklar shader va zarrachalardan iborat.
- **Kamera effekti:** fokus chuqurligi, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
