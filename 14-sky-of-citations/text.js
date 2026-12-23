// Interface texts
export const TEXT = {
  uz: {
    heading: 'Ilmiy nashrlar', mark: 'Namunaviy ma’lumot', number: '№', title: 'Maqola', year: 'Yil', citation: 'Iqtibos', standing: 'Holat', all: 'Hammasi',
    published: 'Nashrda', inReview: 'Taqrizda', revising: 'Tahrirda', draft: 'Qoralama',
    opening: 'Jadvalni ochish', closing: 'Jadvalni yopish', closedText: (n, i) => `${n} ta maqola va ularga berilgan ${i} ta iqtibos. Jadval ochilganda kartochkalar stolga shu tartibda teriladi.`,
    total: (n, i) => `${n} ta maqola, ${i} ta iqtibos`, backward: 'Jadval', citedBy: (n) => `Unga iqtibos bergan ishlar: ${n}`, absent: 'Bu ishga hali iqtibos berilmagan. Osmonda u yolg‘iz yulduz bo‘lib turadi.',
    editor: 'Muharrir javobi: mazmuni ma’qul, uslubni tahrirlash so‘raldi.', saving: 'Hisobotni saqlash', statusTitle: 'Maqola holati', source: 'Manba', reference: 'Unga murojaat qilgan ish',
    book: 'Hisobot tayyor', bookText: 'Muqovadagi har bir yulduz bitta ish, har bir chiziq bitta iqtibos.', more: 'Faylni yuklab olish', toTable: 'Jadvalga qaytish', file: 'Fayl', star: 'Yulduzlar', stripe: 'Chiziqlar', years: 'Yillar', saved: 'yuklab olindi', ready: 'yuklab olishga tayyor',
    self: 'o‘z maqolamiz', sortLabel: 'shu ustun bo‘yicha saralash', cards: 'Maqolalar jadvali', statusFilter: 'Holat bo‘yicha filtr', emptyNote: 'Bu holatda maqola yo‘q.',
    m: { closed: 'Jadvalni oching: kartochkalar stolga teriladi', tableView: '«Iqtibos» ustunini bosing: mis ustunlar o‘sadi', sorted: '«Taqrizda»ni tanlang yoki istalgan maqolani oching', statusFilter: 'Maqolaga kiring: varaqni yoki qatorni bosing', paper: 'Varaqni bosing: ikki ish yonma-yon ochiladi', alone: 'Holatni yangilang yoki hisobotni saqlang', pair: 'Yana bosing: bog‘lanish yopiladi', sealed: 'Muhr bosildi. Endi hisobotni saqlang', book: 'Muqovadagi turkum shu ishning iqtibos xaritasi' },
    h: { heading: 'Iqtiboslar hisoboti', note: 'Namunaviy ma’lumot: maqolalar va mualliflar o‘ylab topilgan.', author: 'Mualliflar', list: 'Iqtibos bergan ishlar', map: 'Iqtibos xaritasi' },
  },
  en: {
    heading: 'Research papers', mark: 'Sample data', number: 'No.', title: 'Paper', year: 'Year', citation: 'Citations', standing: 'Status', all: 'All',
    published: 'Published', inReview: 'In review', revising: 'Revising', draft: 'Draft',
    opening: 'Open the table', closing: 'Close the table', closedText: (n, i) => `${n} papers and the ${i} citations they have received. Open the table and the cards are dealt onto the desk in the same order.`,
    total: (n, i) => `${n} ${n === 1 ? 'paper' : 'papers'}, ${i} ${i === 1 ? 'citation' : 'citations'}`, backward: 'Table', citedBy: (n) => `Works citing this paper: ${n}`, absent: 'No one has cited this paper yet. In the sky it is a single star.',
    editor: 'Editor’s reply: content approved, style edits requested.', saving: 'Save the report', statusTitle: 'Paper status', source: 'Source', reference: 'The work citing it',
    book: 'The report is ready', bookText: 'Every star on the cover is a work, every line is a citation.', more: 'Download the file', toTable: 'Back to the table', file: 'File', star: 'Stars', stripe: 'Lines', years: 'Years', saved: 'downloaded', ready: 'ready to download',
    self: 'our own paper', sortLabel: 'sort by this column', cards: 'Table of papers', statusFilter: 'Filter by status', emptyNote: 'No papers have this status.',
    m: { closed: 'Open the table to deal the cards', tableView: 'Press “Citations” to raise the copper columns', sorted: 'Choose “In review” or open any paper', statusFilter: 'Open a paper: press its sheet or its row', paper: 'Press a sheet to open two works side by side', alone: 'Update the status or save the report', pair: 'Press again to close the link', sealed: 'Sealed. Now save the report', book: 'The constellation is this paper’s citation map' },
    h: { heading: 'Citation report', note: 'Sample data: the papers and authors are invented.', author: 'Authors', list: 'Works citing this paper', map: 'Citation map' },
  },
};
