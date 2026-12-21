# 01 Sakura

[English](README.md)

[![Sakura](preview.jpg)](https://shokhrukhmirzo-kholdorov.github.io/soddalab-mini-projects/01-sakura-glass/)

**[Jonli ochish](https://shokhrukhmirzo-kholdorov.github.io/soddalab-mini-projects/01-sakura-glass/)**

Tongda, oroldagi sakura daraxti. Sahna bosqichma-bosqich quriladi: osmon, quyosh, suv, orol, daraxt, gullar, maysa, to‘kilayotgan gulbarglar va uzoqdagi shahar. Keyin ranglar sekin almashib turadi. Tayyor 3D model yoki rasm fayllari yo‘q, hammasi [`sakura.js`](sakura.js) ichidagi kod bilan yaratiladi.

## Boshqarish

| Harakat | Natija |
|---|---|
| Surish | Atrofga qarash |
| G‘ildirak yoki ikki barmoq | Yaqinlashtirish, uzoqlashtirish |
| Ikki marta bosish | Avtomatik kameraga qaytish |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?quality=low&start=20`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `high` yoki `cinema`. Odatda telefonda `low`, kompyuterda `high` tanlanadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish |
| `loop` | Shamol va gulbarglar takrorlanadigan vaqt (soniya), odatda 12 |

Sekin ishlasa, `?quality=low` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Daraxt:** shoxlarni kod o‘stiradi, keyin ularga minglab gul joylashtiriladi (instancing).
- **Osmon, bulut va suv:** GLSL shaderlarda chizilgan, suvda haqiqiy aks bor.
- **Kamera effekti:** fokus chuqurligi, quyosh nurlari, yorug‘lik taralishi va rang berish renderdan keyin qo‘shiladi.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
