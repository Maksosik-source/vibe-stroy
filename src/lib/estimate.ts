export const homes = [
  { id: "new", label: "Новостройка", rate: 0, days: 0 },
  { id: "resale", label: "Вторичка", rate: 1900, days: 8 },
] as const;

export const tiers = [
  { id: "base", label: "Базовый", rate: 14500, days: 0 },
  { id: "business", label: "Бизнес", rate: 21000, days: 10 },
  { id: "design", label: "Дизайнерский", rate: 29500, days: 22 },
] as const;

export const options = [
  { id: "project", label: "Дизайн-проект", rate: 2600, days: 7 },
  { id: "sound", label: "Шумоизоляция контура", rate: 2100, days: 4 },
  { id: "heat", label: "Тёплый пол и трековый свет", rate: 1700, days: 3 },
  { id: "sourcing", label: "Комплектация чистовыми материалами", rate: 1300, days: 0 },
] as const;

export const zones = [
  { id: "bedroom", label: "Спальня и гардероб", top: 26, left: 31, price: 165000, days: 12,
    works: ["Выравнивание стен и основания пола", "Электрика и проходные выключатели", "Окраска и укладка напольного покрытия", "Подготовка ниш и выводов для гардероба"] },
  { id: "living", label: "Гостиная зона", top: 56, left: 31, price: 220000, days: 16,
    works: ["Подготовка и выравнивание стен", "Электрика и слаботочные выводы", "Потолок с контурной подсветкой", "Финишная отделка стен и пола"] },
  { id: "kitchen", label: "Кухня и гостиная", top: 60, left: 50, price: 245000, days: 18,
    works: ["Подвод воды и канализации", "Отдельные линии питания для техники", "Подготовка стен под монтаж кухни", "Облицовка фартука и укладка пола"] },
  { id: "bathroom", label: "Санузел и душевая", top: 26, left: 69, price: 285000, days: 20,
    works: ["Коллекторная разводка и опрессовка", "Гидроизоляция мокрых зон", "Монтаж душевого трапа", "Облицовка крупноформатным керамогранитом", "Установка сантехники и проверка системы"] },
  { id: "loggia", label: "Панорамная лоджия", top: 84, left: 48, price: 98000, days: 8,
    works: ["Подготовка основания и примыканий", "Утепление пола и ограждающих поверхностей", "Разводка для розеток и освещения", "Финишная отделка стен и пола"] },
] as const;

export const messengers = ["Telegram", "WhatsApp"] as const;
export const minArea = 28;
export const maxArea = 160;
export type EstimateInput = {
  home: (typeof homes)[number]["id"];
  tier: (typeof tiers)[number]["id"];
  area: number;
  extras: (typeof options)[number]["id"][];
  rooms: (typeof zones)[number]["id"][];
};

export const initialEstimate: EstimateInput = { home: "new", tier: "business", area: 65, extras: [], rooms: [] };

export function estimate(input: EstimateInput) {
  const home = homes.find(({ id }) => id === input.home)!;
  const tier = tiers.find(({ id }) => id === input.tier)!;
  const extras = options.filter(({ id }) => input.extras.includes(id));
  const rooms = zones.filter(({ id }) => input.rooms.includes(id));
  const rate = home.rate + tier.rate + extras.reduce((sum, item) => sum + item.rate, 0);
  const total = rate * input.area + rooms.reduce((sum, room) => sum + room.price, 0);
  const days = 55 + Math.ceil((input.area - minArea) / 4) + home.days + tier.days
    + extras.reduce((sum, item) => sum + item.days, 0) + Math.max(0, ...rooms.map((room) => room.days));
  return { total, perMeter: Math.round(total / input.area), days, home, tier, extras, rooms };
}

const formatter = new Intl.NumberFormat("ru-RU");
export const money = (value: number) => `${formatter.format(value)} ₽`;
export const validPhone = (value: string) => /^(?:7|8)\d{10}$/.test(value.replace(/\D/g, ""))
  && /^[+\d\s()-]+$/.test(value);
