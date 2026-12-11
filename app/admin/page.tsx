"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { products as initProducts } from "@/lib/products";

const ADMIN_EMAIL = "na90163@gmail.com";
const fmt = (n: number) => new Intl.NumberFormat("zh-TW").format(n);

export default function AdminPage() {
  const [user, setUser] = useState<any>(null);
  const [tab, setTab] = useState<"orders" | "products">("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const { data: o } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    const { data: p } = await supabase.from("products").select("*").order("id");
    if (o) setOrders(o);
    if (p) setItems(p);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
      if (data.user?.email === ADMIN_EMAIL) loadData();
    });
  }, []);

  const importInit = async () => {
    const rows = initProducts.map(({ id, brand, category, name, price, active }) => ({ id, brand, category, name, price, stock: 50, active }));
    const { error } = await supabase.from("products").upsert(rows);
    alert(error ? "匯入失敗：" + error.message : "成功匯入所有初始商品（預設庫存 50）！");
    loadData();
  };

  const updateOrderStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    loadData();
  };

  const updateProduct = async (id: string, field: string, val: any) => {
    await supabase.from("products").update({ [field]: val }).eq("id", id);
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, [field]: val } : x)));
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>載入中...</div>;
  if (!user || user.email !== ADMIN_EMAIL) {
    return <div style={{ padding: 40, textAlign: "center" }}><h3>🔒 僅限管理員存取</h3><p>請先回首頁登入管理員帳號（{ADMIN_EMAIL}）再進入此頁面。</p><a href="/" style={{ color: "#8c7864", fontWeight: "bold" }}>← 返回首頁登入</a></div>;
  }

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: 16, fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: 12, marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>🐑 小羊日常管理後台</h2>
        <a href="/" style={{ fontSize: 13, color: "#8c7864" }}>← 回前台商城</a>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button onClick={() => setTab("orders")} style={{ flex: 1, padding: 10, borderRadius: 6, border: "1px solid #dfd6c7", background: tab === "orders" ? "#8c7864" : "#fff", color: tab === "orders" ? "#fff" : "#5c4e41", fontWeight: 600 }}>📦 訂單與對帳 ({orders.length})</button>
        <button onClick={() => setTab("products")} style={{ flex: 1, padding: 10, borderRadius: 6, border: "1px solid #dfd6c7", background: tab === "products" ? "#8c7864" : "#fff", color: tab === "products" ? "#fff" : "#5c4e41", fontWeight: 600 }}>🏷️ 價格與庫存 ({items.length})</button>
      </div>
      {tab === "orders" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {orders.map((o) => (
            <div key={o.id} style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 14, borderRadius: 8, fontSize: 13, lineHeight: 1.6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 6 }}>
                <b>{o.customer_name}（{o.customer_phone}）</b>
                <span style={{ color: "#8c7864", fontSize: 12 }}>{new Date(o.created_at).toLocaleString("zh-TW")}</span>
              </div>
              <div style={{ whiteSpace: "pre-line", background: "#f8f5ef", padding: 8, borderRadius: 6 }}>{o.items_text}</div>
              {o.gifts_text && <div style={{ color: "#8c584c", marginTop: 4 }}>🎁 贈品：{o.gifts_text}</div>}
              <div style={{ marginTop: 6 }}>🚚 {o.delivery_method}：{o.delivery_address}</div>
              <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <b style={{ fontSize: 15 }}>總額：NT$ {fmt(o.total_amount)}</b>
                <select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #8c7864", fontWeight: 600, background: "#fff5f2" }}>
                  <option value="待匯款 / 處理中">⏳ 待匯款 / 處理中</option>
                  <option value="已核帳 / 備貨中">✅ 已核帳 / 備貨中</option>
                  <option value="已出貨">🚚 已出貨</option>
                  <option value="已完成">🎉 已完成</option>
                  <option value="已取消">❌ 已取消</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button onClick={importInit} style={{ background: "#5c4e41", color: "#fff", border: 0, borderRadius: 6, padding: 10, fontSize: 13, cursor: "pointer" }}>📥 一鍵匯入/重置初始商品清單</button>
          {items.map((p) => (
            <div key={p.id} style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 160 }}><small style={{ color: "#8c7864" }}>{p.brand} · {p.category}</small><div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div></div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                <span>$</span><input type="number" defaultValue={p.price} onBlur={(e) => updateProduct(p.id, "price", Number(e.target.value))} style={{ width: 68, padding: 6, border: "1px solid #dfd6c7", borderRadius: 4 }} />
                <span>庫存</span><input type="number" defaultValue={p.stock} onBlur={(e) => updateProduct(p.id, "stock", Number(e.target.value))} style={{ width: 58, padding: 6, border: "1px solid #dfd6c7", borderRadius: 4 }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
