// Page texts in Uzbek and English. The numbers come only from the model
export const LINK = 'https://bulut.example/f/7k2m-arxiv';
const uz = (n) => String(Math.round(n * 10) / 10).replace('.', ','), en = (n) => String(Math.round(n * 10) / 10);
export const TEXT = {
  uz: {
    num: uz, heading: 'Bulutga ketgan poyezd', title: 'Bulut ombori', section: 'Fayl yuklash', note: 'Namoyish: hech qanday fayl yuborilmaydi', noteShort: 'Namoyish, fayl yuborilmaydi',
    sample: 'Namunaviy fayl', file: 'loyiha-arxivi.zip', fileSize: '100 MB, 25 bo‘lak', panel: 'Yuklash paneli', progressLabel: 'Yuklanish: 25 bo‘lak',
    onServer: 'serverda tasdiqlangan', chunk: (n) => `${n} / 25 bo‘lak`, total: 'Jami jo‘natildi', repeat: 'Uzilgani (takror)', saved: 'Qayta ketmaydi', speed: (n) => `${uz(n)} MB/s`,
    begin: 'Yuklashni boshlash', cutLink: 'Aloqani uzish', resume: 'Davom ettirish', duplicate: 'Nusxalash', copiedLabel: 'Nusxalandi', newFile: 'Yangi fayl', wait: 'Poyezd yig‘ilmoqda', arrived: 'Bekatga kirmoqda', assembling: 'Konvert yig‘ilmoqda', folding: '100 MB arxiv konvertga buklanmoqda.', goBack: 'Tayyorlanmoqda',
    home: 'Konvertni bulutdagi omborga sudrang yoki tugmani bosing.', drag: 'Bulut ombori tomon olib boring va qo‘yib yuboring.', enough: 'Qo‘yib yuboring, yuklash boshlanadi.', tooShort: 'Konvert qoyada qoldi. Bulutga yaqinroq olib boring.',
    unfold: 'Fayl 25 bo‘lakka ajralib, vagonlarga joylashmoqda.', upload: 'Tasdiqlangan har bir bo‘lak oldinda yo‘l ochadi. Aloqani istalgan paytda uzib ko‘ring.',
    connectionLost: (n, y) => n ? `Aloqa uzildi. Server ${n} MB ni saqlab turibdi, faqat yarim qolgan ${uz(y)} MB qayta ketadi.` : 'Aloqa uzildi. Hali birorta bo‘lak tasdiqlanmagan, yuklash boshidan ketadi.',
    resuming: (n, y) => n ? `${n} MB dan davom etmoqda: u qayta jo‘natilmaydi. Faqat uzilgan ${uz(y)} MB takrorlanadi.` : 'Aloqa tiklandi, birinchi bo‘lakdan ketmoqda.',
    track: 'Barcha bo‘laklar serverda. Poyezd bekatga kirmoqda.', gathering: 'Bo‘laklar bitta konvertga yig‘ilmoqda.', ready: 'Fayl to‘liq yetib keldi. Havolani ulashing.', savedNote: (n, y) => `Fayl to‘liq keldi. ${n} MB qayta ketmadi, faqat uzilgan ${uz(y)} MB takrorlandi.`, linkCopied: 'Havola buferga nusxalandi.',
    copyBlocked: 'Brauzer nusxalashga ruxsat bermadi. Havolani belgilab, o‘zingiz nusxalang.', returning: 'Keyingi fayl uchun konvert buklanmoqda.', ownFile: 'O‘z faylingiz kerak emas: bu yerda faqat namunaviy fayl yuklanadi.',
    link: 'Namunaviy havola', warehouse: 'Bulut ombori', this: 'Shu yerga', mark: (n) => `${n} MB`,
  },
  en: {
    num: en, heading: 'The train to the cloud', title: 'Cloud Depot', section: 'File upload', note: 'Demo: no file is ever sent', noteShort: 'Demo, no file is sent',
    sample: 'Sample file', file: 'project-archive.zip', fileSize: '100 MB, 25 chunks', panel: 'Upload panel', progressLabel: 'Upload progress: 25 chunks',
    onServer: 'confirmed by the server', chunk: (n) => `${n} / 25 chunks`, total: 'Total sent', repeat: 'Cut off (resent)', saved: 'Never resent', speed: (n) => `${en(n)} MB/s`,
    begin: 'Start upload', cutLink: 'Cut connection', resume: 'Resume', duplicate: 'Copy link', copiedLabel: 'Copied', newFile: 'New file', wait: 'Folding the train', arrived: 'Arriving', assembling: 'Folding the envelope', folding: 'The 100 MB archive is folding into an envelope.', goBack: 'Getting ready',
    home: 'Drag the envelope to the depot in the clouds, or press the button.', drag: 'Carry it towards the depot and let go.', enough: 'Let go to start the upload.', tooShort: 'The envelope stayed on the cliff. Carry it closer to the cloud.',
    unfold: 'The file splits into 25 chunks and fills the wagons.', upload: 'Every confirmed chunk lays track ahead. Cut the connection whenever you like.',
    connectionLost: (n, y) => n ? `Connection lost. The server is holding ${n} MB. Only the cut-off ${en(y)} MB goes again.` : 'Connection lost. No chunk was confirmed yet, so the upload restarts from zero.',
    resuming: (n, y) => n ? `Resuming from ${n} MB, which is not resent. Only the cut-off ${en(y)} MB goes again.` : 'Back online, starting with the first chunk.',
    track: 'All chunks are on the server. The train is pulling in.', gathering: 'The chunks are coming together in one envelope.', ready: 'The whole file has arrived. Share the link.', savedNote: (n, y) => `The whole file is here. ${n} MB was not resent, only the cut-off ${en(y)} MB.`, linkCopied: 'Link copied to the clipboard.',
    copyBlocked: 'The browser blocked copying. Select the link and copy it yourself.', returning: 'Folding an envelope for the next file.', ownFile: 'No need for your own file: only the sample file is uploaded here.',
    link: 'Sample link', warehouse: 'Cloud Depot', this: 'Drop here', mark: (n) => `${n} MB`,
  },
};
