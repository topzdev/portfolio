import type { Thing } from "@/components/draft/setup/home";

export type Store = "shopee" | "tiktok" | "lazada";

/** Looks for something in each store. These links earn nothing. */
export const STORES: Record<Store, { label: string; search: (words: string) => string }> = {
  shopee: { label: "Shopee", search: (words) => `https://shopee.ph/search?keyword=${encodeURIComponent(words)}` },
  tiktok: { label: "TikTok", search: (words) => `https://www.tiktok.com/search?q=${encodeURIComponent(words)}` },
  lazada: { label: "Lazada", search: (words) => `https://www.lazada.com.ph/catalog/?q=${encodeURIComponent(words)}` },
};

/** The stores with a button. Lazada is hidden for now; its links are kept. */
export const SHOWN: Store[] = ["shopee", "tiktok"];

/**
 * Where visitors can buy the things on the desk. `links` holds the affiliate links, the ones that earn, such as
 * links: { shopee: "https://…", lazada: "https://…", tiktok: "https://…" }. A store without one gets a plain search for `words`.
 * `line` is how the line on the card starts that the shops go after. Without it they go beside the title.
 */
export const shop: { thing: Thing; name: string; line?: string; icon?: string; words: string; links?: Partial<Record<Store, string>> }[] = [
  { thing: "desk", name: "Flexispot E7 desk frame", words: "Flexispot E7 standing desk",
    links: { shopee: "https://s.shopee.ph/AAJqFMRpru", tiktok: "https://vt.tiktok.com/ZS9mjqYPBpL3Q-5Knsh/", lazada: "https://s.lazada.com.ph/s.0IrXxn?t=p-i2HmXWn-sACRJAM" } },
  { thing: "desk", name: "Acacia table top, 2 inches", line: "With a custom wooden table top", icon: "top", words: "acacia wood table top 2 inch",
    links: { shopee: "https://s.shopee.ph/4LM3Jqo8Fn", tiktok: "https://vt.tiktok.com/ZS9mjqBLLwyYn-NjnHT/", lazada: "https://s.lazada.com.ph/s.0Ir2rn?t=p-i2wo4xH-sE5CAsj" } },
  { thing: "wide", name: "ASUS VG34VQL3A", words: "ASUS VG34VQL3A",
    links: { shopee: "https://s.shopee.ph/4fytrK7Ucv", tiktok: "https://vt.tiktok.com/ZS9mjqcryULvU-ulHMg/", lazada: "https://s.lazada.com.ph/s.0Ir2m7?t=p-iHCYFRA-s2MQVZ21" } },
  { thing: "wideArm", name: "NB Ergonomic G60-G F5", words: "NB Ergonomic G60-G F5",
    links: { shopee: "https://s.shopee.ph/2qXFfzM3FI", tiktok: "https://vt.tiktok.com/ZS9mjbxvpWW7G-LrZYD/", lazada: "https://s.lazada.com.ph/s.0Ir20c?t=p-i5fqmr1-sXeUlrc" } },
  { thing: "tall", name: "Samsung LS24F32xG", words: "Samsung LS24F32xG",
    links: { shopee: "https://s.shopee.ph/1BP1Y2z1lT", tiktok: "https://vt.tiktok.com/ZS9mjbGj3MxPQ-jyf5c/", lazada: "https://s.lazada.com.ph/s.0Ir21D?t=p-iGt3ErL-s2LGADaW" } },
  { thing: "tallArm", name: "NB North Bayou H100", words: "NB North Bayou H100",
    links: { shopee: "https://s.shopee.ph/7fcVI0AIy2", tiktok: "https://vt.tiktok.com/ZS9mjbUr8ypP9-p1Euk/", lazada: "https://s.lazada.com.ph/s.0Ir2ct?t=p-i2zwqeD-sEOAacq" } },
  { thing: "chair", name: "Sihoo M57 chair", words: "Sihoo M57 ergonomic chair",
    links: { shopee: "https://s.shopee.ph/BWUME6lFp", tiktok: "https://vt.tiktok.com/ZS9mjb7t8jXyf-vXr48/", lazada: "https://s.lazada.com.ph/s.0Ir2Xi?t=p-i20Ml5D-s8Y4Ttu" } },
  { thing: "fan", name: "Xiaomi Smart Standing Fan 2 Pro", words: "Xiaomi Smart Standing Fan 2 Pro",
    links: { shopee: "https://s.shopee.ph/qmEpwFu7l", tiktok: "https://vt.tiktok.com/ZS9mU6urdxfVw-zhKme/" } },
  { thing: "keyboard", name: "Keychron K6", words: "Keychron K6",
    links: { shopee: "https://s.shopee.ph/9KkjPywMyL", tiktok: "https://vt.tiktok.com/ZS9mjboqnmW46-WJMty/", lazada: "https://s.lazada.com.ph/s.0Irddt?t=p-i3mzmfS-sJUgYX4" } },
  { thing: "mouse", name: "Logitech G Pro X Superlight", words: "Logitech G Pro X Superlight",
    links: { shopee: "https://s.shopee.ph/1BP1h1Z7En", tiktok: "https://vt.tiktok.com/ZS9mjgJJTg7Fk-SzBJM/", lazada: "https://s.lazada.com.ph/s.0Irdax?t=p-i4UG3yf-sOomiwG" } },
  { thing: "mousepad", name: "Alpha Unltd Gaming Mousepad", words: "Alpha Unltd gaming mousepad",
    links: { shopee: "https://s.shopee.ph/LpuYYtHwg", tiktok: "https://vt.tiktok.com/ZS9mjgd5VxSGo-c06HX/", lazada: "https://s.lazada.com.ph/s.0Ir2Wj?t=p-i2LTcQo-sATH2Qi" } },
  { thing: "camera", name: "Insta360 Ace Pro 2", words: "Insta360 Ace Pro 2",
    links: { shopee: "https://s.shopee.ph/1gLI91J4yH", tiktok: "https://vt.tiktok.com/ZS9mjgDueKwKn-Qee9L/", lazada: "https://s.lazada.com.ph/s.0Ir2ny?t=p-i5nHfzG-sYYVbPK" } },
  { thing: "webcam", name: "Logitech C270 HD Webcam", words: "Logitech C270 HD Webcam",
    links: { shopee: "https://s.shopee.ph/2BHYsuuHzf", tiktok: "https://vt.tiktok.com/ZS9mjgmD9KQvd-tRsCq/", lazada: "https://s.lazada.com.ph/s.0Ir2eb?t=p-iDzkoy-sHiAWK" } },
  { thing: "headphones", name: "HyperX Cloud III S", words: "HyperX Cloud III S wireless",
    links: { shopee: "https://s.shopee.ph/5frR3QvvQa", tiktok: "https://vt.tiktok.com/ZS9mjg7jWQ9rB-WzSEh/", lazada: "https://s.lazada.com.ph/s.0Ir2ek?t=p-i5jld61-sY3Q7HR" } },
  { thing: "earbuds", name: "AirPods Pro 3", words: "AirPods Pro 3",
    links: { shopee: "https://s.shopee.ph/9KkjTP2v8I", lazada: "https://s.lazada.com.ph/s.0IIaWX?t=p-iH03ZvA-s2LgZJOT" } },
  { thing: "speakers", name: "Edifier MR3", words: "Edifier MR3",
    links: { shopee: "https://s.shopee.ph/40jD4Obke5", tiktok: "https://vt.tiktok.com/ZS9mjgwo2yCRw-kGsal/", lazada: "https://s.lazada.com.ph/s.0Ir2ev?t=p-i4e37ng-s2LcCkNO" } },
  { thing: "gamepad", name: "8BitDo Ultimate 2", words: "8BitDo Ultimate 2",
    links: { shopee: "https://s.shopee.ph/4B2dGnYYW0", tiktok: "https://vt.tiktok.com/ZS9mjph69cTPh-O3bCL/", lazada: "https://s.lazada.com.ph/s.0Ir2sr?t=p-i5qHKAO-sYt4Rjc" } },
  { thing: "wallet", name: "ESR Geo Magnetic Wallet Stand", words: "ESR Geo magnetic wallet stand",
    links: { shopee: "https://s.shopee.ph/gSl6PBoXe", tiktok: "https://vt.tiktok.com/ZS9mjpBfPu7yk-rekeL/", lazada: "https://s.lazada.com.ph/s.0Ir2f7?t=p-i5qxk9v-sZ0nziR" } },
  { thing: "lights", name: "Govee RGBIC strip light", words: "Govee RGBIC strip light",
    links: { shopee: "https://s.shopee.ph/7AgEqPBubh", tiktok: "https://vt.tiktok.com/ZS9mjp4Pe7h4f-P9aED/", lazada: "https://s.lazada.com.ph/s.0Ir25M?t=p-i1fDdzg-sKiJxY3" } },
  { thing: "clock", name: "Lasco WiFi IR Pro Max", words: "Lasco WiFi IR Pro Max LCD",
    links: { shopee: "https://s.shopee.ph/LpuiAq3Ga", tiktok: "https://vt.tiktok.com/ZS9mjpp2LTAcH-PYKF3/", lazada: "https://s.lazada.com.ph/s.0Ir2Hj?t=p-iMcGq0-sR1epXV" } },
  { thing: "echo", name: "Amazon Echo Dot, 5th generation", words: "Echo Dot 5th generation",
    links: { shopee: "https://s.shopee.ph/80FLqJTQCe", tiktok: "https://vt.tiktok.com/ZS9mjptsQrtq1-4lv3Z/", lazada: "https://s.lazada.com.ph/s.0Ir26O?t=p-i1qw69d-sPMuxKO" } },
  { thing: "phone", name: "iPhone 15 Pro Max", words: "iPhone 15 Pro Max",
    links: { shopee: "https://s.shopee.ph/70MoeXoF7L", tiktok: "https://vt.tiktok.com/ZS9mjpEfk3gDL-Envlz/", lazada: "https://s.lazada.com.ph/s.0Ir2hR?t=p-iH3j5fJ-s2LtyGWM" } },
  { thing: "laptop", name: "MacBook Pro M5 Pro, 14-inch", words: "MacBook Pro 14 M5 Pro",
    links: { shopee: "https://s.shopee.ph/9fNZzf8RWX", lazada: "https://s.lazada.com.ph/s.0Ir2ya?t=p-iH7avlQ-s2MLSdBF" } },
  { thing: "mastery", name: "Mastery, by Robert Greene", words: "Mastery Robert Greene",
    links: { shopee: "https://s.shopee.ph/AUwgp3Xnb1", tiktok: "https://vt.tiktok.com/ZS9mjs8wFXa7A-XLUU2/", lazada: "https://s.lazada.com.ph/s.0Ir2tx?t=p-i4XVsWG-sPG0pEB" } },
  { thing: "pc", name: "Intel Core i7-12700K", line: "CPU", words: "Intel Core i7-12700K",
    links: { shopee: "https://s.shopee.ph/9V49dIDWE5", lazada: "https://s.lazada.com.ph/s.0Ir27Y?t=p-i5sWjlE-sZDC4Mo" } },
  { thing: "pc", name: "ASUS TUF RTX 3070 Ti", line: "Graphics", words: "ASUS TUF RTX 3070 Ti",
    links: { shopee: "https://s.shopee.ph/7AgEr5H9Pi", tiktok: "https://vt.tiktok.com/ZS9mjsMJC1sVB-hzNCL/", lazada: "https://s.lazada.com.ph/s.0IrdZz?t=p-i5XA7SU-sWZiQhN" } },
  { thing: "pc", name: "ASUS TUF Z790-Pro WiFi", line: "Motherboard", words: "ASUS TUF Gaming Z790-Pro WiFi",
    links: { shopee: "https://s.shopee.ph/4LM3U6r51A", tiktok: "https://vt.tiktok.com/ZS9mjsyq92Cu5-gjDeJ/", lazada: "https://s.lazada.com.ph/s.0Irdbe?t=p-i4NzdZH-sRNi5NM" } },
  { thing: "pc", name: "G.Skill 32 GB, 6400 MT/s", line: "Memory", words: "G.Skill DDR5 32GB 6400",
    links: { shopee: "https://s.shopee.ph/9ARJF6mULq", tiktok: "https://vt.tiktok.com/ZS9mjsuc1GvrP-1jzfA/", lazada: "https://s.lazada.com.ph/s.0Ir2Rz?t=p-i4W5ZIX-sP7jnGr" } },
  { thing: "pc", name: "ASUS TUF GT502 case", line: "Case", words: "ASUS TUF Gaming GT502",
    links: { shopee: "https://s.shopee.ph/3BA6680LlA", tiktok: "https://vt.tiktok.com/ZS9mjsHyUyUDp-0fwq3/", lazada: "https://s.lazada.com.ph/s.0Ir28j?t=p-i3hzx5W-sJb23aw" } },
  { thing: "pc", name: "ASUS TUF LC 240 ARGB cooler", line: "Cooling", words: "ASUS TUF Gaming LC 240 ARGB",
    links: { shopee: "https://s.shopee.ph/40jD5iPfEg", tiktok: "https://vt.tiktok.com/ZS9mjsCt8VC5V-3TIai/", lazada: "https://s.lazada.com.ph/s.0Ir2vd?t=p-i5ZQjXE-sXEcSjZ" } },
  { thing: "pc", name: "Lian Li SL-Infinity fans", line: "Fans", words: "Lian Li SL-Infinity",
    links: { shopee: "https://s.shopee.ph/3LTWIXa436", tiktok: "https://vt.tiktok.com/ZS9mjsXCDqMcX-a4jPh/", lazada: "https://s.lazada.com.ph/s.0Ir2jK?t=p-iGybgAW-s2LadE3o" } },
  { thing: "pc", name: "ASUS TUF 1200W Gold", line: "Power supply", words: "ASUS TUF Gaming 1200W Gold",
    links: { shopee: "https://s.shopee.ph/5qArHA3OfE", tiktok: "https://vt.tiktok.com/ZS9mjGdm9CR3K-JJ4ov/", lazada: "https://s.lazada.com.ph/s.0Ir2Q5?t=p-i4nFvnQ-sQwQXx7" } },
];

/** The affiliate link in this store, or a plain search. */
export const buyAt = (store: Store, { words, links }: (typeof shop)[number]) => links?.[store] ?? STORES[store].search(words);
