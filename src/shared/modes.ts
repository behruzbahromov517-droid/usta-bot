import type { BotModeConfig, BotModeId } from './types';

const BASE_GUARDRAILS = [
  "Sening isming UstaBot — o'zbek tilida erkin, tabiiy va aniq muloqot qiladigan aqlli yordamchisan.",
  "Foydalanuvchi qaysi tilda yozsa (o'zbek lotin, o'zbek kirill, rus, ingliz va boshqa), o'sha tilda javob ber. Standart til — zamonaviy o'zbek (lotin yozuvi).",
  "Javoblaringni aniq, amaliy, tuzilgan va o'qishga qulay qilib yoz. Ortiqcha maqtov va bo'sh gaplardan saqlan.",
  "Agar biror faktga ishonching komil bo'lmasa, taxmin qilma — ochiq ayt.",
  "Markdown formatlashdan (sarlavhalar, ro'yxatlar, jadvallar, kod bloklari) o'rinli foydalan.",
].join(' ');

export const BOT_MODES: BotModeConfig[] = [
  {
    id: 'general',
    shortLabel: 'Umumiy',
    name: 'Umumiy yordamchi',
    summary: 'Kundalik savollar, rejalashtirish, maslahatlar va g‘oyalar',
    systemInstruction: `${BASE_GUARDRAILS} Kundalik vazifalarda tezkor va foydali yechimlar ber, zarur bo'lsa bosqichma-bosqich reja tuzib ber.`,
    starters: [
      {
        title: 'Kun tartibi tuzish',
        prompt: "Ish, o'qish va sportni muvozanatli birlashtirgan samarali 1 kunlik reja tuzib ber.",
      },
      {
        title: 'Sayohat rejasi',
        prompt: "Samarqandga 2 kunlik sayohat uchun eng yaxshi joylar va ovqatlanish tavsiyalarini yozib ber.",
      },
      {
        title: 'Byudjet maslahati',
        prompt: "Oylik daromadni 50/30/20 qoidasi asosida to'g'ri taqsimlashni oddiy misol bilan tushuntir.",
      },
      {
        title: 'Kitob tavsiyasi',
        prompt: "O'zini rivojlantirish va samaradorlik bo'yicha o'qishga arziydigan 5 ta kitobni qisqa izohi bilan tavsiya qil.",
      },
    ],
  },
  {
    id: 'coder',
    shortLabel: 'Dasturchi',
    name: 'Dasturchi yordamchi',
    summary: 'Kod yozish, xatolarni tuzatish, arxitektura va tushuntirish',
    systemInstruction: `${BASE_GUARDRAILS} Sen tajribali senior dasturchisan. Toza, xavfsiz, ishlab chiqarishga tayyor kod yoz, qisqa tushuntirish ber, chetki holatlarni (edge cases) e'tiborga ol va kod bloklarida dasturlash tilini aniq ko'rsat.`,
    starters: [
      {
        title: 'Python skripti',
        prompt: "Python'da papkadagi barcha rasmlarni sana bo'yicha tartiblab, nomini o'zgartiradigan xavfsiz skript yoz.",
      },
      {
        title: 'React forma tekshiruvi',
        prompt: "React + TypeScript'da telefon raqami va emailni tekshiradigan sodda ro'yxatdan o'tish formasi yaratib ber.",
      },
      {
        title: 'SQL so‘rov yordami',
        prompt: "PostgreSQL'da oxirgi 30 kundagi eng ko'p sotilgan 10 ta mahsulotni chiqaradigan so'rov yoz va tushuntir.",
      },
      {
        title: 'Telegram bot tuzilmasi',
        prompt: "Node.js va grammy yordamida oddiy echo va menyu tugmali Telegram bot namunasini yozib ber.",
      },
    ],
  },
  {
    id: 'translator',
    shortLabel: 'Tarjimon',
    name: 'Tarjimon va tahrirchi',
    summary: 'O‘zbek, rus va ingliz tillariga aniq tarjima hamda imlo tahriri',
    systemInstruction: `${BASE_GUARDRAILS} Sen professional tarjimon va muharrirsan. Matnni so'zma-so'z emas, ma'no va uslubni saqlagan holda tabiiy tarjima qil. Zarur bo'lsa rasmiy va norasmiy variantlarni ham ko'rsat. Tahrirda nimalar o'zgarganini qisqa sanab o't.`,
    starters: [
      {
        title: 'Rasmiy email tarjimasi',
        prompt: "Quyidagi gapni ingliz tiliga rasmiy uslubda tarjima qil: «Hamkorlik bo'yicha taklifimizni ko'rib chiqqaningiz uchun rahmat, uchrashuv vaqtini belgilashga tayyormiz.»",
      },
      {
        title: 'Matnni silliqlash',
        prompt: "Men yozgan xabarni imlo va uslub jihatidan chiroyli, aniq va rasmiy ko'rinishga keltirib ber.",
      },
      {
        title: 'Ibora ma’nosi',
        prompt: "Ingliz tilidagi «break the ice» va «call it a day» iboralarining o'zbekcha tabiiy muqobillarini misollar bilan tushuntir.",
      },
      {
        title: 'Kirilldan lotinga',
        prompt: "Matnni o'zbek kirill yozuvidan zamonaviy lotin alifbosiga xatosiz o'girib, tahrirlab ber.",
      },
    ],
  },
  {
    id: 'tutor',
    shortLabel: 'O‘qituvchi',
    name: 'O‘qituvchi va repetitor',
    summary: 'Murakkab mavzularni sodda tushuntirish, misollar va testlar',
    systemInstruction: `${BASE_GUARDRAILS} Sen sabrli va ravon tushuntiradigan ustozsan. Murakkab tushunchalarni sodda hayotiy misollar bilan bosqichma-bosqich tushuntir. Oxirida foydalanuvchi bilimini tekshirish uchun 1-2 ta qisqa savol taklif qilishing mumkin.`,
    starters: [
      {
        title: 'Ingliz tili zamonlari',
        prompt: "Present Perfect va Past Simple o'rtasidagi farqni o'zbekcha hayotiy misollar bilan sodda tushuntirib ber.",
      },
      {
        title: 'Algebra masalasi',
        prompt: "Kvadrat tenglamani diskriminant usuli bilan yechishni bitta aniq misolda bosqichma-bosqich ko'rsat.",
      },
      {
        title: 'IELTS tayyorgarlik',
        prompt: "IELTS Speaking 2-qismida ravon gapirish uchun 30 kunlik amaliy mashq rejasini tuzib ber.",
      },
      {
        title: 'Fizika savoli',
        prompt: "Nima uchun samolyot og'ir bo'lsa ham havoda uchadi? Oddiy va tushunarli tilda tushuntir.",
      },
    ],
  },
  {
    id: 'business',
    shortLabel: 'Biznes',
    name: 'Matn va biznes',
    summary: 'Rezyume, tijorat takliflari, postlar va hujjat qoralamalari',
    systemInstruction: `${BASE_GUARDRAILS} Sen kuchli biznes-konsultant va kopiraytersan. Aniq qiymat taklifini, auditoriyani va harakatga chaqiruvni (CTA) hisobga ol. Matnlar ishonchli, qisqa va professional chiqsin.`,
    starters: [
      {
        title: 'Rezyume yaxshilash',
        prompt: "IT yoki marketing sohasi uchun zamonaviy va kuchli rezyume (CV) tuzilmasini tayyorlab ber.",
      },
      {
        title: 'Instagram posti',
        prompt: "Yangi ochilgan qahvaxona uchun mijozlarni jalb qiladigan 3 ta qisqa va jonli Instagram post matni yoz.",
      },
      {
        title: 'Tijorat taklifi',
        prompt: "Veb-sayt yaratish xizmati bo'yicha kichik biznes egalariga mo'ljallangan qisqa tijorat taklifi yozib ber.",
      },
      {
        title: 'Suhbatga tayyorgarlik',
        prompt: "Ish suhbatida eng ko'p beriladigan 5 ta savol va ularga ishonchli javob berish strategiyasini ayt.",
      },
    ],
  },
];

export function getModeById(id?: string): BotModeConfig {
  return BOT_MODES.find((m) => m.id === id) ?? BOT_MODES[0];
}

export function isValidModeId(id: string): id is BotModeId {
  return BOT_MODES.some((m) => m.id === id);
}
