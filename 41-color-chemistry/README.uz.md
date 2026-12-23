# 41 Ranglar kimyosi

[English](README.md)

[![Ranglar kimyosi](preview.jpg)](https://lab.soddalab.uz/41-color-chemistry/?lang=uz)

**[Jonli ochish](https://lab.soddalab.uz/41-color-chemistry/?lang=uz)**

Marmar stol ustida osilgan surat pastki chetidan eriydi va beshta shisha idishga quyiladi: bular surat piksellaridagi beshta asosiy rang. Yoqqan rangni qulflang, qolganini almashtiring, ikkitasini birga quyib, nisbatini suring. Natija shisha plitkalarga va nusxalashga tayyor beshta CSS o‘zgaruvchisiga aylanadi. O‘z suratingizni ham ishlatishingiz mumkin: u faqat brauzeringizda ochiladi, hech qayerga yuborilmaydi. 3D model ham, rasm fayli ham yo‘q, namuna surat ham kodda qurilgan kichik villadan olinadi.

## Boshqarish

Siz tegmaguningizcha sahna o‘zi namoyish ko‘rsatadi. Tegsangiz, har qadam sizni kutadi.

| Harakat | Natija |
|---|---|
| **Ranglarni ajratish** | Surat erib, beshta idishga quyiladi |
| **O‘z suratingiz** yoki suratni sahifaga tashlash | Palitra sizning suratingizdan olinadi |
| Rang kartasini bosish | HEX kodi nusxalanadi |
| Kartadagi qulfni yoki **Saqlash** qadamida idishni bosish | Rang qulflanadi yoki ochiladi |
| **Boshqa ranglar**, **Qaytarish** | Qulflanmagan ranglar almashadi yoki avvalgisi qaytadi |
| Ikki rangni tanlab, **Oqim nisbati**ni surish | Ranglar idishda aralashadi |
| **5-rangga qo‘yish** | Aralashma beshinchi rang o‘rniga o‘tadi |
| **CSS kodini nusxalash** | Beshta CSS o‘zgaruvchisi nusxalanadi |
| Tepadagi qadam nomlari | Istalgan qadamga o‘tkazadi |

## Sozlamalar

Manzil oxiriga qo‘shing, masalan `?lang=uz&quality=low`.

| Sozlama | Ma’nosi |
|---|---|
| `quality` | `low`, `lite`, `high` yoki `cinema`. Telefonda `low`, videokartasi protsessor ichida bo‘lgan kompyuterda `lite`, boshqa kompyuterda `high` tanlanadi. `low` va `lite`da hamda hech narsa yozilmaganda sahna qurilma tezligiga ham moslashadi. `cinema` uchun kuchli videokarta kerak. |
| `start` | Shuncha soniya oldinga o‘tish. |
| `lang` | `uz` bo‘lsa, sahifa o‘zbekcha ochiladi. |

Sekin ishlasa, `?quality=lite` bilan ochib ko‘ring.

## Qanday ishlaydi

- **Palitra** (`palette.js`): gistogramma va OKLab’dagi k-means bir-biridan aniq farq qiladigan beshta rangni tanlaydi; bir xil surat doim bir xil palitra beradi.
- **Rang hisobi** (`color.js`): OKLab va OKLCH, CSS `color-mix` kabi eng qisqa tus yoyi bo‘ylab aralashtirish va ekranda aynan o‘z HEX rangida chiqadigan bo‘yoq.
- **Shisha va suyuqlik** (`glass.js`, `liquid.js`): sinish, aks, girdob, quyuq oqim va tomchilar shaderda hisoblanadi.
- **Marmar stol** (`marble.js`): tomirlar, idishlarning aksi va rangli yorug‘lik dog‘lari.
- **Namuna surat** (`villa.js`): hovuzli hovli 3D’da qurilib, boshida bir marta suratga olinadi.
- **Holat** (`state.js`): 3D sahna, kartalar va kod bitta palitradan o‘qiydi.
- **Umumiy kod** (`../shared/`): qurilmaga moslashadigan sifat, fokus chuqurligi, yorug‘lik taralishi va rang berish dvigateli.

Kompyuteringizda ishga tushirish uchun [asosiy README](../README.uz.md#oz-kompyuteringizda-ishga-tushirish) ga qarang.
