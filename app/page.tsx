"use client";
import { useEffect, useMemo, useState } from "react";
import { products as initProducts } from "@/lib/products";
import { supabase } from "@/lib/supabase";
import CartDrawer from "./CartDrawer";
import MemberModal from "./MemberModal";

const LOGO_URL = "/logo.png";
const ADMIN_EMAIL = "na90163@gmail.com";
const brands = ["全部", "愛康", "葡眾", "安麗", "艾多美"];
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

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_, s) => setUser(s?.user || null));
    supabase.from("products").select("*").then(({ data }) => { if (data && data.length > 0) setList(data); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const visible = useMemo(() => list.filter((p) => p.active && (brand === "全部" || p.brand === brand) && p.name.toLowerCase().includes(query.trim().toLowerCase())), [list, brand, query]);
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
          <img src={LOGO_URL} alt="小羊日常" style={{ height: 54, width: 54, objectFit: "cover", borderRadius: "50%" }} />
          <span><b>小羊日常</b><small>Little Yang Daily</small></span>
        </a>
        <nav style={{ alignItems: "center", gap: 10 }}>
          {user?.email === ADMIN_EMAIL && <a href="/admin" style={{ background: "#5c4e41", color: "#fff", borderRadius: 20, padding: "7px 12px", fontSize: 12 }}>⚙️ 後台</a>}
          <button onClick={() => setMemberOpen(true)} style={{ background: "#fff", color: "#5c4e41", border: "1px solid #dfd6c7", borderRadius: 20, padding: "7px 12px", fontSize: 12, cursor: "pointer" }}>👤 {user ? "我的訂單" : "會員"}</button>
          <button onClick={() => setCartOpen(true)} style={{ background: "#8c7864", color: "#fff", border: 0, borderRadius: 20, padding: "8px 14px", fontSize: 13, cursor: "pointer" }}>🛒 ({totalCount})</button>
        </nav>
      </header>
{/* 1. 在商品圖片外層補上 onClick 觸發彈窗 */}
<div onClick={() => setSelectedProd(p)} className="product-image" style={{ overflow: "hidden", cursor: "pointer" }}>
  {/* 原本的圖片內容 */}
</div>

{/* 2. 在商品標題補上 onClick 觸發彈窗 */}
<h3 onClick={() => setSelectedProd(p)} style={{ cursor: "pointer" }}>{p.name}</h3>
      {selectedProd && (
        <div onClick={() => setSelectedProd(null)} style={{ position: "fixed", inset: 0, background: "rgba(45,36,28,0.55)", zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, maxWidth: 520, width: "100%", maxHeight: "88vh", overflowY: "auto", padding: 20, position: "relative", boxShadow: "0 12px 32px rgba(0,0,0,0.2)", fontFamily: "sans-serif" }}>
            <button onClick={() => setSelectedProd(null)} style={{ position: "sticky", top: 0, float: "right", background: "#ebe3d5", border: 0, borderRadius: "50%", width: 30, height: 30, fontSize: 15, cursor: "pointer", color: "#5c4e41", fontWeight: "bold" }}>✕</button>
            <div style={{ fontSize: 12, color: "#8c7864", marginBottom: 4 }}>{selectedProd.brand} · {selectedProd.category}</div>
            <h3 style={{ margin: "0 0 12px", fontSize: 20, color: "#3d332a", paddingRight: 32 }}>{selectedProd.name}</h3>
            {selectedProd.image && !selectedProd.image.includes("placeholder") && (
              <img src={selectedProd.image} alt={selectedProd.name} style={{ width: "100%", maxHeight: 280, objectFit: "contain", borderRadius: 8, background: "#faf7f2", marginBottom: 14 }} />
            )}
            <div style={{ background: "#f8f5ef", padding: 14, borderRadius: 8, fontSize: 14, lineHeight: 1.7, color: "#4a3f35", whiteSpace: "pre-line", marginBottom: 14 }}>
              {selectedProd.description || "尚無詳細文字說明，歡迎點擊下方加入購物車或洽詢客服。"}
            </div>
            {selectedProd.detail_image && (
              <img src={selectedProd.detail_image} alt="商品詳情圖" style={{ width: "100%", borderRadius: 8, marginBottom: 14, display: "block" }} />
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

      <CartDrawer cart={cart} updateQty={updateQty} open={cartOpen} setOpen={setCartOpen} user={user} onOpenMember={() => setMemberOpen(true)} list={list} />
      <MemberModal open={memberOpen} setOpen={setMemberOpen} user={user} />

      <footer className="footer">
        <div><b>小羊日常 Little Yang Daily</b><p>追求生活中的美好能量</p></div>
        <small>© 2026 Little Yang Daily.</small>
      </footer>
    </main>
  );
}
