// Texts in both languages
import { money, num } from './prices.js';
const UZ = {
  title: 'Bir yillik orol: tariflar', brand: 'Orolcha', section: 'Tariflar', sample: 'Namunaviy narx', monthly: 'Oylik', yearly: 'Yillik', period: 'To‘lov davri', plans: 'Tarifni tanlang',
  name: ['Yakka', 'Jamoa', 'Kompaniya'], who: ['1 kishilik xona', '10 kishilik studiya', 'Ikki qavatli ofis'], currency: 'so‘m', perMonth: 'oyiga', perYear: 'yiliga', perMonthNote: (n) => `oyiga ${money(n)} dan`, perYearNote: (n) => `yiliga ${money(n)}`,
  season: ['Bahor', 'Yoz', 'Kuz', 'Qish'], month: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'],
  button: (n) => ['Yillik narxni ko‘rish', '12 oyga ajratish', 'Hisobni solishtirish', `${n} tarifini tanlash`, 'Hisobni saqlash', 'Yillik hisobni ochish', 'Tariflarga qaytish'],
  status: { b0: 'Uch orol, uch xil ish joyi', b1: (f) => `Bir yil aylanmoqda: ${f}`, b2: (n, p) => `${n} oy × ${money(p)} = ${money(n * p)} so‘m`, b3: (f, t) => `Yillik tarifda ${num(t)} tanga ortib qoladi`, b4: (n, y) => `${n} tanlandi: ${money(y)} so‘m`, b5: 'Orolingiz stol ustida' },
  tips: ['«Yillik»ni bosing yoki orolga teging', 'Halqani 12 tangaga ajrating', 'Tangaga teging yoki halqani suring', 'Boshqa tarifni ham sinab ko‘ring', 'Orol yoki kartani almashtirish mumkin', 'Sharga teging'],
  jarA: 'Oyma-oy, 12 oy', jarB: 'Yillik tarif', difference: 'Farq', coinText: (n) => `${num(n)} tanga`,
  billTitle: 'Yillik hisob', plan: 'Tarif', single: 'Bir oylik to‘lov', paidMonthly: '12 oy, oyma-oy to‘lansa', year: 'Yillik tarif', average: 'Yillikda oyiga o‘rtacha', remark: (o) => `Har tanga bir oylik to‘lov. Orolda ${num(o)} tanga qoldi.`,
  disclaimer: 'Namunaviy narxlar. Hech narsa yuborilmaydi va yechilmaydi.', file: 'Faylga saqlash', close: 'Hisobni yopish', fileName: 'yillik-hisob', stage: 'Suzuvchi orollar sahnasi', months: 'Oylar halqasi: strelkalar bilan oyni tanlang', discount: (n) => `−${n}%`, coinLabel: (o, s) => `${o}: jami ${money(s)} so‘m`,
};
const EN = {
  title: 'One-Year Island: pricing', brand: 'Islet', section: 'Pricing', sample: 'Sample prices', monthly: 'Monthly', yearly: 'Yearly', period: 'Billing period', plans: 'Choose a plan',
  name: ['Solo', 'Team', 'Company'], who: ['Room for 1 person', 'Studio for 10 people', 'Two-storey office'], currency: 'UZS', perMonth: 'monthly', perYear: 'yearly', perMonthNote: (n) => `${money(n)} a month`, perYearNote: (n) => `${money(n)} a year`,
  season: ['Spring', 'Summer', 'Autumn', 'Winter'], month: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  button: (n) => ['See the yearly price', 'Split into 12 months', 'Compare the totals', `Choose the ${n} plan`, 'Save the bill', 'Open the yearly bill', 'Back to plans'],
  status: { b0: 'Three islands, three workplaces', b1: (f) => `A year goes round: ${f}`, b2: (n, p) => `${n} mo × ${money(p)} = ${money(n * p)} UZS`, b3: (f, t) => `The yearly plan leaves ${num(t, 'en')} coins over`, b4: (n, y) => `${n} chosen: ${money(y)} UZS`, b5: 'Your island is on the desk' },
  tips: ['Press “Yearly” or tap an island', 'Split the ring into 12 coins', 'Tap a coin or drag the ring', 'Try another plan as well', 'You can still switch the island', 'Tap the globe'],
  jarA: 'Monthly, 12 months', jarB: 'Yearly plan', difference: 'Difference', coinText: (n) => `${num(n, 'en')} coins`,
  billTitle: 'Yearly bill', plan: 'Plan', single: 'One monthly payment', paidMonthly: '12 months, paid monthly', year: 'Yearly plan', average: 'Yearly plan, monthly average', remark: (o) => `One coin is one monthly payment. ${num(o, 'en')} coins stay on the island.`,
  disclaimer: 'Sample prices. Nothing is sent or charged.', file: 'Save as a file', close: 'Close the bill', fileName: 'yearly-bill', stage: 'Floating islands scene', months: 'Ring of months: pick a month with the arrow keys', discount: (n) => `−${n}%`, coinLabel: (o, s) => `${o}: ${money(s)} UZS so far`,
};
export const textFor = (lang) => (lang === 'en' ? EN : UZ);
