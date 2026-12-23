"use client";
import { useEffect, useMemo, useState } from "react";
import { products as initProducts } from "@/lib/products";
import { supabase } from "@/lib/supabase";
import CartDrawer from "./CartDrawer";
import MemberModal from "./MemberModal";

const LOGO_URL = "/logo.png";
const ADMIN_EMAIL = "na90163@gmail.com";
const LINE_URL = "https://lin" + ".ee/VDbyBlt";
const IG_URL = "https://instagram.com";
const baseBrands = ["全部", "愛康", "葡眾", "安麗", "艾多美", "小羊嚴選"];
const DEFAULT_BANNERS: any[] = [];
const DEFAULT_FAQS = [
  { id: "f1", question: "💳 下單後要如何付款與通知對帳？", answer: "送出訂單後系統會顯示匯款帳號（中華郵政 700）。請於轉帳完成後，點擊右下角「💬 LINE 客服」加入官方帳號 @710blung，傳送您的「訂購姓名」與「帳號後五碼」，我們核對無誤後會立即為您安排出貨。" },
  { id: "f2", question: "🚚 運費怎麼計算？下單後多久會收到商品？", answer: "全館商品合計滿 NT$ 1,000 即享免運費（未滿運費 NT$ 60）。確認收到款項後，現貨商品約 1～3 個工作天內寄出，超商取貨約 2～3 天配達指定門市。" },
  { id: "f3", question: "🎁 滿額贈品與多件折扣需要自己加入購物車嗎？", answer: "不需要喔！只要購物車內的指定品牌金額或愛康包數達到活動門檻，結帳系統會自動幫您計算折扣與符合的贈品，並隨貨一併寄出。" },
  { id: "f4", question: "📦 收到商品有問題或需要取消訂單怎麼辦？", answer: "若訂單尚未核帳出貨，可至右上角「會員 → 我的訂單」直接申請取消；收到商品後如有任何疑問或瑕疵，請於 7 日內拍照並聯繫官方 LINE 客服（@710blung）為您協助處理。" },
];
const money = (n: number) => new Intl.NumberFormat("zh-TW").format(Math.round(n));

