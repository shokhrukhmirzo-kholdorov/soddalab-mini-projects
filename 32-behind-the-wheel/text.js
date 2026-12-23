// Page texts in Uzbek and English
export const TEXT = {
  uz: {
    heading: 'G‘ildirak ortida nima bor?', kind: 'Sport kupe, ichidan ko‘rinish', path: 'Sahifa bo‘limlari',
    chapter: [
      ['Siluet', 'Qorong‘ida bitta oq chiziq yelka chizig‘ini ajratib beradi.'],
      ['Kuzov', 'Suyuq kumush oqimlari birlashib, kuzovga aylanadi.'],
      ['Disk', 'To‘qqiz qanotcha diafragma kabi ochiladi. Yo‘l shu yerdan boshlanadi.'],
      ['Tunnel', 'Tormoz disklari yo‘lakka tizildi. Oldinda salon.'],
      ['Salon', 'Charm choklari, rul va old oyna ortidagi mitti nusxa.'],
      ['Qatlamlar', 'Kuzov, salon va g‘ildiraklar ajraldi. Birini tanlang.'],
    ],
    hint: {
      mousePointer: ['Pastga aylantiring', 'Aylantiring: kumush kuzovni qoplaydi', 'Diskni sichqoncha bilan burang yoki aylantiring', 'Aylantiring va oldinga uching', 'Mitti mashinani bosing yoki aylantiring', 'Qatlamni bosing. Yuqoriga aylantirsangiz, mashina yig‘iladi'],
      finger: ['Barmoqni yuqoriga suring', 'Suring: kumush kuzovni qoplaydi', 'Diskni barmoq bilan burang', 'Suring va oldinga uching', 'Mitti mashinani bosing yoki suring', 'Qatlamni bosing. Barmoqni pastga tortsangiz, mashina yig‘iladi'],
    },
    layer: [
      { title: 'Kuzov', description: 'Uzun kapot va pasayib boruvchi tom bitta uzluksiz egri chiziqda. Yuza suyuq metalldek yaltiraydi, tirqishlar bir xil.', r: ['Uzunligi', 'Balandligi', 'Tirqishlar'] },
      { title: 'Salon', description: 'Eshiklar, asboblar paneli va konsol bitta charm vannaga birlashgan. Chiroq chizig‘i butun panel bo‘ylab o‘tadi.', r: ['O‘rindiqlar', 'Rul diametri', 'Choklar'] },
      { title: 'G‘ildiraklar', description: 'To‘rtta g‘ildirak alyumin romga osilgan. Disk qanotchalari ortida teshikli tormoz diski va tilla rang support turadi.', r: ['Diametri', 'Disk qanotchalari', 'Support porshenlari'] },
    ],
    all: 'Hamma qatlam', sample: 'Namunaviy ma’lumot: sonlar shu 3D modeldan olingan', select: 'Qatlamni tanlash', pieces: ' ta',
  },
  en: {
    heading: 'What is behind the wheel?', kind: 'Sports coupe, seen from inside', path: 'Page sections',
    chapter: [
      ['Silhouette', 'A single white line picks the shoulder out of the dark.'],
      ['Body', 'Streams of liquid silver join and become the bodywork.'],
      ['Wheel', 'Nine blades open like a camera iris. This is the way in.'],
      ['Tunnel', 'Brake discs line up into a corridor. The cabin is ahead.'],
      ['Cabin', 'Leather seams, the steering wheel, and a tiny twin beyond the glass.'],
      ['Layers', 'Body, cabin and wheels come apart. Pick one.'],
    ],
    hint: {
      mousePointer: ['Scroll down', 'Scroll: silver covers the body', 'Turn the wheel with the mouse, or scroll', 'Scroll to fly forward', 'Click the tiny car, or scroll', 'Click a layer. Scroll up to put the car back together'],
      finger: ['Swipe up', 'Swipe: silver covers the body', 'Turn the wheel with your finger', 'Swipe to fly forward', 'Tap the tiny car, or swipe', 'Tap a layer. Swipe down to put the car back together'],
    },
    layer: [
      { title: 'Body', description: 'The long bonnet and falling roof share one unbroken curve. The surface shines like liquid metal and every gap is even.', r: ['Length', 'Height', 'Panel gaps'] },
      { title: 'Cabin', description: 'Doors, dashboard and console join into one leather tub. A line of light runs the full width of the dashboard.', r: ['Seats', 'Steering wheel', 'Stitches'] },
      { title: 'Wheels', description: 'Four wheels hang from an aluminium frame. Behind the blades sit a drilled brake disc and a golden caliper.', r: ['Diameter', 'Blades per wheel', 'Caliper pistons'] },
    ],
    all: 'All layers', sample: 'Sample data: figures come from this 3D model', select: 'Choose a layer', pieces: '',
  },
};
