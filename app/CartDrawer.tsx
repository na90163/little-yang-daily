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

  const s = useMemo(() => {
    const items: { product: Product; qty: number }[] = [];
    let count = 0, pz = 0, am = 0, at = 0, ikOrig = 0, ikQty = 0;

    Object.entries(cart).forEach(([id, qty]) => {
      const p = products.find((x) => x.id === id);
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
  }, [cart, brush]);

  const copyOrder = async () => {
    if (!name.trim() || !phone.trim() || !address.trim()) {
      alert("請先填寫「姓名、電話、門市/地址」喔！");
      return;
    }
    const lines = s.items.map(({ product, qty }) => `• [${product.brand}] ${product.name} x${qty} = $${money(product.price * qty)}`).join("\n");
    const giftText = s.gifts.length ? `\n🎁 符合贈品：\n${s.gifts.map((g) => `• ${g}`).join("\n")}` : "";
    const discText = s.saved > 0 ? `\n✨ 愛康優惠（${s.ikQty}包 ${s.label}）：-$${money(s.saved)}` : "";
    const text = `🐑【小羊日常 Little Yang Daily 訂單】\n----------------\n${lines}\n----------------\n商品原價：$${money(s.goodsTotal + s.saved)}${discText}\n折後小計：$${money(s.goodsTotal)}\n運費：${s.ship === 0 ? "免運費" : `$${s.ship}`}\n💰 應付總額：$${money(s.grandTotal)}${giftText}\n----------------\n📦 收件資料：\n姓名：${name}\n電話：${phone}\n方式：${method}\n地址/門市：${address}${note ? `\n備註：${note}` : ""}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      alert("請全選複製以下訂單傳送至 LINE：\n\n" + text);
    }
  };

  const box = { background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8 };
  const inp = { padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13, background: "#fff" };

  return (
    <>
      {s.count > 0 && !open && (
        <div onClick={() => setOpen(true)} style={{ position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)", background: "#5c4e41", color: "#fff", padding: "12px 20px", borderRadius: 30, boxShadow: "0 8px 24px rgba(0,0,0,0.2)", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", zIndex: 45, fontSize: 13, maxWidth: "92vw" }}>
          <span>🛒 已選 <b>{s.count}</b> 件 ｜ 折後 <b>NT$ {money(s.goodsTotal)}</b></span>
          <span style={{ background: "#ebe3d5", color: "#5c4e41", padding: "4px 10px", borderRadius: 14, fontWeight: 600 }}>去結帳 →</span>
        </div>
      )}

      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 60, display: "flex", justifyContent: "flex-end" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 440, background: "#fcfaf6", height: "100%", overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: 10 }}>
              <b style={{ fontSize: 18 }}>🛒 購物車與優惠試算</b>
              <button onClick={() => setOpen(false)} style={{ background: "none", border: 0, fontSize: 20, cursor: "pointer" }}>✕</button>
            </div>

            {s.items.length === 0 ? (
              <p style={{ color: "#968778", textAlign: "center", padding: "40px 0" }}>購物車目前是空的，快去挑選商品吧！</p>
            ) : (
              <>
                {(s.hint || s.shipGap > 0) && (
                  <div style={{ background: "#ebe3d5", padding: 10, borderRadius: 8, fontSize: 12, lineHeight: 1.6 }}>
                    {s.hint && <div>💡 {s.hint}</div>}
                    {s.shipGap > 0 && <div>🚚 再買 <b>NT$ {money(s.shipGap)}</b> 即可享全館免運！</div>}
                  </div>
                )}

                {s.items.map(({ product, qty }) => (
                  <div key={product.id} style={{ ...box, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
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

                {s.gifts.length > 0 && (
                  <div style={{ background: "#fff5f2", border: "1px solid #edd6cb", padding: 12, borderRadius: 8, fontSize: 12 }}>
                    <b style={{ color: "#8c584c" }}>🎁 恭喜獲得以下滿額贈品：</b>
                    <ul style={{ margin: "6px 0 0", paddingLeft: 18, lineHeight: 1.6 }}>
                      {s.gifts.map((g, i) => <li key={i}>{g}</li>)}
                    </ul>
                    {s.at >= 1000 && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ marginBottom: 4, color: "#8c584c" }}>請選擇艾多美贈品牙刷刷頭：</div>
                        <select value={brush} onChange={(e) => setBrush(e.target.value)} style={{ ...inp, width: "100%", padding: 6 }}>
                          <option value="小型刷頭">小型刷頭</option>
                          <option value="大型刷頭">大型刷頭</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                <div style={{ ...box, fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>商品原價小計</span><span>NT$ {money(s.goodsTotal + s.saved)}</span></div>
                  {s.ikQty > 0 && <div style={{ display: "flex", justifyContent: "space-between", color: "#8c7864" }}><span>愛康折扣（{s.ikQty}包 / {s.label}）</span><span>- NT$ {money(s.saved)}</span></div>}
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>運費（滿 $1,000 免運）</span><span>{s.ship === 0 ? "免運費" : `NT$ ${s.ship}`}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #dfd6c7", paddingTop: 8, fontSize: 16, fontWeight: "bold" }}><span>應付總金額</span><span>NT$ {money(s.grandTotal)}</span></div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid #dfd6c7", paddingTop: 10 }}>
                  <b style={{ fontSize: 14 }}>📦 填寫收件資訊</b>
                  <input placeholder="收件人姓名（必填）" value={name} onChange={(e) => setName(e.target.value)} style={inp} />
                  <input placeholder="聯絡電話（必填）" value={phone} onChange={(e) => setPhone(e.target.value)} style={inp} />
                  <select value={method} onChange={(e) => setMethod(e.target.value)} style={inp}>
                    <option value="7-11 店到店">7-11 店到店</option>
                    <option value="全家 店到店">全家 店到店</option>
                    <option value="宅配到府">宅配到府</option>
                    <option value="面交自取">面交自取</option>
                  </select>
                  <input placeholder="取貨門市名稱 / 宅配地址（必填）" value={address} onChange={(e) => setAddress(e.target.value)} style={inp} />
                  <input placeholder="訂單備註（選填）" value={note} onChange={(e) => setNote(e.target.value)} style={inp} />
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
