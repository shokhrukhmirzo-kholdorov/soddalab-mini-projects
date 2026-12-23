// All texts of the page in Uzbek and English
const CODE_UZ = `// okean.js: to‘lqin balandligi
const sath = 12;
const kuch = [0.6, 1.4, 2.2];

function tolqin(x, vaqt) {
  let y = sath;
  for (const k of kuch) {
    y += Math.sin(x * k + vaqt) / k;
  }
  return y;
}

const qirgoq = tolqin(80, 0);`;
const CODE_EN = `// ocean.js: wave height
const level = 12;
const force = [0.6, 1.4, 2.2];

function wave(x, time) {
  let y = level;
  for (const k of force) {
    y += Math.sin(x * k + time) / k;
  }
  return y;
}

const shore = wave(80, 0);`;

export const TEXT = {
  uz: {
    heading: 'Klaviatura ostidagi okean', file: 'okean.js', code: CODE_UZ,
    editorArea: 'Kod muharriri', codeAria: 'Kod matni, tahrirlash mumkin', open: 'Buyruqlar',
    openAria: 'Buyruqlar oynasini ochish (Ctrl+K)', pane: 'Buyruqlar oynasi', search: 'Buyruq yozing', searchAria: 'Buyruq qidirish',
    list: 'Topilgan buyruqlar', absent: 'Bunday buyruq topilmadi', save: 'Saqlash', execute: 'Bajarish', goBack: 'Qaytish',
    line: 'Satr', column: 'ustun', theme: 'Mavzu', viewing: 'ko‘rib chiqish', current: 'joriy', kind: 'Mavzu', commandWord: 'Buyruq',
    demo: 'Klaviaturaning 3D ko‘rinishi. Tugmalarni bosib yozish mumkin.', word: 'Mav',
    themes: { desert: 'Sahro', sea: 'Dengiz', snow: 'Qor', night: 'Tun' },
    command: {
      large: 'Shrift: kattalashtirish', little: 'Shrift: kichraytirish', number: 'Satr raqamlari: yoqish yoki o‘chirish',
      comment: 'Satr: izohga aylantirish', duplicate: 'Satr: takrorlash', load: 'Fayl: yuklab olish', restore: 'Fayl: boshlang‘ich matn',
    },
    result: {
      large: 'Shrift kattalashdi', little: 'Shrift kichraydi', number1: 'Satr raqamlari yoqildi', number0: 'Satr raqamlari o‘chirildi',
      comment: 'Satr izohi almashdi', duplicate: 'Satr takrorlandi', load: 'Fayl yuklab olindi', restore: 'Boshlang‘ich matn qaytdi',
      saved: (n) => `«${n}» mavzusi saqlandi`, returned: (n) => `«${n}» mavzusi qaytdi`,
    },
    hint: {
      open: 'Ctrl va K ni birga bosing', openTouch: '«Buyruqlar»ni yoki Ctrl, keyin K ni bosing',
      write: '«Mav» deb yozing', writeTouch: 'Satrga «Mav» deb yozing yoki ro‘yxatdan tanlang',
      low: '↓ bilan mavzuga o‘ting', lowTouch: 'Mavzu ustiga bosing',
      choose: '↑ ↓ boshqa mavzu, Enter saqlaydi, Esc qaytaradi', chooseTouch: 'Boshqa mavzuni bosing yoki saqlang',
      execute: 'Enter buyruqni bajaradi', executeTouch: '«Bajarish»ni bosing', offCommand: 'Boshqa so‘z yozib ko‘ring',
    },
  },
  en: {
    heading: 'The ocean under the keyboard', file: 'ocean.js', code: CODE_EN,
    editorArea: 'Code editor', codeAria: 'Code text, editable', open: 'Commands',
    openAria: 'Open the command palette (Ctrl+K)', pane: 'Command palette', search: 'Type a command', searchAria: 'Search commands',
    list: 'Matching commands', absent: 'No such command', save: 'Save', execute: 'Run', goBack: 'Go back',
    line: 'Line', column: 'column', theme: 'Theme', viewing: 'preview', current: 'current', kind: 'Theme', commandWord: 'Command',
    demo: '3D view of the keyboard. Press its keys to type.', word: 'The',
    themes: { desert: 'Desert', sea: 'Sea', snow: 'Snow', night: 'Night' },
    command: {
      large: 'Font: make larger', little: 'Font: make smaller', number: 'Line numbers: show or hide',
      comment: 'Line: toggle comment', duplicate: 'Line: duplicate', load: 'File: download', restore: 'File: restore original text',
    },
    result: {
      large: 'Font is larger', little: 'Font is smaller', number1: 'Line numbers are on', number0: 'Line numbers are off',
      comment: 'Line comment toggled', duplicate: 'Line duplicated', load: 'File downloaded', restore: 'Original text restored',
      saved: (n) => `“${n}” theme saved`, returned: (n) => `Back to the “${n}” theme`,
    },
    hint: {
      open: 'Press Ctrl and K together', openTouch: 'Tap “Commands”, or Ctrl and then K',
      write: 'Type “The”', writeTouch: 'Type “The” in the field or pick from the list',
      low: 'Press ↓ to reach a theme', lowTouch: 'Tap a theme',
      choose: '↑ ↓ other themes, Enter saves, Esc goes back', chooseTouch: 'Tap another theme, or save this one',
      execute: 'Enter runs the command', executeTouch: 'Tap “Run”', offCommand: 'Try another word',
    },
  },
};
