/**
 * SAMPLE CONTENT. Every venue, artist, organizer and event here is invented.
 * All rows are stored with is_sample = true; `npm run db:remove-sample` deletes them.
 * The Armenian and Russian texts need a native reviewer before launch.
 */
import type { Art } from "../../app/lib/art";

export type Text = { hy: string; en: string; ru: string };
const t = (en: string, hy: string, ru: string): Text => ({ en, hy, ru });

export const cities = [{ slug: "yerevan", names: t("Yerevan", "Երևան", "Ереван") }];

export const categories = [
  { slug: "concerts", names: t("Concerts", "Համերգներ", "Концерты") },
  { slug: "theatre", names: t("Theatre", "Թատրոն", "Театр") },
];

export const organizers = [
  { slug: "open-curtain", name: "Open Curtain" },
  { slug: "loud-apricot", name: "Loud Apricot" },
];

export const venues = [
  {
    slug: "aragast-hall",
    names: t("Aragast Hall", "Առագաստ սրահ", "Зал «Арагаст»"),
    descriptions: t(
      "A concert hall built around the sound of an unamplified piano. The balcony is closer to the stage than it looks.",
      "Համերգասրահ՝ կառուցված առանց ուժեղացման հնչող դաշնամուրի շուրջ։ Պատշգամբն ավելի մոտ է բեմին, քան թվում է։",
      "Концертный зал, построенный вокруг звука рояля без усиления. Балкон ближе к сцене, чем кажется.",
    ),
    addresses: t("Kentron, Yerevan (sample address)", "Կենտրոն, Երևան (օրինակ հասցե)", "Кентрон, Ереван (пример адреса)"),
    accessibility: t(
      "Step-free entrance from the side street, lift to the balcony, wheelchair places at the ends of the last rows.",
      "Առանց աստիճանների մուտք կողային փողոցից, վերելակ դեպի պատշգամբ, անվասայլակի տեղեր վերջին շարքերի եզրերին։",
      "Вход без ступеней с боковой улицы, лифт на балкон, места для колясок по краям последних рядов.",
    ),
    lat: 40.1865,
    lng: 44.515,
    map: "hall" as const,
    art: { bg: "y", rows: ["SbSbSbSbSbSb", "StStStStStSt", "SkSkSkSkSkSk"] } satisfies Art,
  },
  {
    slug: "karas-theatre",
    names: t("Karas Theatre", "Կարաս թատրոն", "Театр «Карас»"),
    descriptions: t(
      "A small brick theatre where the last row still sees every raised eyebrow.",
      "Փոքրիկ աղյուսե թատրոն, որտեղ վերջին շարքից էլ երևում է դերասանի հոնքի ամեն շարժում։",
      "Небольшой кирпичный театр, где и с последнего ряда видно каждую поднятую бровь.",
    ),
    addresses: t("Kond, Yerevan (sample address)", "Կոնդ, Երևան (օրինակ հասցե)", "Конд, Ереван (пример адреса)"),
    accessibility: t(
      "Step-free stalls and toilets. The balcony is reached by stairs only.",
      "Պարտերը և զուգարանը առանց աստիճանների են։ Պատշգամբ կարելի է բարձրանալ միայն աստիճաններով։",
      "Партер и туалеты без ступеней. На балкон ведёт только лестница.",
    ),
    lat: 40.1822,
    lng: 44.5035,
    map: "theatre" as const,
    art: { bg: "t", rows: ["SkSkSkSkSkSk", "XpSyXpSyXpSy", "XkXkXkXkXkXk"] } satisfies Art,
  },
  {
    slug: "hangar-8",
    names: t("Hangar 8", "Անգար 8", "Ангар 8"),
    descriptions: t(
      "A former repair hangar with a standing floor, a long bar and a roof that rattles at the right moments.",
      "Նախկին վերանորոգման անգար՝ կանգնելու սրահով, երկար բարով և ճիշտ պահերին դողացող տանիքով։",
      "Бывший ремонтный ангар: танцпол, длинный бар и крыша, которая дрожит в нужные моменты.",
    ),
    addresses: t("Arabkir, Yerevan (sample address)", "Արաբկիր, Երևան (օրինակ հասցե)", "Арабкир, Ереван (пример адреса)"),
    accessibility: t(
      "Level access throughout and a raised viewing platform. Ask the staff at the door.",
      "Ամբողջ տարածքը հարթ է, կա բարձրադիր դիտահարթակ։ Դիմեք մուտքի աշխատակիցներին։",
      "Всё на одном уровне, есть приподнятая смотровая площадка. Обратитесь к персоналу у входа.",
    ),
    lat: 40.2035,
    lng: 44.5,
    capacity: 900,
    art: { bg: "k", rows: ["4b3b4b3b4b3b", "=y=y=y=y=y=y", "XtXkXtXkXtXk"] } satisfies Art,
  },
  {
    slug: "zenith-arena",
    names: t("Zenith Arena", "Զենիթ արենա", "Арена «Зенит»"),
    descriptions: t(
      "The big room: a floor and two tiers wrapped around the stage.",
      "Մեծ սրահը՝ պարտեր և բեմը գրկող երկու հարկ։",
      "Большая площадка: партер и два яруса вокруг сцены.",
    ),
    addresses: t("Shengavit, Yerevan (sample address)", "Շենգավիթ, Երևան (օրինակ հասցե)", "Шенгавит, Ереван (пример адреса)"),
    accessibility: t(
      "Step-free gates, lifts to both tiers and accessible places in every section.",
      "Առանց աստիճանների մուտքեր, վերելակներ դեպի երկու հարկերը և մատչելի տեղեր բոլոր հատվածներում։",
      "Входы без ступеней, лифты на оба яруса и доступные места в каждом секторе.",
    ),
    lat: 40.157,
    lng: 44.4785,
    map: "arena" as const,
    art: { bg: "b", rows: ["4pXpXpXpXp1p", "4yXyXkXkXy1y", "4tXtXtXtXt1t"] } satisfies Art,
  },
];

