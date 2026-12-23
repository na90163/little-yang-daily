"use client";
import { useMemo, useState } from "react";
import { calcCart } from "@/lib/promo";
import { supabase } from "@/lib/supabase";
import { Product } from "@/lib/products";

const LINE_URL = "https://lin" + ".ee/VDbyBlt";
const BANK_NAME = "中華郵政 700";
const BANK_ACCOUNT = "01214040243618";
const ACCOUNT_NAME = "楊芷琪";
const fmt = (n: number) => new Intl.NumberFormat("zh-TW").format(Math.round(n));
type Props = { cart: Record<string, number>; updateQty: (id: string, d: number) => void; open: boolean; setOpen: (v: boolean) => void; user: any; onOpenMember: () => void; list: Product[] };

export default function CartDrawer({ cart, updateQty, open, setOpen, user, onOpenMember, list }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState("7-11 店到店");
  const [addr, setAddr] = useState("");
  const [note, setNote] = useState("");
  const [brush, setBrush] = useState("小型刷頭");
  const [copied, setCopied] = useState(false);
  const s = useMemo(() => calcCart(cart, brush, list), [cart, brush, list]);

  const copyOrder = async () => {
    if (!name.trim() || !phone.trim() || !addr.trim()) return alert("請先填寫「姓名、電話、門市/地址」喔！");
    const lines = s.items.map(({ product: p, qty }) => `・[${p.brand}] ${p.name} x${qty} = $${fmt(p.price * qty)}`).join("\n");
    const giftText = s.gifts.length ? `\n【符合贈品】\n${s.gifts.map((g) => `・${g}`).join("\n")}` : "";
    const discText = s.saved > 0 ? `\n愛康優惠（${s.ikQty}包 ${s.label}）：-$${fmt(s.saved)}` : "";
    const text = `【小羊日常 Little Yang Daily 訂單明細】\n----------------\n${lines}\n----------------\n商品原價：$${fmt(s.goodsTotal + s.saved)}${discText}\n折後小計：$${fmt(s.goodsTotal)}\n運費：${s.ship === 0 ? "免運費" : `$${s.ship}`}\n應付總額：$${fmt(s.grandTotal)}${giftText}\n----------------\n【收件資料】\n姓名：${name}\n電話：${phone}\n方式：${method}\n地址/門市：${addr}${note ? `\n備註：${note}` : ""}\n------------------------\n【匯款資訊】\n銀行：${BANK_NAME}\n帳號：${BANK_ACCOUNT}\n戶名：${ACCOUNT_NAME}`;
    if (user) {
      await supabase.from("orders").insert({ user_id: user.id, customer_name: name, customer_phone: phone, delivery_method: method, delivery_address: addr, items_text: lines, gifts_text: s.gifts.join("、"), total_amount: s.grandTotal });
    }
    for (const { product, qty } of s.items) { await supabase.rpc("deduct_stock", { p_id: product.id, qty }); }
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { alert("請複製明細：\n\n" + text); }
  };

  const box = { background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8 };
  const inp = { padding: 10, border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13, background: "#fff" };
  const shipPct = Math.min(100, Math.round((s.goodsTotal / 1000) * 100));

  return (
    <>
      {s.count > 0 && !open && (
        <div onClick={() => setOpen(true)} style={{ position: "fixed", bottom: 72, left: "50%", transform: "translateX(-50%)", background: "#5c4e41", color: "#fff", padding: "10px 16px", borderRadius: 30, boxShadow: "0 8px 24px rgba(0,0,0,0.22)", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", zIndex: 45, fontSize: 12, width: "max-content", maxWidth: "94vw" }}>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.35 }}>
            <span>🛒 已選 <b>{s.count}</b> 件 ｜ 折後 <b>NT$ {fmt(s.goodsTotal)}</b></span>
            <span style={{ fontSize: 11, color: s.shipGap > 0 ? "#f2d8b3" : "#9be7b5", fontWeight: 600 }}>
              {s.shipGap > 0 ? `🚚 再差 NT$ ${fmt(s.shipGap)} 享免運` : "🎉 已享全館免運費"}
            </span>
          </div>
          <span style={{ background: "#ebe3d5", color: "#5c4e41", padding: "6px 12px", borderRadius: 16, fontWeight: 600, whiteSpace: "nowrap" }}>去結帳 →</span>
        </div>
      )}
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 60, display: "flex", justifyContent: "flex-end" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 440, background: "#fcfaf6", height: "100%", overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: 10 }}>
              <b style={{ fontSize: 18 }}>🛒 購物車與優惠試算</b>
              <button onClick={() => setOpen(false)} style={{ background: "none", border: 0, fontSize: 20, cursor: "pointer" }}>✕</button>
            </div>
            {!user && <div onClick={() => { setOpen(false); onOpenMember(); }} style={{ background: "#fff5f2", border: "1px solid #edd6cb", padding: 10, borderRadius: 8, fontSize: 12, color: "#8c584c", cursor: "pointer", textAlign: "center" }}>💡 <b>點此登入/註冊會員</b>，結帳後可隨時查詢歷史訂單！</div>}
            {s.items.length === 0 ? <p style={{ color: "#968778", textAlign: "center", padding: "40px 0" }}>購物車目前是空的，快去挑選商品吧！</p> : (
              <>
                <div style={{ background: s.shipGap > 0 ? "#ebe3d5" : "#e6f4ea", color: s.shipGap > 0 ? "#5c4e41" : "#1e7e34", padding: 12, borderRadius: 8, fontSize: 12, lineHeight: 1.6 }}>
                  {s.shipGap > 0 ? (
                    <div>🚚 再買 <b>NT$ {fmt(s.shipGap)}</b> 即可享全館免運費！</div>
                  ) : (
                    <div style={{ fontWeight: 600 }}>🎉 恭喜！本筆訂單已享全館免運費！</div>
                  )}
                  <div style={{ width: "100%", height: 6, background: "rgba(255,255,255,0.75)", borderRadius: 99, overflow: "hidden", marginTop: 6 }}>
                    <div style={{ width: `${shipPct}%`, height: "100%", background: s.shipGap > 0 ? "#8c7864" : "#06C755", transition: "width 0.3s ease" }} />
                  </div>
                  {s.hint && <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px dashed rgba(92,78,65,0.2)", color: "#8c584c", fontWeight: 500 }}>💡 {s.hint}</div>}
                </div>

                {s.items.map(({ product: p, qty }) => (
                  <div key={p.id} style={{ ...box, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div style={{ flex: 1 }}><small style={{ color: "#8c7864" }}>{p.brand}</small><div style={{ fontSize: 13, fontWeight: 500 }}>{p.name}</div><small style={{ color: "#968778" }}>NT$ {fmt(p.price)} / 件</small></div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button onClick={() => updateQty(p.id, -1)} style={{ width: 26, height: 26, border: "1px solid #dfd6c7", background: "#f8f5ef", borderRadius: 4, cursor: "pointer" }}>-</button>
                      <span style={{ fontSize: 13 }}>{qty}</span>
                      <button onClick={() => updateQty(p.id, 1)} style={{ width: 26, height: 26, border: "1px solid #dfd6c7", background: "#f8f5ef", borderRadius: 4, cursor: "pointer" }}>+</button>
                    </div>
                  </div>
                ))}
                {s.gifts.length > 0 && (
                  <div style={{ background: "#fff5f2", border: "1px solid #edd6cb", padding: 12, borderRadius: 8, fontSize: 12 }}>
                    <b style={{ color: "#8c584c" }}>🎁 恭喜獲得滿額贈品：</b>
                    <ul style={{ margin: "6px 0 0", paddingLeft: 18, lineHeight: 1.6 }}>{s.gifts.map((g, i) => <li key={i}>{g}</li>)}</ul>
                    {s.at >= 1000 && <div style={{ marginTop: 8 }}><div style={{ marginBottom: 4, color: "#8c584c" }}>選擇艾多美贈品牙刷刷頭：</div><select value={brush} onChange={(e) => setBrush(e.target.value)} style={{ ...inp, width: "100%", padding: 6 }}><option value="小型刷頭">小型刷頭</option><option value="大型刷頭">大型刷頭</option></select></div>}
                  </div>
                )}
                <div style={{ ...box, fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>商品原價小計</span><span>NT$ {fmt(s.goodsTotal + s.saved)}</span></div>
                  {s.ikQty > 0 && <div style={{ display: "flex", justifyContent: "space-between", color: "#8c7864" }}><span>愛康折扣（{s.ikQty}包 / {s.label}）</span><span>- NT$ {fmt(s.saved)}</span></div>}
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span>運費（滿 $1,000 免運）</span><span>{s.ship === 0 ? "免運費" : `NT$ ${s.ship}`}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #dfd6c7", paddingTop: 8, fontSize: 16, fontWeight: "bold" }}><span>應付總金額</span><span>NT$ {fmt(s.grandTotal)}</span></div>
                </div>
                <div style={{ ...box, background: "#f8f5ef", fontSize: 12, lineHeight: 1.7 }}>
                  <b style={{ color: "#8c7864", fontSize: 13 }}>🏦 匯款轉帳資訊</b><div>銀行：{BANK_NAME}</div><div>帳號：{BANK_ACCOUNT}</div><div>戶名：{ACCOUNT_NAME}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid #dfd6c7", paddingTop: 10 }}>
                  <b style={{ fontSize: 14 }}>📦 填寫收件資訊</b>
                  <input placeholder="收件人姓名（必填）" value={name} onChange={(e) => setName(e.target.value)} style={inp} />
                  <input placeholder="聯絡電話（必填）" value={phone} onChange={(e) => setPhone(e.target.value)} style={inp} />
                  <select value={method} onChange={(e) => setMethod(e.target.value)} style={inp}><option value="7-11 店到店">7-11 店到店</option><option value="全家 店到店">全家 店到店</option><option value="宅配到府">宅配到府</option><option value="面交自取">面交自取</option></select>
                  <input placeholder="取貨門市名稱 / 宅配地址（必填）" value={addr} onChange={(e) => setAddr(e.target.value)} style={inp} />
                  <input placeholder="訂單備註（選填）" value={note} onChange={(e) => setNote(e.target.value)} style={inp} />
                  <button onClick={copyOrder} style={{ marginTop: 4, background: "#8c7864", color: "#fff", border: 0, borderRadius: 6, padding: 14, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>📋 {user ? "送出訂單並複製明細" : "一鍵複製完整訂單明細"}</button>
                  {copied && (
                    <div style={{ background: "#e6f4ea", color: "#1e7e34", padding: 12, borderRadius: 6, fontSize: 13, textAlign: "center", lineHeight: 1.6 }}>
                      <b>✅ {user ? "訂單已存入會員紀錄並複製！" : "訂單明細已成功複製！"}</b>
                      <div>請點擊下方按鈕打開小羊日常 LINE 貼上傳送：</div>
                      <a href={LINE_URL} target="_blank" rel="noopener noreferrer" style={{ marginTop: 8, background: "#06C755", color: "#fff", padding: 12, borderRadius: 6, fontWeight: 600, textDecoration: "none", display: "block" }}>
                        💬 前往小羊日常 LINE 貼上訂單 →
                      </a>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