export default function HomePage() {
  const [list, setList] = useState<any[]>(initProducts);
  const [brand, setBrand] = useState("全部");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [selectedProd, setSelectedProd] = useState<any>(null);
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const [banners, setBanners] = useState<any[]>(DEFAULT_BANNERS);
  const [bIdx, setBIdx] = useState(0);
  const [faqs, setFaqs] = useState<any[]>(DEFAULT_FAQS);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_, s) => setUser(s?.user || null));
    supabase.from("products").select("*").order("sort_order", { ascending: true }).order("sku", { ascending: true }).then(({ data }) => { if (data && data.length > 0) setList(data); });
    supabase.from("banners").select("*").order("sort_order").order("created_at", { ascending: false }).then(({ data }) => {
      if (data && data.length > 0) setBanners(data);
    });
    supabase.from("faqs").select("*").order("sort_order").order("created_at").then(({ data }) => {
      if (data && data.length > 0) setFaqs(data);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const t = setInterval(() => setBIdx((i) => (i + 1) % banners.length), 4000);
    return () => clearInterval(t);
  }, [banners.length]);

  const brands = useMemo(() => {
    const activeBrands = new Set(list.filter((p) => p.active).map((p) => p.brand));
    return baseBrands.filter((b) => b === "全部" || activeBrands.has(b));
  }, [list]);

  const visible = useMemo(() => list
    .filter((p) => p.active && (brand === "全部" || p.brand === brand) && p.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100)), [list, brand, query]);
  const totalCount = useMemo(() => Object.values(cart).reduce((sum, n) => sum + n, 0), [cart]);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      const item = list.find((x) => x.id === id);
      const next = (prev[id] || 0) + delta;
      if (item && next > item.stock) { alert(`抱歉，此商品目前僅剩 ${item.stock} 件庫存！`); return prev; }
      if (next <= 0) { const copy = { ...prev }; delete copy[id]; return copy; }
      return { ...prev, [id]: next };
    });
  };

  return (
    <main>
      <header className="topbar" style={{ position: "sticky", top: 0, zIndex: 40 }}>
        <a className="brandmark" href="#">
          <div style={{ height: 54, width: 54, borderRadius: "50%", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <img
              src={LOGO_URL}
              alt="小羊日常"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                transform: "scale(1.28)",
                mixBlendMode: "multiply",
              }}
            />
          </div>
          <span><b>小羊日常</b><small>Little Yang Daily</small></span>
        </a>
        <nav style={{ alignItems: "center", gap: 10 }}>
          {user?.email === ADMIN_EMAIL && <a href="/admin" style={{ background: "#5c4e41", color: "#fff", borderRadius: 20, padding: "7px 12px", fontSize: 12 }}>⚙️ 後台</a>}
          <button onClick={() => setMemberOpen(true)} style={{ background: "#fff", color: "#5c4e41", border: "1px solid #dfd6c7", borderRadius: 20, padding: "7px 12px", fontSize: 12, cursor: "pointer" }}>👤 {user ? "我的訂單" : "會員"}</button>
          <button onClick={() => setCartOpen(true)} style={{ background: "#fff", color: "#5c4e41", border: "1px solid #dfd6c7", borderRadius: 20, padding: "7px 12px", fontSize: 12, cursor: "pointer" }}>🛒 ({totalCount})</button>
        </nav>
      </header>
      <section className="hero" style={{ minHeight: "auto", paddingTop: 6, paddingBottom: 6 }}>
        <div className="hero-copy">
          <span className="eyebrow">LITTLE YANG DAILY</span>
          <h1>把日常過成<br /><em>喜歡的模樣。</em></h1>
          <p>追求生活中的美好能量</p>
          <a className="primary" href="#mall">開始逛逛 <span>→</span></a>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <img src={LOGO_URL} alt="小羊日常" style={{ width: 540, height: 540, maxWidth: "100%", objectFit: "contain", mixBlendMode: "multiply" }} />
        </div>
      </section>

      {banners.length > 0 && (
        <section style={{ maxWidth: 1120, margin: "12px auto 20px", padding: "0 16px" }}>
          <div style={{ position: "relative", borderRadius: 14, overflow: "hidden", boxShadow: "0 6px 20px rgba(92,78,65,0.12)", background: "#f5efe6" }}>
            <a href="#mall" onClick={() => { if (banners[bIdx]?.target_brand) setBrand(banners[bIdx].target_brand); }} style={{ display: "block" }}>
              <img
                src={banners[bIdx]?.image_url}
                alt="活動輪播"
                onError={(e) => { (e.currentTarget.parentElement!.parentElement!.parentElement as HTMLElement).style.display = "none"; }}
                style={{ width: "100%", maxHeight: 520, objectFit: "contain", display: "block" }}
              />
            </a>
            {banners.length > 1 && (
              <>
                <button onClick={() => setBIdx((i) => (i - 1 + banners.length) % banners.length)} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.85)", border: 0, borderRadius: "50%", width: 32, height: 32, fontSize: 18, cursor: "pointer", color: "#5c4e41" }} aria-label="上一張">‹</button>
                <button onClick={() => setBIdx((i) => (i + 1) % banners.length)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "rgba(255,255,255,0.85)", border: 0, borderRadius: "50%", width: 32, height: 32, fontSize: 18, cursor: "pointer", color: "#5c4e41" }} aria-label="下一張">›</button>
                <div style={{ position: "absolute", bottom: 10, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 6 }}>
                  {banners.map((_, idx) => (
                    <button key={idx} onClick={() => setBIdx(idx)} style={{ width: idx === bIdx ? 18 : 8, height: 8, borderRadius: 99, border: 0, background: idx === bIdx ? "#8c7864" : "rgba(255,255,255,0.8)", cursor: "pointer", transition: "all 0.2s" }} aria-label={`第 ${idx + 1} 張`} />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <section id="promo" style={{ padding: "40px clamp(20px,8vw,110px)", background: "#f8f5ef", borderBottom: "1px solid #dfd6c7" }}>
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <span className="eyebrow">SPECIAL OFFERS</span>
          <h2 style={{ fontSize: 24, margin: "8px 0" }}>館內優惠與<em>免運指南</em></h2>
          <p style={{ color: "#8c7864", fontSize: 13, margin: 0 }}>📦 全館商品合計滿 <b>NT$ 1,000</b> 免運費（未滿運費 NT$ 60）</p>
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
        <div className="section-head"><div><span className="eyebrow">SHOP BY BRAND</span><h2>探索品牌商城</h2></div><span className="count">共 {visible.length} 項商品</span></div>
        <div className="brand-tabs">{brands.map((b) => <button key={b} className={brand === b ? "selected" : ""} onClick={() => setBrand(b)}>{b}</button>)}</div>
        <div className="search"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜尋商品名稱…" /></div>
        <div className="product-grid">
          {visible.map((p) => {
            const q = cart[p.id] || 0;
            const outOfStock = p.stock <= 0;
            const hasRealImg = p.image && !p.image.includes("placeholder");
            return (
              <article className="product-card" key={p.id} style={{ display: "flex", flexDirection: "column", opacity: outOfStock ? 0.65 : 1 }}>
                <div onClick={() => setSelectedProd(p)} className="product-image" style={{ overflow: "hidden", cursor: "pointer" }} title="點擊查看商品詳情">
                  <span>{p.brand}</span>
                  {hasRealImg ? <img src={p.image} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <div>小羊日常</div>}
                </div>
                <div className="product-info" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                  <small>{p.category} · 剩 {p.stock} 件</small>
                  <h3 onClick={() => setSelectedProd(p)} style={{ cursor: "pointer" }} title="點擊查看商品詳情">{p.name}</h3>
                  <div style={{ marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                    <b>NT$ {money(p.price)}</b>
                    {outOfStock ? <span style={{ fontSize: 12, color: "#968778", fontWeight: 600 }}>已售完</span> : q === 0 ? (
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
      </section>
      {selectedProd && (
        <div onClick={() => setSelectedProd(null)} style={{ position: "fixed", inset: 0, background: "rgba(45,36,28,0.55)", zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, maxWidth: 520, width: "100%", maxHeight: "88vh", overflowY: "auto", padding: 20, position: "relative", boxShadow: "0 12px 32px rgba(0,0,0,0.2)", fontFamily: "sans-serif" }}>
            <button onClick={() => setSelectedProd(null)} style={{ position: "sticky", top: 0, float: "right", background: "#ebe3d5", border: 0, borderRadius: "50%", width: 30, height: 30, fontSize: 15, cursor: "pointer", color: "#5c4e41", fontWeight: "bold", zIndex: 10 }}>✕</button>
            <div style={{ fontSize: 12, color: "#8c7864", marginBottom: 4 }}>{selectedProd.brand} · {selectedProd.category}</div>
            <h3 style={{ margin: "0 0 12px", fontSize: 20, color: "#3d332a", paddingRight: 32 }}>{selectedProd.name}</h3>
            {selectedProd.image && !selectedProd.image.includes("placeholder") && (
              <div style={{ position: "relative", marginBottom: 14 }}>
                <img
                  src={selectedProd.image}
                  alt={selectedProd.name}
                  onClick={() => setZoomImg(selectedProd.image)}
                  style={{ width: "100%", maxHeight: 280, objectFit: "contain", borderRadius: 8, background: "#faf7f2", cursor: "zoom-in", display: "block" }}
                  title="點擊放大圖片"
                />
                <span style={{ position: "absolute", right: 8, bottom: 8, background: "rgba(45,36,28,0.6)", color: "#fff", fontSize: 11, padding: "3px 8px", borderRadius: 12, pointerEvents: "none" }}>
                  🔍 點擊放大
                </span>
              </div>
            )}
            <div style={{ background: "#f8f5ef", padding: 14, borderRadius: 8, fontSize: 14, lineHeight: 1.7, color: "#4a3f35", whiteSpace: "pre-line", marginBottom: 14 }}>
              {selectedProd.description || "尚無詳細文字說明，歡迎點擊下方加入購物車或洽詢客服。"}
            </div>
            {selectedProd.detail_image && (
              <div style={{ position: "relative", marginBottom: 14 }}>
                <img
                  src={selectedProd.detail_image}
                  alt="商品詳情圖"
                  onClick={() => setZoomImg(selectedProd.detail_image)}
                  style={{ width: "100%", borderRadius: 8, cursor: "zoom-in", display: "block" }}
                  title="點擊放大詳情圖"
                />
                <span style={{ position: "absolute", right: 8, bottom: 8, background: "rgba(45,36,28,0.6)", color: "#fff", fontSize: 11, padding: "3px 8px", borderRadius: 12, pointerEvents: "none" }}>
                  🔍 點擊放大
                </span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #dfd6c7", paddingTop: 14 }}>
              <div>
                <b style={{ fontSize: 18, color: "#3d332a" }}>NT$ {money(selectedProd.price)}</b>
                <small style={{ display: "block", color: "#8c7864", fontSize: 12 }}>庫存剩餘：{selectedProd.stock} 件</small>
              </div>
              {selectedProd.stock <= 0 ? (
                <span style={{ fontSize: 13, color: "#968778", fontWeight: 600 }}>已售完</span>
              ) : (cart[selectedProd.id] || 0) === 0 ? (
                <button onClick={() => updateQty(selectedProd.id, 1)} style={{ background: "#8c7864", color: "#fff", border: 0, borderRadius: 6, padding: "10px 20px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>+ 加入購物車</button>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 12, background: "#ebe3d5", borderRadius: 6, padding: "6px 14px" }}>
                  <button onClick={() => updateQty(selectedProd.id, -1)} style={{ border: 0, background: "none", cursor: "pointer", fontWeight: "bold", fontSize: 16 }}>-</button>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{cart[selectedProd.id]}</span>
                  <button onClick={() => updateQty(selectedProd.id, 1)} style={{ border: 0, background: "none", cursor: "pointer", fontWeight: "bold", fontSize: 16 }}>+</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {zoomImg && (
        <div
          onClick={() => setZoomImg(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.88)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, cursor: "zoom-out" }}
        >
          <button
            onClick={() => setZoomImg(null)}
            style={{ position: "fixed", top: 16, right: 16, background: "rgba(255,255,255,0.2)", color: "#fff", border: 0, borderRadius: "50%", width: 36, height: 36, fontSize: 18, cursor: "pointer" }}
          >
            ✕
          </button>
          <img
            src={zoomImg}
            alt="放大檢視"
            style={{ maxWidth: "96vw", maxHeight: "90vh", objectFit: "contain", borderRadius: 8 }}
          />
        </div>
      )}

      <CartDrawer cart={cart} updateQty={updateQty} open={cartOpen} setOpen={setCartOpen} user={user} onOpenMember={() => setMemberOpen(true)} list={list} />
      <MemberModal open={memberOpen} setOpen={setMemberOpen} user={user} />

      {faqs.length > 0 && (
        <section style={{ maxWidth: 820, margin: "32px auto", padding: "0 16px" }}>
          <div style={{ textAlign: "center", marginBottom: 16 }}>
            <span className="eyebrow">FAQ</span>
            <h2 style={{ fontSize: 22, margin: "6px 0", color: "#3d332a" }}>常見問題與購物說明</h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {faqs.map((item) => (
              <details
                key={item.id}
                style={{
                  background: "#fff",
                  border: "1px solid #dfd6c7",
                  borderRadius: 10,
                  padding: "14px 16px",
                  fontSize: 13,
                  color: "#5c4e41",
                }}
              >
                <summary style={{ fontWeight: 600, color: "#3d332a", cursor: "pointer", listStyle: "none", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>{item.question}</span>
                  <span style={{ color: "#8c7864", fontSize: 12 }}>▼</span>
                </summary>
                <p style={{ margin: "10px 0 0", paddingTop: 10, borderTop: "1px solid #f0e9dd", lineHeight: 1.75, color: "#5c4e41", whiteSpace: "pre-line" }}>
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}

      <footer className="footer" style={{ flexDirection: "column", alignItems: "stretch", gap: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, fontSize: 13, lineHeight: 1.8, color: "#5c4e41" }}>
          <div>
            <b style={{ fontSize: 16, color: "#3d332a" }}>🐑 小羊日常 Little Yang Daily</b>
            <p style={{ margin: "6px 0 0", color: "#8c7864" }}>追求生活中的美好能量，嚴選日常保健、保養與質感生活好物。</p>
          </div>
          <div>
            <b style={{ color: "#3d332a" }}>💬 客服與社群追蹤</b>
            <div>官方 LINE：<b>@710blung</b></div>
            <div>Instagram：<b>@juju_pursuit</b></div>
            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              <a
                href={LINE_URL}
                target="_blank"
                rel="noreferrer"
                style={{ background: "#06C755", color: "#fff", padding: "6px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                💬 加入官方 LINE
              </a>
              <a
                href={IG_URL}
                target="_blank"
                rel="noreferrer"
                style={{ background: "#fff", color: "#5c4e41", border: "1px solid #dfd6c7", padding: "6px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                📷 Instagram
              </a>
            </div>
          </div>
          <div>
            <b style={{ color: "#3d332a" }}>📦 購物與配送須知</b>
            <div>付款方式：銀行轉帳匯款（核帳後安排出貨）</div>
            <div>配送方式：超商取貨 / 宅配寄送</div>
            <div>退換貨說明：收到商品如有瑕疵，請於 7 日內聯繫官方 LINE</div>
          </div>
        </div>
        <div style={{ borderTop: "1px solid #dfd6c7", paddingTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 12, color: "#8c7864" }}>
          <span>© 2026 小羊日常 Little Yang Daily. All rights reserved.</span>
          <span>商品圖片與商標權均屬原品牌所有</span>
        </div>
      </footer>

      <a
        href={LINE_URL}
        target="_blank"
        rel="noreferrer"
        aria-label="聯繫官方 LINE 客服"
        style={{
          position: "fixed",
          right: 18,
          bottom: 20,
          zIndex: 55,
          background: "#06C755",
          color: "#fff",
          padding: "11px 16px",
          borderRadius: 99,
          fontSize: 13,
          fontWeight: 600,
          textDecoration: "none",
          boxShadow: "0 6px 16px rgba(6, 199, 85, 0.35)",
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        💬 LINE 客服
      </a>
    </main>
  );
}