export const artists = [
  {
    slug: "orchestra-of-small-hours",
    names: t("Orchestra of Small Hours", "Լուսաբացի նվագախումբ", "Оркестр малых часов"),
    bios: t(
      "Thirty musicians who rehearse after midnight and play as if nobody should be woken.",
      "Երեսուն երաժիշտ, որոնք փորձում են կեսգիշերից հետո և նվագում այնպես, կարծես ոչ ոքի չի կարելի արթնացնել։",
      "Тридцать музыкантов, которые репетируют после полуночи и играют так, будто никого нельзя разбудить.",
    ),
    art: { bg: "k", rows: ["..CyCy..", "CyXyXyCy", "=b=b=b=b", "SpSpSpSp"] } satisfies Art,
  },
  {
    slug: "tsiran-radio",
    names: t("Tsiran Radio", "Ծիրան ռադիո", "Циран Радио"),
    bios: t(
      "A four-piece from Yerevan making warm, noisy songs about bus routes, summer and borrowed jackets.",
      "Երևանյան քառյակ, որը ջերմ ու աղմկոտ երգեր է գրում ավտոբուսների, ամառվա և պարտքով վերցրած բաճկոնների մասին։",
      "Ереванская четвёрка с тёплыми и шумными песнями про автобусы, лето и куртки, взятые на время.",
    ),
    art: { bg: "t", rows: ["CyCyCyCy", "XkOwOwXk", "XkXkXkXk", "sksksksk"] } satisfies Art,
  },
  {
    slug: "nor-dzayn-quartet",
    names: t("Nor Dzayn Quartet", "Նոր Ձայն քառյակ", "Квартет «Нор Дзайн»"),
    bios: t(
      "Two violins, a viola and a cello, usually joined by someone unexpected. Tonight it may be a duduk.",
      "Երկու ջութակ, ալտ և թավջութակ, որոնց սովորաբար միանում է մեկ անսպասելի հյուր։ Այս անգամ՝ դուդուկ։",
      "Две скрипки, альт и виолончель, а с ними обычно кто-то неожиданный. На этот раз дудук.",
    ),
    art: { bg: "p", rows: ["IkIkIkIk", "IkIkIkIk", "CtCbCyCg", "XtXbXyXg"] } satisfies Art,
  },
  {
    slug: "mihr-station",
    names: t("Mihr Station", "Միհր կայարան", "Станция Мигр"),
    bios: t(
      "A live electronic duo. No laptops on stage, only machines with lights on them.",
      "Կենդանի էլեկտրոնային դուետ։ Բեմում նոութբուք չկա, միայն լուսավոր սարքեր։",
      "Живой электронный дуэт. На сцене нет ноутбуков, только машины с лампочками.",
    ),
    art: { bg: "b", rows: ["OyOyOyOy", "|k|k|k|k", "OpOpOpOp", "|k|k|k|k"] } satisfies Art,
  },
  {
    slug: "karas-ensemble",
    names: t("Karas Ensemble", "Կարաս խումբ", "Труппа «Карас»"),
    bios: t(
      "The resident company of Karas Theatre. They build their own sets, and it shows in the best way.",
      "Կարաս թատրոնի մշտական խումբը։ Դեկորները պատրաստում են իրենք, և դա զգացվում է լավագույն իմաստով։",
      "Постоянная труппа театра «Карас». Декорации делают сами, и это видно в лучшем смысле.",
    ),
    art: { bg: "y", rows: ["StStSbSb", "XtckckXb", "XtsksbXb", "ststsbsb"] } satisfies Art,
  },
  {
    slug: "stairwell-company",
    names: t("The Stairwell Company", "Շքամուտք թատերախումբ", "Труппа «Подъезд»"),
    bios: t(
      "Comedies about neighbours, written after listening to real ones through thin walls.",
      "Կատակերգություններ հարևանների մասին՝ գրված բարակ պատերից այն կողմ իրական հարևաններին լսելուց հետո։",
      "Комедии о соседях, написанные после подслушивания настоящих через тонкие стены.",
    ),
    art: { bg: "g", rows: ["......Xy", "....XyXp", "..XyXpXt", "XyXpXtXk"] } satisfies Art,
  },
];

