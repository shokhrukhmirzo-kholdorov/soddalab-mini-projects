// Invented papers: title | English title | authors | year | status | how many works cite it
// status: n published, t in review, h revising, q draft
export const PAPERS = `
Tuproq namligini arzon datchik bilan o‘lchash|Measuring soil moisture with a low-cost sensor|N. Qodirova, S. Ergashev|2019|n|21
Tomchilatib sug‘orishda bosim taqsimoti|Pressure distribution in drip irrigation|S. Ergashev|2018|n|33
Paxta bargidagi dog‘larni suratdan aniqlash|Detecting cotton leaf spots from photographs|D. Hamroyev, N. Qodirova|2021|n|46
Orol tubidagi tuz changining ko‘chishi|Transport of salt dust from the Aral seabed|G. Allaberganova|2017|n|58
Qadimiy qo‘lyozmalarni raqamlashtirish tartibi|A workflow for digitising old manuscripts|M. Sodiqov, L. Rahmonova|2020|n|18
Quyosh paneli sirtidagi changning ta’siri|The effect of dust on solar panel surfaces|J. To‘rayev|2019|n|29
Mahalliy so‘zlashuv nutqini matnga o‘girish|Transcribing regional spoken language|L. Rahmonova, A. Yo‘ldoshev|2023|t|34
Zilzila to‘lqinining past qavatli uyga ta’siri|Earthquake waves in low-rise housing|B. Nazarov|2018|n|24
Issiqxonada karbonat angidrid me’yori|Carbon dioxide levels in greenhouses|Z. Umarova|2022|n|9
Buloq suvidagi minerallar xaritasi|A map of minerals in spring water|G. Allaberganova, B. Nazarov|2020|n|14
Maktab laboratoriyasi uchun ochiq tajribalar|Open experiments for school laboratories|H. Olimov|2021|n|12
Shahar daraxtlarining soya xaritasi|A shade map of city trees|Z. Umarova, J. To‘rayev|2023|h|6
Ipak tolasining cho‘zilishga chidamliligi|Tensile strength of silk fibre|R. Saidova|2016|n|27
Tog‘ yo‘llarida ko‘chki xavfini baholash|Assessing landslide risk on mountain roads|B. Nazarov, O. Karimjonov|2022|n|11
Kichik sinflarda o‘qish tezligini kuzatish|Tracking reading speed in early grades|H. Olimov, L. Rahmonova|2019|n|16
Muzlik erishini sun’iy yo‘ldoshdan o‘lchash|Measuring glacier melt from satellites|O. Karimjonov|2020|n|39
Sut mahsulotlarida haroratni uzluksiz qayd etish|Continuous temperature logging for dairy|R. Saidova|2024|q|0
Eski shahar devorlaridagi namlik|Moisture in old city walls|M. Sodiqov|2018|n|13
Asalarilar uyasidagi tovushni tahlil qilish|Analysing sound inside a beehive|A. Yo‘ldoshev, Z. Umarova|2022|n|22
Yer osti suvi sathining mavsumiy modeli|A seasonal model of groundwater level|G. Allaberganova|2023|t|17
Bug‘doy donini rang bo‘yicha saralash|Sorting wheat grain by colour|D. Hamroyev|2020|n|15
Tibbiy matnlardagi qisqartmalar lug‘ati|A glossary of abbreviations in medical texts|L. Rahmonova|2024|h|3
Kanal suvidagi loyqani kamera bilan kuzatish|Watching canal sediment with a camera|S. Ergashev, D. Hamroyev|2024|q|0
Yozgi issiqda sinf xonasini sovitish|Cooling classrooms in summer heat|J. To‘rayev, H. Olimov|2021|n|10
Kulolchilik loyining pishish harorati|Firing temperature of pottery clay|M. Sodiqov, R. Saidova|2017|n|19
Avtobus kelish vaqtini oldindan aytish|Predicting bus arrival times|A. Yo‘ldoshev|2022|n|8
Yong‘oq po‘stlog‘idan suv filtri|A water filter from walnut shells|R. Saidova, Z. Umarova|2023|h|5
Tungi osmon yorug‘ligini o‘lchash|Measuring night sky brightness|O. Karimjonov|2021|n|7
Qishloq yo‘llarida chuqurlarni aniqlash|Detecting potholes on rural roads|D. Hamroyev, A. Yo‘ldoshev|2024|q|0
Shamol tezligining kunlik tebranishi|Daily variation of wind speed|J. To‘rayev|2017|n|12
Dorivor o‘simliklar gerbariysi|A herbarium of medicinal plants|Z. Umarova|2016|n|20
Bolalar nutqidagi tovushlar tartibi|The order of sounds in children’s speech|L. Rahmonova, H. Olimov|2024|q|0
Suv omboridagi bug‘lanishni kamaytirish|Reducing evaporation from reservoirs|G. Allaberganova, S. Ergashev|2024|h|2
Eshik oldidagi havo sifatini o‘lchash|Measuring air quality at the doorstep|N. Qodirova|2023|n|4
Meva quritishda issiq havo oqimi|Hot air flow in fruit drying|N. Qodirova, J. To‘rayev|2024|q|0
Kutubxona kitoblarini tez topish usuli|A faster way to find library books|M. Sodiqov, A. Yo‘ldoshev|2024|q|0`.trim().split('\n').map((q, i) => {
  const [uz, en, author, year, h, n] = q.split('|');
  return { i, uz, en, author, year: +year, standing: { n: 'published', t: 'inReview', h: 'revising', q: 'draft' }[h], n: +n };
});

