export const TEXT = {
  uz: {
    title: 'Ovozni haykaldek kesing', head: 'Ovoz muharriri', sampleMark: 'Namunaviy yozuv', ownMark: 'Sizning faylingiz', sampleTitle: 'Suhbat', opening: 'Fayl ochish', ownFile: 'O‘z faylimni ochish', openSample: 'Namunani ochish', specimen: 'Namuna',
    strip: 'Yozuv tasmasi va tanlov chegaralari', startLabel: 'Boshi', ending: 'Oxiri', clip: 'Parcha', clipStart: 'Parcha boshi', clipEnd: 'Parcha oxiri', s: 's', comma: ',',
    listen: 'Parchani tinglash', pauseLabel: 'To‘xtatish', listenEnd: 'Oxirini tinglash', recommendation: '12–34 s ni tanlash', cutSilence: (t) => `Sukutni kesish (${t} s)`, cut: 'Parchani kesish', cutPresent: 'Shundayicha kesish', take: 'MP3 yuklab olish', again: 'Qayta kesish',
    trimming: 'Kesilmoqda…', growing: 'O‘smoqda…', isOpening: 'Ochilmoqda…', encoding: (f) => `MP3 tayyorlanmoqda ${f}%`,
    phase: ['Yozuvni yuklang', 'Tovushni o‘stiring', 'Chegaralarni suring', 'Ichkaridan tinglang', 'Sukunatni kesing', 'Parchani oling'],
    note: {
      0: 'Fayl faqat shu brauzerda ochiladi, hech qayerga yuborilmaydi.', 1: 'Baland kristallar kuchliroq signalni ko‘rsatadi.', 2: 'Oltin tekisliklarni yoki tasmadagi tutqichlarni suring.',
      silence: (t) => `Parcha oxirida ${t} soniyalik sukut bor.`, silenceOff: 'Parcha oxirida sukut yo‘q.', 4: (t) => `Markazda ${t} soniyalik parcha qoladi.`,
      5: 'Kassetani bosing: parcha MP3 bo‘lib yuklanadi. Asl yozuv o‘zgarmaydi.', ready: (n, h) => `Yuklandi: ${n} (${h} KB). Asl yozuv o‘zgarmadi.`,
    },
    error: {
      head: 'Bu fayl bo‘sh. Boshqa audio fayl tanlang.', large: 'Fayl 80 MB dan katta. Kichikroq audio fayl tanlang.', kind: 'Bu fayldan ovoz o‘qib bo‘lmadi. MP3, WAV, M4A yoki OGG tanlang.', long: 'Yozuv 10 daqiqadan uzun. Qisqaroq fayl tanlang.',
      short: 'Yozuv 1 soniyadan qisqa. Uzunroq fayl tanlang.', muted: 'Bu faylda ovoz yo‘q, faqat sukut. Boshqa fayl tanlang.', code: 'MP3 tayyorlanmadi. Yana bir marta bosing.',
    },
    curtain: 'Audio faylni shu yerga tashlang', stage: 'Tovush haykali: oltin chegaralarni surish mumkin', aria: (t) => `${t} soniya`,
  },
  en: {
    title: 'Carve sound like a sculpture', head: 'Sound editor', sampleMark: 'Sample recording', ownMark: 'Your file', sampleTitle: 'Conversation', opening: 'Open file', ownFile: 'Open my file', openSample: 'Open the sample', specimen: 'Sample',
    strip: 'Recording strip and selection edges', startLabel: 'Start', ending: 'End', clip: 'Clip', clipStart: 'Clip start', clipEnd: 'Clip end', s: 's', comma: '.',
    listen: 'Play the clip', pauseLabel: 'Stop', listenEnd: 'Hear the ending', recommendation: 'Select 12–34 s', cutSilence: (t) => `Cut the silence (${t} s)`, cut: 'Cut the clip', cutPresent: 'Cut as it is', take: 'Download MP3', again: 'Cut again',
    trimming: 'Cutting…', growing: 'Growing…', isOpening: 'Opening…', encoding: (f) => `Preparing MP3 ${f}%`,
    phase: ['Load a recording', 'Grow the sound', 'Move the edges', 'Listen from inside', 'Cut the silence', 'Take the clip'],
    note: {
      0: 'The file opens in this browser only. It is not sent anywhere.', 1: 'Taller crystals show a stronger signal.', 2: 'Drag the golden planes or the handles on the strip.',
      silence: (t) => `The clip ends with ${t} seconds of silence.`, silenceOff: 'There is no silence at the end of the clip.', 4: (t) => `A ${t}-second clip stays in the centre.`,
      5: 'Press the cassette to download the clip as MP3. The original stays unchanged.', ready: (n, h) => `Downloaded: ${n} (${h} KB). The original is unchanged.`,
    },
    error: {
      head: 'This file is empty. Choose another audio file.', large: 'The file is larger than 80 MB. Choose a smaller audio file.', kind: 'No sound could be read from this file. Choose an MP3, WAV, M4A or OGG.', long: 'The recording is longer than 10 minutes. Choose a shorter file.',
      short: 'The recording is shorter than 1 second. Choose a longer file.', muted: 'This file has no sound, only silence. Choose another file.', code: 'The MP3 was not prepared. Press the button again.',
    },
    curtain: 'Drop the audio file here', stage: 'Sound sculpture: the golden edges can be dragged', aria: (t) => `${t} seconds`,
  },
};
