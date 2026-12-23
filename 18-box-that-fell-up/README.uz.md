# 18 Tepaga tushgan quti

[English](README.md)

[![Tepaga tushgan quti](preview.jpg)](https://lab.soddalab.uz/18-box-that-fell-up/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/18-box-that-fell-up/?lang=uz)**

Havoda muallaq omborning polida, devorlarida va shiftida kataklar bor. Sariq qutini olib, bo‘sh katakka eltasiz. Omborni chorak aylantirsangiz, tortish boshqa tomonga o‘tadi va quti yonga yoki to‘g‘ri tepaga, shiftga tushadi. Har ko‘chirish jurnalga yoziladi va bekor qilinadi, butun ombor esa kubga yig‘iladi. Kataklar namunaviy. 3D model ham, rasm fayli ham yo‘q, hammasi kod bilan yaratilgan.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, ombor sizniki bo‘ladi.

| Harakat | Natija |
|---|---|
| Sariq qutini bosib ushlab, surish | Quti siz bilan yuradi; yashil katak uni qabul qiladi |
| **Qutini olish** / **Joyiga qaytarish** | Xuddi shu ish tugma bilan |
| **Kataklar** | To‘rt yuz xaritasi; bo‘sh katak bosilsa, quti o‘sha yoqqa boradi |
| Aylana strelkalar yoki `R` va `Shift+R` | Ombor va tortish chorak aylanadi |
| **Kubga yig‘ish** / **Omborni ochish** | Bino yig‘iladi va yana ochiladi |
| **Jurnal** | Ko‘chirishlar ro‘yxati; **Bekor qilish** oxirgisini qaytaradi |
| Bo‘sh joyni yonga surish | Ombor ham buriladi |
| Yig‘ilgan kubni surish | Kub istalgan tomonga buriladi; quti turgan katak bosilsa, ko‘chirish tarixi ochiladi |
| Xaritada strelkalar | Kataklar orasida yuradi |
| `Esc` | Qutini joyiga qaytaradi yoki kartani yopadi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Model** (`model.js`): kataklar, yuklar, tortish va jurnal bitta joyda; panel va sahna uni faqat o‘qiydi.
- **Namoyish** (`film.js`): faqat vaqtdan hisoblanadi, istalgan soniya har doim bir xil kadr beradi.
- **Jonli holat** (`live.js`): harakatlar modelni o‘zgartiradi, quti va kamera silliq ergashadi.
- **Ombor** (`warehouse.js`, `geo.js`): to‘rt yuzdagi kataklar kubga bo‘lakma-bo‘lak yig‘iladi.
- **Belgilar** (`markers.js`): yashil va qizil hoshiya, tushish izi va ikki manzil orasidagi yoy.
- **Osmon** (`sky.js`): bulutlar bir marta 3D hisoblanadi va sahnani yoritadi ham.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
