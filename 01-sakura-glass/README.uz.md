# 01 Sakura

[English](README.md)

[![Sakura](preview.jpg)](https://lab.soddalab.uz/01-sakura-glass/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/01-sakura-glass/?lang=uz)**

Tongda, oroldagi sakura daraxti. Sahna bosqichma-bosqich quriladi: osmon bilan suv, quyosh, orol, daraxt, gullar, maysa, to‘kilayotgan gulbarglar va uzoqdagi shahar. Keyin ranglar sekin almashib turadi. Tayyor 3D model yoki rasm fayllari yo‘q, hammasi [`sakura.js`](sakura.js) ichidagi kod bilan yaratiladi.

## Boshqarish

| Harakat | Natija |
|---|---|
| Surish | Atrofga qarash |
| G‘ildirak yoki ikki barmoq | Yaqinlashtirish, uzoqlashtirish |
| Ikki marta bosish | Avtomatik kameraga qaytish |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. Keyin sahna qurilma tezligiga o‘zi moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish |
| `loop` | Shamol va gulbarglar takrorlanadigan vaqt (soniya), odatda 12 |
| `lang` | `uz` bo‘lsa, yuklanish yozuvi o‘zbekcha chiqadi |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Daraxt:** shoxlarni kod o‘stiradi, keyin ularga minglab gul joylashtiriladi (instancing).
- **Osmon, bulut va suv:** GLSL shaderlarda chizilgan, suvda haqiqiy aks bor.
- **Kamera effekti:** fokus chuqurligi, quyosh nurlari, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