// titles of the outside works: made from a topic and an approach
export const TOPIC = [['Suv sarfi', 'water use'], ['Tuproq sho‘rlanishi', 'soil salinity'], ['Nutq yozuvlari', 'speech recordings'], ['Havo harorati', 'air temperature'], ['Qo‘lyozma matnlar', 'manuscript texts'], ['Zilzila qaydlari', 'seismic records'], ['Hosil prognozi', 'harvest forecasts'], ['Yo‘l suratlari', 'road imagery'], ['Datchik xatosi', 'sensor error'], ['Tola sifati', 'fibre quality'], ['Quyosh nuri', 'solar radiation'], ['O‘quvchi kundaligi', 'student journals'], ['Sun’iy yo‘ldosh suratlari', 'satellite images'], ['Yer osti qatlamlari', 'underground layers'], ['Changli havo', 'dusty air'], ['Lug‘at tuzish', 'dictionary building']];
export const APPROACH = [['qiyosiy tahlil', 'a comparative analysis of'], ['dala kuzatuvlari', 'field observations of'], ['yangi o‘lchov usuli', 'a new way to measure'], ['ochiq ma’lumotlar to‘plami', 'an open dataset of'], ['o‘n yillik natijalar', 'ten years of results on'], ['mashinali o‘rganish yordamida', 'machine learning for'], ['sharh va savollar', 'a review of'], ['kichik tajriba', 'a small experiment on'], ['mintaqaviy xarita', 'a regional map of'], ['aniqlikni oshirish', 'improving accuracy for'], ['amaliy qo‘llanma', 'a practical guide to']];
export const FIRST_NAME = ['A.', 'B.', 'D.', 'F.', 'G.', 'I.', 'K.', 'M.', 'N.', 'O.', 'S.', 'U.', 'Z.'];
export const LAST_NAME = ['Abdullin', 'Berdiyev', 'Choriyeva', 'Davletova', 'Eshmatov', 'Fozilova', 'G‘aniyev', 'Haydarov', 'Ismatova', 'Jalolov', 'Kenjayeva', 'Latipov', 'Mirzayeva', 'Norqulov', 'Ochilova', 'Po‘latov', 'Ravshanova', 'Sharipov', 'Tillayeva', 'Vohidov', 'Yusupova', 'Ziyodov'];
