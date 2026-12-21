import { z } from "zod";
const name = z.string().trim().min(1).max(70),
  color = z.string().regex(/^#[0-9a-f]{6}$/i),
  image = z
    .string()
    .max(110000)
    .regex(/^(data:image\/webp;base64,[a-zA-Z0-9+/=]+)?$/);
const style = z.object({
  name,
  kind: z.number().int().min(0).max(5),
  primary: color,
  bg: color,
  radius: z.number().min(0).max(36),
  font: z.enum(["عربي", "كلاسيكي", "بسيط"]),
  grid: z.boolean(),
  banner: z.boolean(),
  version: z.number().int().positive(),
  date: name,
});
const design = style.extend({
  id: name,
  logo: image,
  cover: image,
  welcome: z.string().max(90),
});
const template = style.extend({
  id: name,
  status: z.enum(["منشور", "مسودة", "متوقف"]),
  versions: z.array(style),
});
const item = z.object({
  photo: z.number().int().min(0).max(5),
  name,
  price: z.number().min(0),
  category: name,
  img: image,
  active: z.boolean(),
});
const tenant = z.object({
  name,
  slug: z.string().regex(/^[a-z0-9-]{1,50}$/),
  active: z.boolean(),
  live: design,
  draft: design.optional(),
  previous: design.optional(),
  features: z.array(z.string()),
  items: z.array(item),
});
export const state = z.object({
  templates: z.array(template).min(1),
  shops: z.array(tenant),
  logs: z.array(z.string().max(250)),
  owner: name,
});
export type Data = z.infer<typeof state>;
export type Shop = Data["shops"][number];
export type Template = Data["templates"][number];
export type Design = Shop["live"];
export const categories = [
  "المقاهي",
  "المطاعم الفاخرة",
  "الحلويات",
  "الوجبات السريعة",
  "المطاعم العصرية",
  "العصائر والمشروبات",
];
export const features = [
  "الطلبات الإلكترونية",
  "شاشة المطبخ",
  "الطلب من الطاولة",
  "نقاط الولاء",
  "الكوبونات",
  "الفروع",
  "المخزون",
  "تكلفة الوصفات",
  "التحليلات المتقدمة",
  "إدارة الموظفين",
  "النطاق الخاص",
  "المساعد الذكي",
];
export const identity = (t: Template): Design => {
  const { versions, status, ...s } = t;
  return { ...s, logo: "", cover: "", welcome: "أهلاً وسهلاً بكم" };
};
export const today = () => new Date().toISOString().slice(0, 10);
const templates: Template[] = [
  "Coffee House",
  "Luxury",
  "Dessert",
  "Fast Food",
  "Minimal",
  "Juice Bar",
].map((name, kind) => ({
  name,
  kind,
  id: "t" + kind,
  version: 1,
  date: "2026-02-0" + (6 - kind),
  status: kind === 5 ? "مسودة" : "منشور",
  versions: [],
  primary: ["#794624", "#986f34", "#ab3d60", "#c72c1e", "#283c31", "#21854c"][
    kind
  ],
  bg: ["#f7f1e9", "#faf7ee", "#fff0f3", "#fff4db", "#ffffff", "#effcf0"][kind],
  font: "عربي",
  radius: [14, 2, 28, 10, 0, 22][kind],
  grid: [false, true, true, false, false, true][kind],
  banner: kind !== 4,
}));
const names = [
  "بنّ وورق",
  "دار الضيافة",
  "سكّر",
  "برغر هاوس",
  "زيتونة",
  "قهوة البلد",
  "ركن البن",
  "مخبز الورد",
  "مشاوي الدار",
  "شيف برغر",
  "قهوة الصباح",
  "مقهى غيم",
  "كيك تايم",
  "فلفل",
  "لقمة",
  "ركن القهوة",
  "فنجان",
  "روز",
  "بيتزا نوفا",
  "بُنّ الشام",
  "جرين",
  "همبرغر",
  "سويت",
  "نسمة",
];
export const dishes = [
  ["لاتيه", "كابتشينو", "إسبريسو"],
  ["ستيك مشوي", "فيليه بالفطر", "ريش غنم"],
  ["ماكرون", "تشيز كيك", "كيكة الفراولة"],
  ["برغر كلاسيك", "برغر دبل", "بطاطا"],
  ["سلطة خضراء", "سلطة أفوكادو", "فتوش"],
  ["عصير برتقال", "ليمون ونعناع", "مانجو"],
];
export const products = (k: number) =>
  dishes[k].map((name, i) => ({
    name,
    photo: k,
    category: i < 2 ? "الأكثر طلباً" : "اختياراتنا",
    price: [18, 22, 14][i],
    active: true,
    img: "",
  }));
export const seed: Data = {
  templates,
  owner: "أحمد محمد",
  logs: [],
  shops: names.map((name, i) => {
    const k = [
      0, 1, 2, 3, 4, 0, 0, 2, 1, 3, 0, 0, 2, 3, 4, 0, 0, 2, 3, 0, 4, 3, 2, 0,
    ][i];
    return {
      name,
      slug: "menu-" + (i + 1),
      active: true,
      features: [],
      items: products(k),
      live: identity(templates[k]),
    };
  }),
};
