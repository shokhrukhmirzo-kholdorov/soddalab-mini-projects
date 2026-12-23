# 34 Klaviatura ostidagi okean

[English](README.md)

[![Klaviatura ostidagi okean](preview.jpg)](https://lab.soddalab.uz/34-keyboard-ocean/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/34-keyboard-ocean/?lang=uz)**

Kichik kod muharriri va yonida 3D klaviatura. Buyruqlar oynasini ochib rang mavzusini tanlang: sahro tugmalarni qumga ko‘madi, qor ustini qoplaydi, dengiz esa ichida baliq va marjonlar bor to‘lqin bo‘lib bosib o‘tadi. Mavzu saqlashdan oldin jonli ko‘rinadi. Muharrir haqiqatan ishlaydi: yozish, shriftni o‘zgartirish, satrni takrorlash, faylni yuklab olish mumkin. Hech narsa yuborilmaydi va saqlanmaydi. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, sizga bo‘ysunadi.

| Harakat | Natija |
|---|---|
| Ctrl+K yoki **Buyruqlar** | Buyruqlar oynasi ochiladi |
| Oynaga yozish | Buyruqlar saralanadi |
| ↑ ↓ | Boshqa mavzu klaviaturada ko‘rinadi |
| Enter | Mavzu saqlanadi yoki buyruq bajariladi |
| Esc | Oyna yopiladi, saqlangan mavzu qaytadi |
| 3D tugmalarni bosish yoki o‘z klaviaturangizda yozish | Muharrirga yoziladi, 3D tugmalar bosiladi |
| Klaviatura ustida surish | Klaviatura yon tomonga suriladi |
| Shrift, satr va fayl buyruqlari | Matn o‘lchami, satr raqami, izoh va satrlar o‘zgaradi; fayl yuklab olinadi yoki tiklanadi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Muharrir** (`editor-area.js`, `panel.js`): ranglash, satr raqamlari va buyruqlar oynasi bor haqiqiy matn maydoni.
- **Klaviatura** (`button.js`): hamma tugma bitta cho‘ziladigan shakldan, belgilar esa kod bilan chizilgan bitta teksturadan.
- **To‘lqin** (`glsl.js`, `waves.js`): suv sathini hamma materialga bitta formula beradi, shuning uchun narsalar to‘g‘ri joyida ho‘llanadi.
- **Shisha tugmalar** (`glass.js`, `scenery.js`): ko‘tarilgan tugma ichida tanlangan mavzuning mitti manzarasi ko‘rinadi.
- **Hayot** (`life.js`): baliq va marjonlar bitta shaderda; suvga tegsangiz, baliqlar qochadi.
- **Holat** (`state.js`, `theme.js`): namoyish vaqtdan hisoblanadi; mehmon o‘sha joydan davom ettiradi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
