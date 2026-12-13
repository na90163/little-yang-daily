"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { products as initProducts } from "@/lib/products";

const ADMIN_EMAIL = "na90163@gmail.com";
const fmt = (n: number) => new Intl.NumberFormat("zh-TW").format(n);

export default function AdminPage() {
  const [user, setUser] = useState<any>(null);
  const [tab, setTab] = useState<"orders" | "products" | "members">("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    const { data: o } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    const { data: p } = await supabase.from("products").select("*").order("id");
    const { data: m } = await supabase.rpc("get_admin_members");
    if (o) setOrders(o); if (p) setItems(p); if (m) setMembers(m);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); setLoading(false); if (data.user?.email === ADMIN_EMAIL) loadData(); });
  }, []);

  const importInit = async () => {
    const rows = initProducts.map(({ id, brand, category, name, price, active }) => ({ id, brand, category, name, price, stock: 50, active }));
    const { error } = await supabase.from("products").upsert(rows);
    alert(error ? "匯入失敗：" + error.message : "成功匯入所有初始商品！"); loadData();
  };

  const updateOrderStatus = async (id: string, status: string) => { await supabase.from("orders").update({ status }).eq("id", id); loadData(); };
  const delOrder = async (o: any) => {
    if (!confirm(`確定要永久刪除「${o.customer_name}（NT$ ${fmt(o.total_amount)}）」的這筆訂單嗎？`)) return;
    await supabase.from("orders").delete().eq("id", o.id); loadData();
  };

  const updateProduct = async (id: string, field: string, val: any) => {
    await supabase.from("products").update({ [field]: val }).eq("id", id);
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, [field]: val } : x)));
  };

  const uploadImg = async (id: string, file?: File) => {
    if (!file) return;
    const path = `img-${Date.now()}.${file.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file, { upsert: true });
    if (error) return alert("上傳失敗：" + error.message);
    await updateProduct(id, "image", supabase.storage.from("product-images").getPublicUrl(path).data.publicUrl);
  };

  const editMember = async (m: any) => {
    const newName = prompt("請輸入會員姓名：", m.full_name === "未填寫" ? "" : m.full_name);
    if (newName === null) return;
    const newPhone = prompt("請輸入聯絡電話：", m.phone === "未填寫" ? "" : m.phone);
    if (newPhone === null) return;
    await supabase.rpc("update_admin_member", { target_id: m.id, new_name: newName.trim(), new_phone: newPhone.trim() }); loadData();
  };

  const delMember = async (m: any) => {
    if (m.email === ADMIN_EMAIL) return alert("無法刪除管理員自己的帳號！");
    if (!confirm(`確定要永久刪除「${m.email}」及其訂單紀錄嗎？`)) return;
    await supabase.rpc("delete_admin_member", { target_id: m.id }); loadData();
  };

  const exportCSV = () => {
    const csv = "\uFEFF姓名,電話,Email,註冊日期,有效訂單數,累積消費金額\n" + members.map((m) => `${m.full_name},${m.phone},${m.email},${new Date(m.created_at).toLocaleDateString("zh-TW")},${m.order_count},${m.total_spent}`).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" })); a.download = `小羊日常會員_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>載入中...</div>;
  if (!user || user.email !== ADMIN_EMAIL) return <div style={{ padding: 40, textAlign: "center" }}><h3>🔒 僅限管理員存取</h3><a href="/">← 返回首頁登入</a></div>;

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: 16, fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: 12, marginBottom: 16 }}><h2 style={{ margin: 0, fontSize: 18 }}>🐑 小羊日常管理後台</h2><div style={{ display: "flex", gap: 10, alignItems: "center" }}><a href="/" style={{ fontSize: 13, color: "#8c7864" }}>回前台</a><button onClick={async () => { await supabase.auth.signOut(); location.href = "/"; }} style={{ background: "#fff5f2", color: "#8c584c", border: "1px solid #edd6cb", borderRadius: 4, padding: "4px 8px", fontSize: 12, cursor: "pointer" }}>登出</button></div></div>
      <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>{(["orders", "products", "members"] as const).map((k) => (<button key={k} onClick={() => setTab(k)} style={{ flex: 1, padding: 10, borderRadius: 6, border: "1px solid #dfd6c7", background: tab === k ? "#8c7864" : "#fff", color: tab === k ? "#fff" : "#5c4e41", fontWeight: 600, fontSize: 12 }}>{k === "orders" ? `📦 訂單 (${orders.length})` : k === "products" ? `🏷️ 商品 (${items.length})` : `👥 會員 (${members.length})`}</button>))}</div>
      {tab === "orders" && <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>{orders.map((o) => (<div key={o.id} style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 14, borderRadius: 8, fontSize: 13, lineHeight: 1.6 }}><div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 6 }}><b>{o.customer_name}（{o.customer_phone}）</b><span style={{ color: "#8c7864", fontSize: 12 }}>{new Date(o.created_at).toLocaleString("zh-TW")}</span></div><div style={{ whiteSpace: "pre-line", background: "#f8f5ef", padding: 8, borderRadius: 6 }}>{o.items_text}</div>{o.gifts_text && <div style={{ color: "#8c584c", marginTop: 4 }}>🎁 贈品：{o.gifts_text}</div>}<div style={{ marginTop: 6 }}>🚚 {o.delivery_method}：{o.delivery_address}</div><div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}><b>總額：NT$ {fmt(o.total_amount)}</b><div style={{ display: "flex", gap: 6, alignItems: "center" }}><select value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)} style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #8c7864", fontWeight: 600, background: "#fff5f2", fontSize: 12 }}><option value="待匯款 / 處理中">⏳ 待匯款 / 處理中</option><option value="已核帳 / 備貨中">✅ 已核帳 / 備貨中</option><option value="已出貨">🚚 已出貨</option><option value="已完成">🎉 已完成</option><option value="已取消">❌ 已取消</option></select><button onClick={() => delOrder(o)} style={{ background: "#fff5f2", color: "#8c584c", border: "1px solid #edd6cb", borderRadius: 6, padding: "6px 8px", fontSize: 12, cursor: "pointer" }}>🗑️ 刪除</button></div></div></div>))}</div>}
      {tab === "products" && <div style={{ display: "flex", flexDirection: "column", gap: 10 }}><button onClick={importInit} style={{ background: "#5c4e41", color: "#fff", border: 0, borderRadius: 6, padding: 10, fontSize: 13, cursor: "pointer" }}>📥 一鍵匯入/重置初始商品清單</button>{items.map((p) => (<div key={p.id} style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>{p.image && <img src={p.image} alt="" style={{ width: 46, height: 46, objectFit: "cover", borderRadius: 6 }} />}<div style={{ flex: 1, minWidth: 140 }}><small style={{ color: "#8c7864" }}>{p.brand}</small><div style={{ fontSize: 13, fontWeight: 600 }}>{p.name}</div></div><div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, flexWrap: "wrap" }}><span>$</span><input type="number" defaultValue={p.price} onBlur={(e) => updateProduct(p.id, "price", Number(e.target.value))} style={{ width: 62, padding: 6, border: "1px solid #dfd6c7", borderRadius: 4 }} /><span>庫存</span><input type="number" defaultValue={p.stock} onBlur={(e) => updateProduct(p.id, "stock", Number(e.target.value))} style={{ width: 52, padding: 6, border: "1px solid #dfd6c7", borderRadius: 4 }} /><label style={{ background: "#ebe3d5", padding: "6px 10px", borderRadius: 4, cursor: "pointer", fontWeight: 600 }}>📷 換圖<input type="file" accept="image/*" onChange={(e) => uploadImg(p.id, e.target.files?.[0])} style={{ display: "none" }} /></label>{p.image && <button onClick={() => updateProduct(p.id, "image", null)} style={{ background: "#fff5f2", color: "#8c584c", border: "1px solid #edd6cb", padding: "6px 8px", borderRadius: 4, cursor: "pointer" }}>🗑️ 刪圖</button>}</div></div>))}</div>}
      {tab === "members" && <div style={{ display: "flex", flexDirection: "column", gap: 10 }}><button onClick={exportCSV} style={{ background: "#5c4e41", color: "#fff", border: 0, borderRadius: 6, padding: 10, fontSize: 13, cursor: "pointer" }}>📊 一鍵匯出 Excel 會員名單（CSV）</button>{members.map((m) => (<div key={m.id} style={{ background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8, fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}><div><b>{m.full_name}</b> <span style={{ color: "#8c7864", fontSize: 12 }}>（{m.phone}）</span> <button onClick={() => editMember(m)} style={{ background: "#ebe3d5", border: 0, borderRadius: 4, padding: "2px 6px", fontSize: 11, cursor: "pointer" }}>✏️ 編輯</button> {m.email !== ADMIN_EMAIL && <button onClick={() => delMember(m)} style={{ background: "#fff5f2", color: "#8c584c", border: "1px solid #edd6cb", borderRadius: 4, padding: "2px 6px", fontSize: 11, cursor: "pointer" }}>🗑️ 刪除</button>}<div style={{ fontSize: 12, color: "#5c4e41" }}>{m.email}</div><div style={{ fontSize: 11, color: "#968778" }}>註冊日期：{new Date(m.created_at).toLocaleDateString("zh-TW")}</div></div><div style={{ textAlign: "right", fontSize: 12 }}><div>有效訂單：<b>{m.order_count}</b> 筆</div><div style={{ color: "#8c584c", fontWeight: 600 }}>累積消費：NT$ {fmt(m.total_spent)}</div></div></div>))}</div>}
    </main>
  );
}
