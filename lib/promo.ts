import { Product } from "./products";

export function calcCart(cart: Record<string, number>, brush: string, list: Product[]) {
  const items: { product: Product; qty: number }[] = [];
  let count = 0, pz = 0, am = 0, at = 0, ikOrig = 0, ikQty = 0;

  Object.entries(cart).forEach(([id, qty]) => {
    const p = list.find((x) => x.id === id);
    if (!p || qty <= 0) return;
    items.push({ product: p, qty });
    count += qty;
    const sub = p.price * qty;
    if (p.brand === "葡眾") pz += sub;
    else if (p.brand === "安麗") am += sub;
    else if (p.brand === "艾多美") at += sub;
    else if (p.brand === "愛康") { ikOrig += sub; ikQty += qty; }
  });

  let rate = 1, label = "原價", hint = "";
  if (ikQty >= 300) { rate = 0.65; label = "65折"; }
  else if (ikQty >= 113) { rate = 0.7; label = "7折"; hint = `愛康再買 ${300 - ikQty} 包享65折`; }
  else if (ikQty >= 36) { rate = 0.75; label = "75折"; hint = `愛康再買 ${113 - ikQty} 包享7折`; }
  else if (ikQty >= 25) { rate = 0.8; label = "8折"; hint = `愛康再買 ${36 - ikQty} 包享75折`; }
  else if (ikQty >= 16) { rate = 0.85; label = "85折"; hint = `愛康再買 ${25 - ikQty} 包享8折`; }
  else if (ikQty >= 13) { rate = 0.9; label = "9折"; hint = `愛康再買 ${16 - ikQty} 包享85折`; }
  else if (ikQty > 0) { hint = `愛康再買 ${13 - ikQty} 包享9折`; }

  const ikFinal = Math.round(ikOrig * rate);
  const saved = ikOrig - ikFinal;
  const gifts: string[] = [];
  if (pz >= 6000) gifts.push("【葡眾滿額贈】YaYa 舒緩膏 2 瓶");
  else if (pz >= 3500) gifts.push("【葡眾滿額贈】YaYa 舒緩膏 1 瓶");
  if (at >= 1000) gifts.push(`【艾多美滿額贈】牙刷（${brush}）1 支`);
  if (at >= 2000) gifts.push("【艾多美滿額贈】大條蜂膠牙膏（200g）1 條");
  const amPacks = Math.floor(am / 1000);
  if (amPacks > 0) gifts.push(`【安麗滿額贈】愛康護墊 ${amPacks} 包（${amPacks * 20}片）`);

  const goodsTotal = pz + am + at + ikFinal;
  const ship = goodsTotal === 0 || goodsTotal >= 1000 ? 0 : 60;
  const shipGap = goodsTotal > 0 && goodsTotal < 1000 ? 1000 - goodsTotal : 0;

  return { items, count, at, ikQty, label, saved, hint, gifts, goodsTotal, ship, shipGap, grandTotal: goodsTotal + ship };
}