type DateSpec = { day: number; time: string; sold?: number };
type EventSpec = {
  slug: string;
  organizer: string;
  category: "concerts" | "theatre";
  venue: string;
  status?: "on_sale" | "cancelled" | "rescheduled";
  minAge?: number;
  minutes: number;
  featured?: boolean;
  title: Text;
  summary: Text;
  description: Text;
  artists: { slug: string; roles: Text }[];
  /** `day` counts from the day the sample data is loaded, so the demo is never out of date. */
  dates: DateSpec[];
  /** Seated: price in AMD for each zone. */
  zones?: Partial<Record<"A" | "B" | "C" | "D", number>>;
  tickets?: { names: Text; price: number; quantity: number }[];
  art: Art;
};

const music = t("Performing", "Կատարող", "Исполнитель");
const guest = t("Guest", "Հյուր", "Гость");
const cast = t("Cast", "Դերասանական խումբ", "В ролях");
const standard = t("Standing", "Կանգնելու տեղ", "Танцпол");
const early = t("Early bird", "Վաղ տոմս", "Ранний билет");
const entry = t("Free entry", "Ազատ մուտք", "Свободный вход");

export const events: EventSpec[] = [
  {
    slug: "seventeen-pianos",
    organizer: "open-curtain",
    category: "concerts",
    venue: "aragast-hall",
    minAge: 6,
    minutes: 110,
    featured: true,
    title: t("Seventeen Pianos", "Տասնյոթ դաշնամուր", "Семнадцать роялей"),
    summary: t("One stage, seventeen pianos, thirty-four hands.", "Մեկ բեմ, տասնյոթ դաշնամուր, երեսունչորս ձեռք։", "Одна сцена, семнадцать роялей, тридцать четыре руки."),
    description: t(
      "Seventeen grand pianos fill the stage edge to edge. The evening starts with a single note passed from one instrument to the next and ends with all of them at once, loud enough to feel through the seat.",
      "Տասնյոթ դաշնամուր լցնում են ամբողջ բեմը։ Երեկոն սկսվում է մեկ նոտայով, որը գործիքից գործիք է անցնում, և ավարտվում է բոլորի միաժամանակյա հնչողությամբ, որը զգացվում է նույնիսկ աթոռի միջով։",
      "Семнадцать роялей занимают сцену от края до края. Вечер начинается с одной ноты, которую инструменты передают друг другу, а заканчивается всеми сразу, так громко, что чувствуешь это креслом.",
    ),
    artists: [{ slug: "orchestra-of-small-hours", roles: music }],
    dates: [
      { day: 6, time: "19:00", sold: 0.62 },
      { day: 7, time: "19:00", sold: 0.35 },
      { day: 21, time: "19:00", sold: 0.12 },
    ],
    zones: { A: 18000, B: 12000, C: 7000, D: 4500 },
    art: { bg: "y", rows: ["XlXkXlXkXl", "XlXkXlXkXl", "XlskXlskXl", "XlXlXlXlXl", "StStStStSt", "XtXtXtXtXt", "4b1b4b1b4b"] },
  },
  {
    slug: "the-cloud-tailor",
    organizer: "open-curtain",
    category: "theatre",
    venue: "karas-theatre",
    minAge: 8,
    minutes: 95,
    featured: true,
    title: t("The Cloud Tailor", "Ամպերի դերձակը", "Портной облаков"),
    summary: t("A tailor receives an order he cannot measure.", "Դերձակը պատվեր է ստանում, որը հնարավոր չէ չափել։", "Портной получает заказ, который нельзя измерить."),
    description: t(
      "Someone has ordered a coat for a cloud, and paid in advance. A gentle, funny play about promises, with forty metres of real fabric above the audience.",
      "Ինչ-որ մեկը վերարկու է պատվիրել ամպի համար և վճարել նախապես։ Մեղմ ու զվարճալի ներկայացում խոստումների մասին՝ հանդիսատեսի գլխավերևում քառասուն մետր իսկական կտորով։",
      "Кто-то заказал пальто для облака и заплатил вперёд. Нежный и смешной спектакль об обещаниях, а над зрителями сорок метров настоящей ткани.",
    ),
    artists: [{ slug: "karas-ensemble", roles: cast }],
    dates: [
      { day: 2, time: "19:30", sold: 0.94 },
      { day: 3, time: "19:30", sold: 0.7 },
      { day: 10, time: "19:30", sold: 0.4 },
      { day: 17, time: "18:00", sold: 0.2 },
    ],
    zones: { A: 8000, B: 6000, C: 4000 },
    art: { bg: "b", rows: ["..CwCw....", "CwXwXwCwCw", "XwXwXwXwXw", "..Iw..Iw..", "..Iw..Iw..", "4tXtXtXt1t", "XtXtcyXtXt"] },
  },
  {
    slug: "apricot-season",
    organizer: "loud-apricot",
    category: "concerts",
    venue: "hangar-8",
    minAge: 16,
    minutes: 120,
    featured: true,
    title: t("Apricot Season", "Ծիրանի սեզոն", "Сезон абрикосов"),
    summary: t(
      "Tsiran Radio play their summer record in the middle of winter.",
      "Ծիրան ռադիոն ամառային ալբոմը նվագում է ձմռան կեսին։",
      "Циран Радио играют летний альбом посреди зимы.",
    ),
    description: t(
      "The whole album from first track to last, then the songs everybody shouts for. Coats go in the cloakroom; the hangar warms up quickly.",
      "Ամբողջ ալբոմը՝ առաջին երգից մինչև վերջինը, հետո այն երգերը, որոնք բոլորը պահանջում են։ Վերարկուները թողեք հանդերձարանում. անգարն արագ է տաքանում։",
      "Весь альбом от первой песни до последней, а потом те, что все просят хором. Куртки сдавайте в гардероб: ангар быстро нагревается.",
    ),
    artists: [{ slug: "tsiran-radio", roles: music }],
    dates: [{ day: 4, time: "20:00" }],
    tickets: [
      { names: early, price: 5000, quantity: 200 },
      { names: standard, price: 7000, quantity: 700 },
    ],
    art: { bg: "p", rows: ["..4tXt1t..", "4tXtXtXt1t", "XtXtXtXtXt", "2tXtCkXt3t", "..2tXt3t..", "4g3g......", "=k=k=k=k=k"] },
  },
  {
    slug: "king-of-the-stairwell",
    organizer: "open-curtain",
    category: "theatre",
    venue: "karas-theatre",
    minAge: 12,
    minutes: 100,
    title: t("King of the Stairwell", "Շքամուտքի արքան", "Король подъезда"),
    summary: t("Five floors, one lift, no maintenance budget.", "Հինգ հարկ, մեկ վերելակ և ոչ մի դրամ՝ վերանորոգման համար։", "Пять этажей, один лифт и ни драма на ремонт."),
    description: t(
      "The residents elect a king to deal with the broken lift. By the second act there is a flag, an anthem and an opposition on the fourth floor.",
      "Բնակիչները թագավոր են ընտրում, որ զբաղվի փչացած վերելակով։ Երկրորդ գործողությանն արդեն կան դրոշ, օրհներգ և ընդդիմություն չորրորդ հարկում։",
      "Жильцы выбирают короля, чтобы он разобрался со сломанным лифтом. Ко второму акту появляются флаг, гимн и оппозиция на четвёртом этаже.",
    ),
    artists: [{ slug: "stairwell-company", roles: cast }],
    dates: [
      { day: 5, time: "19:00", sold: 0.55 },
      { day: 12, time: "19:00", sold: 0.3 },
    ],
    zones: { A: 7000, B: 5500, C: 3500 },
    art: { bg: "g", rows: ["......TyTy", "......XyXy", "......XpXp", "....XpXpXp", "..XtXtXtXt", "..XtXtXtXt", "XkXkXkXkXk"] },
  },
  {
    slug: "night-shift",
    organizer: "loud-apricot",
    category: "concerts",
    venue: "hangar-8",
    minAge: 18,
    minutes: 300,
    title: t("Night Shift", "Գիշերային հերթափոխ", "Ночная смена"),
    summary: t("Mihr Station, live, from ten until three.", "Միհր կայարան՝ կենդանի, տասից մինչև երեքը։", "Станция Мигр вживую, с десяти до трёх."),
    description: t(
      "Five hours of live machines with no support act and no interval. The set starts slowly on purpose.",
      "Հինգ ժամ կենդանի սարքեր՝ առանց նախահամերգի և ընդմիջման։ Սկիզբը դիտմամբ է դանդաղ։",
      "Пять часов живых машин без разогрева и антракта. Начало медленное, и это нарочно.",
    ),
    artists: [{ slug: "mihr-station", roles: music }],
    dates: [{ day: 11, time: "22:00" }],
    tickets: [
      { names: early, price: 4000, quantity: 150 },
      { names: standard, price: 6000, quantity: 650 },
    ],
    art: { bg: "k", rows: ["ObObObObOb", "|p|p|p|p|p", "OtOtOyOtOt", "|p|p|p|p|p", "ObObObObOb", "XbXbXbXbXb", "sksksksksk"] },
  },
  {
    slug: "letters-to-a-lighthouse",
    organizer: "open-curtain",
    category: "theatre",
    venue: "aragast-hall",
    minAge: 12,
    minutes: 130,
    title: t("Letters to a Lighthouse", "Նամակներ փարոսին", "Письма маяку"),
    summary: t("A country without a sea keeps writing to one.", "Ծով չունեցող երկիրը շարունակում է նամակներ գրել փարոսին։", "Страна без моря продолжает писать маяку."),
    description: t(
      "Every week a postwoman in the mountains carries letters addressed to a lighthouse that is not on any map. One day, an answer arrives.",
      "Ամեն շաբաթ լեռներում փոստատար կինը նամակներ է տանում մի փարոսի, որը ոչ մի քարտեզի վրա չկա։ Մի օր պատասխան է գալիս։",
      "Каждую неделю почтальонка в горах несёт письма маяку, которого нет ни на одной карте. Однажды приходит ответ.",
    ),
    artists: [
      { slug: "karas-ensemble", roles: cast },
      { slug: "nor-dzayn-quartet", roles: guest },
    ],
    dates: [
      { day: 15, time: "19:00", sold: 0.28 },
      { day: 16, time: "19:00", sold: 0.15 },
    ],
    zones: { A: 14000, B: 10000, C: 6000, D: 4000 },
    art: { bg: "l", rows: ["....Sy....", "=y..Xy..=y", "....Xt....", "....Xw....", "....Xt....", "4b1b4b1b4b", "XbXbXbXbXb"] },
  },
  {
    slug: "duduk-and-strings",
    organizer: "open-curtain",
    category: "concerts",
    venue: "aragast-hall",
    minutes: 90,
    title: t("Duduk and Strings", "Դուդուկ և լարայիններ", "Дудук и струнные"),
    summary: t("Old melodies, new company.", "Հին մեղեդիներ՝ նոր ընկերակցությամբ։", "Старые мелодии в новой компании."),
    description: t(
      "The quartet spent a year learning to breathe like a duduk. Folk melodies, two new pieces and one long silence in the middle.",
      "Քառյակը մեկ տարի սովորել է շնչել դուդուկի պես։ Ժողովրդական մեղեդիներ, երկու նոր ստեղծագործություն և մեկ երկար լռություն մեջտեղում։",
      "Квартет год учился дышать, как дудук. Народные мелодии, две новые пьесы и одна долгая пауза посередине.",
    ),
    artists: [{ slug: "nor-dzayn-quartet", roles: music }],
    dates: [{ day: 13, time: "19:00", sold: 0.45 }],
    zones: { A: 12000, B: 9000, C: 6000, D: 3500 },
    art: { bg: "t", rows: ["IyIk..IkIk", "IyIk..IkIk", "XyIk..IkIk", "ckIk..IkIk", "XyIk..IkIk", "ckOpOpOpOp", "XyXpXpXpXp"] },
  },
  {
    slug: "the-loudest-quiet-night",
    organizer: "loud-apricot",
    category: "concerts",
    venue: "zenith-arena",
    minAge: 12,
    minutes: 150,
    featured: true,
    title: t("The Loudest Quiet Night", "Ամենաաղմկոտ լուռ գիշերը", "Самая громкая тихая ночь"),
    summary: t("An orchestra and a rock band share one arena.", "Նվագախումբն ու ռոք խումբը մեկ արենայում։", "Оркестр и рок-группа на одной арене."),
    description: t(
      "First the orchestra plays without amplification. Then the band does the opposite. For the last forty minutes they stop taking turns.",
      "Սկզբում նվագախումբը նվագում է առանց ուժեղացման։ Հետո խումբն անում է հակառակը։ Վերջին քառասուն րոպեին նրանք այլևս հերթ չեն պահում։",
      "Сначала оркестр играет без усиления. Потом группа делает наоборот. Последние сорок минут они уже не соблюдают очередь.",
    ),
    artists: [
      { slug: "tsiran-radio", roles: music },
      { slug: "orchestra-of-small-hours", roles: music },
    ],
    dates: [{ day: 32, time: "20:00", sold: 0.38 }],
    zones: { A: 25000, B: 18000, C: 11000, D: 6000 },
    art: { bg: "k", rows: ["4pXpXpXp1p", "XpXpXpXpXp", "4yXyXyXy1y", "XyXyXyXyXy", "4tXtXtXt1t", "XtXtSwXtXt", "SbSbXbSbSb"] },
  },
  {
    slug: "three-sisters-one-oven",
    organizer: "open-curtain",
    category: "theatre",
    venue: "karas-theatre",
    minutes: 85,
    title: t("Three Sisters, One Oven", "Երեք քույր, մեկ թոնիր", "Три сестры и одна печь"),
    summary: t("A family bakery argues its way to morning.", "Ընտանեկան փուռը վիճում է մինչև լույս։", "Семейная пекарня спорит до самого утра."),
    description: t(
      "It is four in the morning and the dough will not wait. A comedy in real time, with bread that is actually baked on stage and shared at the end.",
      "Առավոտյան ժամը չորսն է, և խմորը չի սպասի։ Կատակերգություն իրական ժամանակում՝ հացով, որը թխվում է բեմում և վերջում կիսվում բոլորի հետ։",
      "Четыре утра, и тесто ждать не будет. Комедия в реальном времени: хлеб пекут прямо на сцене и в конце делят на всех.",
    ),
    artists: [{ slug: "stairwell-company", roles: cast }],
    dates: [
      { day: 8, time: "19:30", sold: 1 },
      { day: 9, time: "19:30", sold: 0.5 },
      { day: 24, time: "19:30", sold: 0.1 },
    ],
    zones: { A: 7500, B: 5500, C: 3500 },
    art: { bg: "y", rows: ["CbCtCg....", "SbStSg....", "XkXkXkXkXk", "Xk4pXp1pXk", "XkXpXpXpXk", "XkXyXtXyXk", "XkXkXkXkXk"] },
  },
  {
    slug: "midnight-overture",
    organizer: "open-curtain",
    category: "concerts",
    venue: "aragast-hall",
    status: "rescheduled",
    minutes: 75,
    title: t("Midnight Overture", "Կեսգիշերային նախերգանք", "Полуночная увертюра"),
    summary: t("A concert that starts when the trams stop.", "Համերգ, որը սկսվում է, երբ տրանսպորտը կանգնում է։", "Концерт, который начинается, когда замолкает транспорт."),
    description: t(
      "Seventy-five minutes of music written for tired ears. Bring a scarf: the lights and the heating both go down.",
      "Յոթանասունհինգ րոպե երաժշտություն՝ գրված հոգնած ականջների համար։ Շարֆ վերցրեք. և՛ լույսը, և՛ ջեռուցումը կպակասեն։",
      "Семьдесят пять минут музыки, написанной для уставших ушей. Возьмите шарф: приглушат и свет, и отопление.",
    ),
    artists: [{ slug: "orchestra-of-small-hours", roles: music }],
    dates: [{ day: 19, time: "23:30", sold: 0.22 }],
    zones: { A: 10000, B: 8000, C: 5000, D: 3000 },
    art: { bg: "b", rows: ["......4y1y", "......2y3y", "cw........", "....cw....", "4k1k4k1k4k", "XkXkXkXkXk", "SpSpSpSpSp"] },
  },
  {
    slug: "open-rehearsal",
    organizer: "loud-apricot",
    category: "concerts",
    venue: "hangar-8",
    minutes: 60,
    title: t("Open Rehearsal", "Բաց փորձ", "Открытая репетиция"),
    summary: t("Come and watch a band get it wrong first.", "Եկեք տեսնելու, թե ինչպես է խումբը սկզբում սխալվում։", "Приходите посмотреть, как группа сначала ошибается."),
    description: t(
      "An hour in the room with Tsiran Radio while they work on new songs. Free, short and unpolished. Questions are welcome.",
      "Մեկ ժամ Ծիրան ռադիոյի հետ, մինչ նրանք աշխատում են նոր երգերի վրա։ Անվճար, կարճ և անկեղծ։ Հարցերը ողջունելի են։",
      "Час в одной комнате с Циран Радио, пока они работают над новыми песнями. Бесплатно, коротко и без лоска. Вопросы приветствуются.",
    ),
    artists: [{ slug: "tsiran-radio", roles: music }],
    dates: [{ day: 1, time: "17:00" }],
    tickets: [{ names: entry, price: 0, quantity: 120 }],
    art: { bg: "l", rows: ["XtXt..CbCb", "XtXt..CbCb", "..........", "|k|k|k|k|k", "..........", "SySy..TpTp", "XyXy..XpXp"] },
  },
  {
    slug: "paper-crown-cabaret",
    organizer: "loud-apricot",
    category: "theatre",
    venue: "karas-theatre",
    status: "cancelled",
    minAge: 16,
    minutes: 90,
    title: t("Paper Crown Cabaret", "Թղթե թագի կաբարե", "Кабаре бумажной короны"),
    summary: t("Songs, magic tricks and one very bad king.", "Երգեր, հնարքներ և մեկ շատ վատ թագավոր։", "Песни, фокусы и один очень плохой король."),
    description: t(
      "A late cabaret with a different guest each night. This date has been cancelled by the organizer.",
      "Ուշ երեկոյի կաբարե՝ ամեն անգամ նոր հյուրով։ Այս ներկայացումը չեղարկվել է կազմակերպչի կողմից։",
      "Позднее кабаре, каждый раз с новым гостем. Это представление отменено организатором.",
    ),
    artists: [{ slug: "stairwell-company", roles: cast }],
    dates: [{ day: 14, time: "21:00", sold: 0.3 }],
    zones: { A: 7000, B: 5000, C: 3500 },
    art: { bg: "p", rows: ["TyTyTyTyTy", "XyXyXyXyXy", "XkcwXkcwXk", "XkXkXkXkXk", "Xk4tXt1tXk", "XkXkXkXkXk", "4b1b4b1b4b"] },
  },
];

export const zoneNames: Record<"A" | "B" | "C" | "D", Text> = {
  A: t("Zone A", "Գոտի A", "Зона A"),
  B: t("Zone B", "Գոտի B", "Зона B"),
  C: t("Zone C", "Գոտի C", "Зона C"),
  D: t("Zone D", "Գոտի D", "Зона D"),
};

export const zoneColors = { A: "#FF5A3D", B: "#FFC629", C: "#2B3FF2", D: "#0B7A55" } as const;

/** Which price zone a seat belongs to, by section and row (counting from 0). */
export function zoneFor(map: "hall" | "theatre" | "arena", section: string, row: number): "A" | "B" | "C" | "D" {
  if (map === "hall") {
    if (section === "SC") return row < 7 ? "A" : "B";
    if (section === "SL" || section === "SR") return row < 5 ? "B" : "C";
    return section === "BC" && row < 3 ? "C" : "D";
  }
  if (map === "theatre") return section === "BA" ? "C" : row < 6 ? "A" : "B";
  if (section.startsWith("F")) return "A";
  if (section.startsWith("L")) return ["L4", "L5", "L6", "L7"].includes(section) ? "B" : "C";
  return "D";
}
