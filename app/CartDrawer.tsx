"use client";

import { useMemo, useState } from "react";
import { products, Product } from "@/lib/products";

const LINE_URL = "https://lin.ee";
const money = (n: number) => new Intl.NumberFormat("zh-TW").format(Math.round(n));

type Props = {
  cart: Record<string, number>;
  updateQty: (id: string, delta: number) => void;
  open: boolean;
  setOpen: (v: boolean) => void;
};

export default function CartDrawer({ cart, updateQty, open, setOpen }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState("7-11 店到店");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [brush, setBrush] = useState("小型刷頭");
  const [copied, setCopied] = useState(false);

  const summary = useMemo(() => {
    const items: { product: Product; qty: number }[] = [];
    let count = 0, pz = 0, am = 0, at = 0, ikOrig = 0, ikQty = 0;

    Object.entries(cart).forEach(([id, qty]) => {
      const product = products.find((p) => p.id === id);
      if (!product || qty <= 0) return;
      items.push({ product, qty });
      count += qty;
      const sub = product.price * qty;
      if (product.brand === "葡眾") pz += sub;
      else if (product.brand === "安麗") am += sub;
      else if (product.brand === "艾多美") at += sub;
      else if (product.brand === "愛康") {
        ikOrig += sub;
        ikQty += qty;
      }
    });

    let rate = 1, label = "原價", hint = "";
    if (ikQty >= 300) { rate = 0.65; label = "65折"; }
    else if (ikQty >= 113) { rate = 0.7; label = "7折"; hint = `愛康再買 ${300 - ikQty} 包享 65 折`; }
    else if (ikQty >= 36) { rate = 0.75; label = "75折"; hint = `愛康再買 ${113 - ikQty} 包享 7 折`; }
    else if (ikQty >= 25) { rate = 0.8; label = "8折"; hint = `愛康再買 ${36 - ikQty} 包享 75 折`; }
    else if (ikQty >= 16) { rate = 0.85; label = "85折"; hint = `愛康再買 ${25 - ikQty} 包享 8 折`; }
    else if (ikQty >= 13) { rate = 0.9; label = "9折"; hint = `愛康再買 ${16 - ikQty} 包享 85 折`; }
    else if (ikQty > 0) { hint = `愛康再買 ${13 - ikQty} 包享全單 9 折`; }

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
  }, [cart, brush]);

  const copyOrder = async () => {
    if (!name.trim() || !phone.trim() || !address.trim()) {
      alert("請先填寫「姓名、電話、門市/地址」喔！");
      return;
    }
    const lines = summary.items.map(({ product, qty }) => `• [${product.brand}] ${product.name} x${qty} = $${money(product.price * qty)}`).join("\n");
    const giftText = summary.gifts.length ? `\n🎁 符合贈品：\n${summary.gifts.map((g) => `• ${g}`).join("\n")}` : "";
    const discText = summary.saved > 0 ? `\n✨ 愛康優惠（${summary.ikQty}包 ${summary.label}）：-$${money(summary.saved)}` : "";

    const text = `🐑【小羊日常 Little Yang Daily 訂單】\n----------------\n${lines}\n----------------\n商品原價：$${money(summary.goodsTotal + summary.saved)}${discText}\n折後小計：$${money(summary.goodsTotal)}\n運費：${summary.ship === 0 ? "免運費" : `$${summary.ship}`}\n💰 應付總額：$${money(summary.grandTotal)}${giftText}\n----------------\n📦 收件資料：\n姓名：${name}\n電話：${phone}\n方式：${method}\n地址/門市：${address}${note ? `\n備註：${note}` : ""}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      alert("請全選複製以下訂單傳送至 LINE：\n\n" + text);
    }
  };

  return (
    <>
      {summary.count > 0 && !open && (
        <div onClick={() => setOpen(true)} style={{ position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)", background: "#5c4e41", color: "#fff", padding: "12px 22px", borderRadius: 30, boxShadow: "0 8px 24px rgba(0,0,0,0.2)", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", zIndex: 45, fontSize: 13, width: "max-content", maxWidth: "92vw" }}>
          <span>🛒 已選 <b>{summary.count}</b> 件</span>
          <span>｜</span>
          <span>折後 <b>NT$ {money(summary.goodsTotal)}</b></span>
          <span style={{ background: "#ebe3d5", color: "#5c4e41", padding: "4px 10px", borderRadius: 14, fontWeight: 600 }}>去結帳 →</span>
        </div>
      )}

      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 60, display: "flex", justifyContent: "flex-end" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 440, background: "#fcfaf6", height: "100%", overflowY: "auto", padding: 22, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>🛒 購物車與優惠試算</h3>
              <button onClick={() => setOpen(false)} style={{ background: "none", border: 0, fontSize: 20, cursor: "pointer" }}>✕</button>
            </div>

            {summary.items.length === 0 ? (
              <p style={{ color: "#968778", textAlign: "center", padding: "40px 0" }}>購物車目前是空的，快去挑選喜歡的商品吧！</p>
            ) : (
              <>
                {(summary.hint || summary.shipGap > 0) && (
                  <div style={{ background: "#ebe3d5", padding: "10px 14px", borderRadius: 8, fontSize: 12, lineHeight: 1.6 }}>
                    {summary.hint && <div>💡 {summary.hint}</div>}
                    {summary.shipGap > 0 && <div>🚚 再買 <b>NT$ {money(summary.shipGap)}</b> 即可享全館免運！</div>}
                  </div>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {summary.items.map(({ product, qty }) => (
                    <div key={product.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "10px 12px", borderRadius: 6, border: "1px solid #dfd6c7", gap: 8 }}>
                      <div style={{ flex: 1 }}>
                        <small style={{ color: "#8c7864" }}>{product.brand}</small>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{product.name}</div>
                        <small style={{ color: "#968778" }}>NT$ {money(product.price)} / 件</small>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <button onClick={() => updateQty(product.id, -1)} style={{ width: 26, height: 26, border: "1px solid #dfd6c7", background: "#f8f5ef", borderRadius: 4, cursor: "pointer" }}>-</button>
                        <span style={{ fontSize: 13 }}>{qty}</span>
                        <button onClick={() => updateQty(product.id, 1)} style={{ width: 26, height: 26, border: "1px solid #dfd6c7", background: "#f8f5ef", borderRadius: 4, cursor: "pointer" }}>+</button>
                      </div>
                    </div>
                  ))}
                </div>

                {summary.gifts.length > 0 && (
                  <div style={{ background: "#fff5f2", border: "1px solid #edd6cb", padding: 12, borderRadius: 8, fontSize: 12 }}>
                    <b style={{ color: "#8c584c" }}>🎁 恭喜獲得以下滿額贈品：</b>
                    <ul style={{ margin: "6px 0 0", paddingLeft: 18, lineHeight: 1.6 }}>
                      {summary.gifts.map((g, i) => <li key={i}>{g}</li>)}
                    </ul>
                    {summary.at >= 1000 && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ marginBottom: 4, color: "#8c584c" }}>請選擇艾多美贈品牙刷刷頭：</div>
                        <select value={brush} onChange={(e) => setBrush(e.target.value)} style={{ padding: 6, borderRadius: 4, border: "1px solid #dfd6c7", width: "100%" }}>
                          <option value="小型刷頭">小型刷頭</option>
                          <option value="大型刷頭">大型刷頭</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 14, borderRadius: 8, fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>商品原價小計</span><span>NT$ {money(summary.goodsTotal + summary.saved)}</span></div>
                  {summary.ikQty > 0 && <div style={{ display: "flex", justifyContent: "space-between", color: "#8c7864" }}><span>愛康折扣（{summary.ikQty}包 / {summary.label}）</span><span>- NT$ {money(summary.saved)}</span></div>}
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>運費（滿 $1,000 免運）</span><span>{summary.ship === 0 ? "免運費" : `NT$ ${summary.ship}`}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #dfd6c7", paddingTop: 8, fontSize: 16, fontWeight: "bold" }}><span>應付總金額</span><span>NT$ {money(summary.grandTotal)}</span></div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid #dfd6c7", paddingTop: 12 }}>
                  <b style={{ fontSize: 14 }}>📦 填寫收件資訊</b>
                  <input placeholder="收件人姓名（必填）" value={name} onChange={(e) => setName(e.target.value)} style={{ padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13 }} />
<input placeholder="聯絡電話（必填）" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13 }} />
<select value={method} onChange={(e) => setMethod(e.target.value)} style={{ padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13, background: "#fff" }}>
7-11 店到店
全家 店到店
宅配到府
面交自取

<input placeholder="取貨門市名稱 / 宅配地址（必填）" value={address} onChange={(e) => setAddress(e.target.value)} style={{ padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13 }} />
<input placeholder="訂單備註（選填）" value={note} onChange={(e) => setNote(e.target.value)} style={{ padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13 }} />
<button onClick={copyOrder} style={{ marginTop: 4, background: "#8c7864", color: "#fff", border: 0, borderRadius: 6, padding: 14, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
📋 一鍵複製完整訂單明細
{copied && (
<div style={{ background: "#e6f4ea", color: "#1e7e34", padding: 12, borderRadius: 6, fontSize: 13, textAlign: "center", lineHeight: 1.6 }}>
✅ 訂單明細已成功複製！
請點擊下方按鈕打開小羊日常 LINE 貼上傳送：
<a href={LINE_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 8, background: "#06C755", color: "#fff", padding: 12, borderRadius: 6, fontWeight: 600, textDecoration: "none", display: "block" }}>
💬 前往小羊日常 LINE 貼上訂單 →


)}

</>
)}


)}
</>
);
}

---

### 步驟二：更新首頁 `app/page.tsx`（連接購物車元件）
1. 打開 **`app/page.tsx`** -> 點擊右上角鉛筆圖示 -> **全選刪除原本所有內容**。
2. 複製下方這段精簡版首頁程式碼貼上 -> 按下綠色按鈕 **`Commit changes`** 儲存：

```tsx
"use client";

import { useMemo, useState } from "react";
import { products } from "@/lib/products";
import CartDrawer from "./CartDrawer";

const LOGO_URL = "/logo.png.png";
const brands = ["全部", "愛康", "葡眾", "安麗", "艾多美"];
const money = (n: number) => new Intl.NumberFormat("zh-TW").format(Math.round(n));

export default function HomePage() {
  const [brand, setBrand] = useState("全部");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);

  const visible = useMemo(
    () =>
      products.filter(
        (p) =>
          p.active &&
          (brand === "全部" || p.brand === brand) &&
          p.name.toLowerCase().includes(query.trim().toLowerCase())
      ),
    [brand, query]
  );

  const totalCount = useMemo(
    () => Object.values(cart).reduce((sum, n) => sum + n, 0),
    [cart]
  );

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[id] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  return (
    <main>
      <header className="topbar" style={{ position: "sticky", top: 0, zIndex: 40 }}>
        <a className="brandmark" href="#">
          <img src={LOGO_URL} alt="小羊日常" style={{ height: 54, width: 54, objectFit: "cover", borderRadius: "50%" }} />
          <span><b>小羊日常</b><small>Little Yang Daily</small></span>
        </a>
        <nav style={{ alignItems: "center" }}>
          <a href="#mall">商城</a>
          <a href="#promo">優惠</a>
          <button onClick={() => setOpen(true)} style={{ background: "#8c7864", color: "#fff", border: 0, borderRadius: 20, padding: "8px 14px", fontSize: 13, cursor: "pointer" }}>
            🛒 購物車 ({totalCount})
          </button>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">LITTLE YANG DAILY</span>
          <h1>把日常過成<br /><em>喜歡的模樣。</em></h1>
          <p>追求生活中的美好能量</p>
          <a className="primary" href="#mall">開始逛逛 <span>→</span></a>
        </div>
        <div className="hero-art" style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", boxShadow: "none", height: "auto", minHeight: 340 }}>
          <img src={LOGO_URL} alt="小羊日常" style={{ width: 360, height: 360, maxWidth: "100%", objectFit: "contain", borderRadius: 24 }} />
        </div>
      </section>

      <section id="promo" style={{ padding: "40px clamp(20px,8vw,110px)", background: "#f8f5ef", borderBottom: "1px solid #dfd6c7" }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <span className="eyebrow">SPECIAL OFFERS</span>
          <h2 style={{ fontSize: 24, margin: "8px 0" }}>館內優惠與<em>免運指南</em></h2>
          <p style={{ color: "#8c7864", fontSize: 13, margin: 0 }}>📦 全館四品牌合計滿 <b>NT$ 1,000</b> 免運費（未滿運費 NT$ 60）</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, fontSize: 13, lineHeight: 1.7 }}>
          <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 16, borderRadius: 8 }}>
            <b style={{ color: "#8c7864" }}>🌿 葡眾滿額贈（不累加）</b>
            <div>• 滿 $3,500 送 YaYa 舒緩膏 1 瓶<br />• 滿 $6,000 送 YaYa 舒緩膏 2 瓶</div>
          </div>
          <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 16, borderRadius: 8 }}>
            <b style={{ color: "#8c7864" }}>🪥 艾多美滿額贈</b>
            <div>• 滿 $1,000 送牙刷 1 支（大小頭可選）<br />• 滿 $2,000 加送蜂膠牙膏 200g 1 條（皆送）</div>
          </div>
          <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 16, borderRadius: 8 }}>
            <b style={{ color: "#8c7864" }}>🎁 安麗獨家累贈</b>
            <div>• 每滿 $1,000 送愛康護墊 1 包（20片）<br />• 滿 $2,000 送 2 包，買越多送越多！</div>
          </div>
          <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 16, borderRadius: 8 }}>
            <b style={{ color: "#8c7864" }}>🌸 愛康多件折扣</b>
            <div style={{ fontSize: 12 }}>13～15包 <b>9折</b>｜16～24包 <b>85折</b><br />25～35包 <b>8折</b>｜36～112包 <b>75折</b><br />113～299包 <b>7折</b>｜300包以上 <b>65折</b></div>
          </div>
        </div>
      </section>

      <section className="mall" id="mall">
        <div className="section-head">
          <div><span className="eyebrow">SHOP BY BRAND</span><h2>探索品牌商城</h2></div>
          <span className="count">共 {visible.length} 項商品</span>
        </div>
        <div className="brand-tabs">{brands.map((b) => <button key={b} className={brand === b ? "selected" : ""} onClick={() => setBrand(b)}>{b}</button>)}</div>
        <div className="search"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜尋商品名稱…" /></div>
        <div className="product-grid">
          {visible.map((p) => {
            const q = cart[p.id] || 0;
            return (
              <article className="product-card" key={p.id} style={{ display: "flex", flexDirection: "column" }}>
                <div className="product-image"><span>{p.brand}</span><div>小羊日常</div></div>
                <div className="product-info" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                  <small>{p.category}</small>
                  <h3>{p.name}</h3>
                  <div style={{ marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                    <b>NT$ {money(p.price)}</b>
                    {q === 0 ? (
                      <button onClick={() => updateQty(p.id, 1)} style={{ background: "#8c7864", color: "#fff", border: 0, borderRadius: 4, padding: "6px 12px", fontSize: 12, cursor: "pointer" }}>+ 加入</button>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#ebe3d5", borderRadius: 4, padding: "3px 8px" }}>
                        <button onClick={() => updateQty(p.id, -1)} style={{ border: 0, background: "none", cursor: "pointer", fontWeight: "bold" }}>-</button>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{q}</span>
                        <button onClick={() => updateQty(p.id, 1)} style={{ border: 0, background: "none", cursor: "pointer", fontWeight: "bold" }}>+</button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {visible.length === 0 && <p className="empty">找不到符合的商品，請試試其他關鍵字。</p>}
      </section>

      <CartDrawer cart={cart} updateQty={updateQty} open={open} setOpen={setOpen} />

      <footer>
        <b>小羊日常 Little Yang Daily</b>
        <span>追求生活中的美好能量</span>
        <small>© 2026 Little Yang Daily.</small>
      </footer>
    </main>
  );
}
