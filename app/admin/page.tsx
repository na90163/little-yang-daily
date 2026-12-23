"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { products as initProducts } from "@/lib/products";

const ADMIN = "na90163@gmail.com";
const STD = ["待匯款 / 處理中", "已核帳 / 備貨中", "已出貨", "已完成", "已取消"];
const fmt = (n: number) => new Intl.NumberFormat("zh-TW").format(n);
const BRAND_INFO: Record<string, string> = {
  "小羊嚴選": "小羊親自試用嚴選，把關日常好品質，安心推薦給你。",
  "其他": "嚴選優質原料，通過多項安心檢驗，日常保養首選。"
};
const SKU_PREFIX: Record<string, string> = {
  "小羊嚴選": "YG",
  "愛康": "IK",
  "葡眾": "PZ",
  "安麗": "AM",
  "艾多美": "AT",
};

export default function AdminPage() {
  const [u, setU] = useState<any>(null);
  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [ok, setOk] = useState(false);
  const [ed, setEd] = useState<any>(null);
  const [brand, setBrand] = useState("全部");
  const [kw, setKw] = useState("");
  const [np, setNp] = useState({ sku: "", brand: "", name: "", price: "", stock: "50", category: "" });
  const [nfaq, setNfaq] = useState({ question: "", answer: "" });
  const [ym, setYm] = useState(new Date().toISOString().slice(0, 7));

  const load = async () => {
    const [{ data: o }, { data: p }, { data: m }, { data: b }, { data: f }] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*").order("sort_order", { ascending: true }).order("sku", { ascending: true, nullsFirst: false }).order("id"),
      supabase.rpc("get_admin_members"),
      supabase.from("banners").select("*").order("sort_order").order("created_at", { ascending: false }),
      supabase.from("faqs").select("*").order("sort_order").order("created_at"),
    ]);
    if (o) setOrders(o); if (p) setItems(p); if (m) setMembers(m); if (b) setBanners(b); if (f) setFaqs(f);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setU(data.user); setOk(true);
      if (data.user?.email === ADMIN) load();
    });
  }, []);

  const dlCSV = (header: string, rows: any[][], filename: string) => {
    const csv = "\uFEFF" + header + "\n" + rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    a.download = filename; a.click();
  };

  const autoAssignSku = async () => {
    const missing = items.filter((p) => !p.sku || !String(p.sku).trim());
    if (!missing.length) return alert("所有商品都已經有貨號（SKU）囉！");
    if (!confirm(`共有 ${missing.length} 件商品尚未編碼，確定要自動依品牌補齊貨號（如 PZ-0001）嗎？`)) return;

    const maxMap: Record<string, number> = {};
    items.forEach((p) => {
      const m = String(p.sku || "").trim().match(/^([A-Z]+)-(\d+)$/i);
      if (m) {
        const pre = m[1].toUpperCase(), num = parseInt(m[2], 10);
        if (!maxMap[pre] || num > maxMap[pre]) maxMap[pre] = num;
      }
    });

    for (const p of missing) {
      const pre = SKU_PREFIX[p.brand] || "OT";
      const nextNum = (maxMap[pre] || 0) + 1;
      maxMap[pre] = nextNum;
      const newSku = `${pre}-${String(nextNum).padStart(4, "0")}`;
      await supabase.from("products").update({ sku: newSku }).eq("id", p.id);
    }
    alert(`🎉 已完成 ${missing.length} 件商品自動編碼！`);
    load();
  };
  const importCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.item(0);
    e.target.value = "";
    if (!f) return;
    const text = (await f.text()).replace(/^\uFEFF/, "");
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return alert("CSV 檔案內容為空，請確認至少有一筆商品資料！");

    const parseLine = (line: string) => {
      const res: string[] = [];
      let cur = "", inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
        else if (ch === "," && !inQ) { res.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
      res.push(cur.trim());
      return res;
    };

    const rows = lines.slice(1).map(parseLine).filter((r) => r[3] && r[4]);
    if (!rows.length) return alert("找不到有效的商品資料，請確認「商品名稱」與「價格」欄位都有填寫！");

    const now = Date.now();
    let inserted = 0, updated = 0;
    for (let idx = 0; idx < rows.length; idx++) {
      const r = rows[idx];
      const sku = r[0] || "";
      const dataObj: any = {
        sku: sku || null,
        brand: r[1] || "其他",
        category: r[2] || "一般",
        name: r[3],
        price: Math.max(0, Number(String(r[4]).replace(/[^0-9.]/g, "")) || 0),
        stock: r[5] !== undefined && r[5] !== "" ? Math.max(0, Number(String(r[5]).replace(/[^0-9]/g, "")) || 0) : 50,
        active: true,
      };
      if (r[6]) dataObj.description = r[6];

      const exist = sku ? items.find((i) => String(i.sku || "").trim() === sku) : null;
      if (exist) {
        const { error } = await supabase.from("products").update(dataObj).eq("id", exist.id);
        if (error) return alert("更新失敗：" + error.message);
        updated++;
      } else {
        const { error } = await supabase.from("products").insert({ id: `p-${now}-${idx}`, ...dataObj });
        if (error) return alert("匯入失敗：" + error.message);
        inserted++;
      }
    }
    alert(`🎉 批次處理完成！新增 ${inserted} 件、更新 ${updated} 件商品。`);
    load();
  };

  const addProd = async () => {
    if (!np.name.trim() || !np.price) return alert("請填寫商品名稱與價格");
    const { error } = await supabase.from("products").insert({ id: `p-${Date.now()}`, sku: np.sku.trim() || null, brand: np.brand.trim() || "其他", category: np.category.trim() || "一般", name: np.name.trim(), price: +np.price, stock: +(np.stock || 50), active: true });
    if (error) return alert("新增失敗：" + error.message);
    setNp({ sku: "", brand: "", name: "", price: "", stock: "50", category: "" }); load();
  };

  const addFaq = async () => {
    if (!nfaq.question.trim() || !nfaq.answer.trim()) return alert("請填寫問題與回答內容");
    const { error } = await supabase.from("faqs").insert({ question: nfaq.question.trim(), answer: nfaq.answer.trim(), sort_order: faqs.length + 1 });
    if (error) return alert("新增 FAQ 失敗：" + error.message);
    setNfaq({ question: "", answer: "" }); load();
  };

  const startEd = (o: any) => setEd({ id: o.id, rows: (o.items_text || "").split("\n").filter(Boolean).map((l: string) => {
    const m = l.match(/^(.*?)\s*[x×*]\s*(\d+)/i), name = (m ? m[1] : l).trim(), qty = m ? +m[2] : 1;
    const p = items.find((i) => name.includes(i.name) || i.name.includes(name));
    return { name, old: qty, qty, price: p?.price || 0, pid: p?.id };
  }) });

  const saveEd = async (o: any) => {
    if (!ed) return;
    const diff = ed.rows.reduce((s: number, r: any) => s + (r.qty - r.old) * r.price, 0);
    for (const r of ed.rows) {
      const d = r.qty - r.old, p = items.find((i) => i.id === r.pid);
      if (d && p) await supabase.from("products").update({ stock: Math.max(0, p.stock - d) }).eq("id", p.id);
    }
    const items_text = ed.rows.filter((r: any) => r.qty > 0).map((r: any) => `${r.name} x${r.qty}`).join("\n");
    await supabase.from("orders").update({ items_text, total_amount: Math.max(0, (o.total_amount || 0) + diff) }).eq("id", o.id);
    setEd(null); load();
  };

  const upProd = async (id: string, f: string, v: any) => {
    await supabase.from("products").update({ [f]: v }).eq("id", id);
    setItems((x) => x.map((i) => (i.id === id ? { ...i, [f]: v } : i)));
  };

  const upImg = async (id: string, f?: File, field = "image") => {
    if (!f) return;
    const p = `${field}-${Date.now()}.${f.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("product-images").upload(p, f, { upsert: true });
    if (!error) await upProd(id, field, supabase.storage.from("product-images").getPublicUrl(p).data.publicUrl);
  };

  const uploadBanner = async (f?: File) => {
    if (!f) return;
    const p = `banner-${Date.now()}.${f.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("product-images").upload(p, f, { upsert: true });
    if (error) return alert("圖片上傳失敗：" + error.message);
    const url = supabase.storage.from("product-images").getPublicUrl(p).data.publicUrl;
    const { error: dbErr } = await supabase.from("banners").insert({ image_url: url, target_brand: "全部", sort_order: banners.length + 1 });
    if (dbErr) return alert("儲存輪播失敗：" + dbErr.message);
    load();
  };

  const genDesc = (p: any) => {
    const intro = BRAND_INFO[p.brand] || `【${p.brand || "嚴選品牌"}】品質把關，安心信賴。`;
    const isH = p.category?.includes("保健") || p.name?.match(/益生菌|葉黃素|魚油|維他命|膠原|酵素/);
    upProd(p.id, "description", isH
      ? `✨ 商品特色：${p.name}，專為日常營養補給設計。\n📦 規格容量：請填寫（如：30粒/盒）\n💡 食用方式：每日 1 次，每次 1-2 粒，飯後配溫開水食用。\n🛡️ ${intro}`
      : `✨ 商品特色：${p.name}，嚴選質感好物，提升日常生活品質。\n📦 商品規格：請填寫容量/尺寸\n💡 使用方式：請依包裝說明使用，放置於陰涼乾燥處保存。\n🛡️ ${intro}`);
  };

  const editMem = async (m: any) => {
    const n = prompt("姓名：", m.full_name === "未填寫" ? "" : m.full_name); if (n === null) return;
    const p = prompt("電話：", m.phone === "未填寫" ? "" : m.phone);
    if (p !== null) { await supabase.rpc("update_admin_member", { target_id: m.id, new_name: n.trim(), new_phone: p.trim() }); load(); }
  };
  if (!ok) return <div style={{ padding: 40, textAlign: "center" }}>載入中...</div>;
  if (u?.email !== ADMIN) return <div style={{ padding: 40, textAlign: "center" }}><h3>僅限管理員</h3><a href="/">返回</a></div>;

  const box = { background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8, fontSize: 13 };
  const btn = { background: "#ebe3d5", border: 0, borderRadius: 4, padding: "5px 8px", fontSize: 12, cursor: "pointer" };
  const delBtn = { background: "#fff5f2", color: "#8c584c", border: "1px solid #edd6cb", borderRadius: 4, padding: "5px 8px", fontSize: 12, cursor: "pointer" };
  const darkBtn = { background: "#5c4e41", color: "#fff", border: 0, borderRadius: 6, padding: "8px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer" };
  const inp = { padding: "6px 8px", border: "1px solid #dfd6c7", borderRadius: 4, fontSize: 12 };
  const dashInp = { fontSize: 11, color: "#8c7864", border: "1px dashed #dfd6c7", borderRadius: 4, padding: "2px 6px" };
  const brands = ["全部", ...Array.from(new Set(items.map((p) => p.brand).filter(Boolean)))];
  const cats = Array.from(new Set(items.map((p) => p.category).filter(Boolean)));
  const filtered = items.filter((p) => (brand === "全部" || p.brand === brand) && (!kw || p.name?.includes(kw) || p.brand?.includes(kw) || String(p.sku || "").toLowerCase().includes(kw.toLowerCase())));

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: 16, fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: 12, marginBottom: 14 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>🐑 小羊日常管理後台</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <a href="/" style={{ fontSize: 13, color: "#8c7864" }}>回前台</a>
          <button onClick={async () => { await supabase.auth.signOut(); location.href = "/"; }} style={delBtn}>登出</button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, marginBottom: 14 }}>
        {[["orders", `訂單(${orders.length})`], ["products", `商品(${items.length})`], ["banners", `輪播(${banners.length})`], ["faqs", `FAQ(${faqs.length})`], ["members", `會員(${members.length})`]].map(([k, t]) => (
          <button key={k} onClick={() => setTab(k)} style={{ flex: 1, padding: "9px 4px", borderRadius: 6, border: "1px solid #dfd6c7", background: tab === k ? "#8c7864" : "#fff", color: tab === k ? "#fff" : "#5c4e41", fontWeight: 600, fontSize: 11, cursor: "pointer" }}>{t}</button>
        ))}
      </div>

      {tab === "orders" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 6 }}>
            <input type="month" value={ym} onChange={(e) => setYm(e.target.value)} style={{ ...inp, borderRadius: 6 }} />
            <button onClick={() => {
              const list = orders.filter((o) => o.created_at?.startsWith(ym));
              if (!list.length) return alert(`${ym} 沒有訂單資料`);
              dlCSV("下單時間,姓名,電話,購買內容,贈品,配送方式,配送地址,總金額,狀態", list.map((o) => [new Date(o.created_at).toLocaleString("zh-TW"), o.customer_name, o.customer_phone, (o.items_text || "").replace(/\n/g, " / "), o.gifts_text || "", o.delivery_method, o.delivery_address, o.total_amount, o.status]), `小羊日常訂單_${ym}.csv`);
            }} style={{ ...darkBtn, flex: 1 }}>📊 匯出 {ym} 訂單 (CSV)</button>
          </div>
          {orders.map((o) => {
            const al = !STD.includes(o.status), isEd = ed?.id === o.id;
            return (
              <div key={o.id} style={{ ...box, border: al ? "2px solid #d9534f" : "1px solid #dfd6c7", lineHeight: 1.6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #eee", paddingBottom: 6, marginBottom: 6 }}>
                  <b>{o.customer_name}（{o.customer_phone}）</b>
                  <small style={{ color: "#8c7864" }}>{new Date(o.created_at).toLocaleString("zh-TW")}</small>
                </div>
                {isEd ? (
                  <div style={{ background: "#f8f5ef", padding: 8, borderRadius: 6, display: "flex", flexDirection: "column", gap: 6 }}>
                    {ed.rows.map((r: any, i: number) => (
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, flexWrap: "wrap" }}>
                  <span>$</span><input type="number" defaultValue={p.price} onBlur={(e) => upProd(p.id, "price", +e.target.value)} style={{ ...inp, width: 60 }} />
                  <span>庫存</span><input type="number" defaultValue={p.stock} onBlur={(e) => upProd(p.id, "stock", +e.target.value)} style={{ ...inp, width: 50 }} />
                  <span>排序</span><input type="number" defaultValue={p.sort_order ?? 100} onBlur={(e) => upProd(p.id, "sort_order", +e.target.value)} style={{ ...inp, width: 45 }} />
                  <label style={btn}>主圖<input type="file" accept="image/*" onChange={(e) => upImg(p.id, e.target.files?.item(0) || undefined, "image")} style={{ display: "none" }} /></label>
                  {p.image && <button onClick={() => upProd(p.id, "image", null)} style={delBtn}>刪主圖</button>}
                </div>
                    ))}
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                      <button onClick={() => setEd(null)} style={btn}>取消</button>
                      <button onClick={() => saveEd(o)} style={{ ...btn, background: "#8c7864", color: "#fff" }}>儲存</button>
                    </div>
                  </div>
                ) : <div style={{ whiteSpace: "pre-line", background: "#f8f5ef", padding: 8, borderRadius: 6 }}>{o.items_text}</div>}
                {o.gifts_text && <div style={{ color: "#8c584c", marginTop: 4 }}>🎁 {o.gifts_text}</div>}
                <div style={{ marginTop: 4 }}>🚚 {o.delivery_method}：{o.delivery_address}</div>
                <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <b>NT$ {fmt(o.total_amount)}</b>
                  <div style={{ display: "flex", gap: 6 }}>
                    {!isEd && <button onClick={() => startEd(o)} style={btn}>改數量</button>}
                    <select value={o.status} onChange={async (e) => { await supabase.from("orders").update({ status: e.target.value }).eq("id", o.id); load(); }} style={{ padding: 5, borderRadius: 6, border: "1px solid #8c7864", fontWeight: 600, background: al ? "#ffe6e6" : "#fff5f2", fontSize: 12 }}>
                      {al && <option value={o.status}>{o.status}</option>}
                      {STD.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button onClick={async () => { if (confirm("確定刪除？")) { await supabase.from("orders").delete().eq("id", o.id); load(); } }} style={delBtn}>刪</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {tab === "products" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <datalist id="brand-list">{brands.filter((b) => b !== "全部").map((b: any) => <option key={b} value={b} />)}</datalist>
          <datalist id="cat-list">{cats.map((c: any) => <option key={c} value={c} />)}</datalist>

          <div style={{ ...box, background: "#f8f5ef", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <input placeholder="貨號(選填)" value={np.sku} onChange={(e) => setNp({ ...np, sku: e.target.value })} style={{ ...inp, width: 85 }} />
            <input list="brand-list" placeholder="選擇/輸入廠商" value={np.brand} onChange={(e) => setNp({ ...np, brand: e.target.value })} style={{ ...inp, width: 95 }} />
            <input list="cat-list" placeholder="選擇/輸入分類" value={np.category} onChange={(e) => setNp({ ...np, category: e.target.value })} style={{ ...inp, width: 95 }} />
            <input placeholder="商品名稱*" value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} style={{ ...inp, flex: 1, minWidth: 110 }} />
            <input type="number" placeholder="價格*" value={np.price} onChange={(e) => setNp({ ...np, price: e.target.value })} style={{ ...inp, width: 65 }} />
            <input type="number" placeholder="庫存" value={np.stock} onChange={(e) => setNp({ ...np, stock: e.target.value })} style={{ ...inp, width: 55 }} />
            <button onClick={addProd} style={{ background: "#8c7864", color: "#fff", border: 0, borderRadius: 4, padding: "6px 10px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>➕新增</button>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button onClick={autoAssignSku} style={{ ...darkBtn, background: "#8c584c" }}>🔢 一鍵自動編碼</button>
            <button onClick={() => dlCSV("貨號(SKU),廠商,分類,商品名稱,價格,庫存,狀態", items.map((p) => [p.sku || "", p.brand, p.category, p.name, p.price, p.stock, p.active ? "上架" : "下架"]), `小羊日常商品編碼表_${new Date().toISOString().slice(0, 10)}.csv`)} style={{ ...btn, borderRadius: 6, padding: "8px 10px", fontWeight: 600 }}>📋 匯出編碼總表 (Menu)</button>
            <button onClick={() => dlCSV("貨號(SKU),廠商,分類,商品名稱,價格,庫存,商品說明", [["PZ-0001", "葡眾", "保養品", "蟬花護手霜", 280, 20, "商品特色說明（選填）"], ["YG-0001", "小羊嚴選", "日常用品", "範例商品B", 350, 50, ""]], "商品批次匯入範本.csv")} style={{ ...btn, borderRadius: 6, padding: "8px 10px" }}>📥 下載 CSV 範本</button>
            <label style={{ ...darkBtn, display: "inline-flex", alignItems: "center" }}>📂 上傳 CSV 批次匯入<input type="file" accept=".csv" onChange={importCSV} style={{ display: "none" }} /></label>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <input placeholder="搜尋貨號(如 PZ-0001)、商品或廠商..." value={kw} onChange={(e) => setKw(e.target.value)} style={{ ...inp, flex: 1, minWidth: 160, borderRadius: 6 }} />
            {brands.map((b: any) => (
              <button key={b} onClick={() => setBrand(b)} style={{ padding: "5px 10px", borderRadius: 16, border: "1px solid #8c7864", background: brand === b ? "#8c7864" : "#fff", color: brand === b ? "#fff" : "#5c4e41", fontSize: 12, fontWeight: 600 }}>{b}</button>
            ))}
          </div>

          {filtered.map((p) => (
            <div key={p.id} style={{ ...box, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {p.image && <img src={p.image} alt="" style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 6 }} />}
                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ display: "flex", gap: 4, marginBottom: 4, flexWrap: "wrap" }}>
                    <input defaultValue={p.sku || ""} placeholder="#貨號" onBlur={(e) => upProd(p.id, "sku", e.target.value.trim() || null)} style={{ ...dashInp, width: 82, fontFamily: "monospace", fontWeight: 600, color: "#5c4e41", background: "#f8f5ef" }} />
                    <input list="brand-list" defaultValue={p.brand || ""} placeholder="廠商" onBlur={(e) => upProd(p.id, "brand", e.target.value.trim())} style={{ ...dashInp, width: 80 }} />
                    <input list="cat-list" defaultValue={p.category || ""} placeholder="分類" onBlur={(e) => upProd(p.id, "category", e.target.value.trim())} style={{ ...dashInp, width: 75 }} />
                  </div>
                  <input defaultValue={p.name || ""} placeholder="商品名稱" onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== p.name) upProd(p.id, "name", v); }} style={{ ...dashInp, fontWeight: 600, fontSize: 13, color: "#333", width: "100%", boxSizing: "border-box" }} />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                  <span>$</span><input type="number" defaultValue={p.price} onBlur={(e) => upProd(p.id, "price", +e.target.value)} style={{ ...inp, width: 60 }} />
                  <span>庫存</span><input type="number" defaultValue={p.stock} onBlur={(e) => upProd(p.id, "stock", +e.target.value)} style={{ ...inp, width: 50 }} />
                  <label style={btn}>主圖<input type="file" accept="image/*" onChange={(e) => upImg(p.id, e.target.files?.item(0) || undefined, "image")} style={{ display: "none" }} /></label>
                  {p.image && <button onClick={() => upProd(p.id, "image", null)} style={delBtn}>刪主圖</button>}
                </div>
              </div>

              <div style={{ background: "#faf7f2", padding: 8, borderRadius: 6, display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: "#8c7864", fontWeight: 600 }}>📝 商品資訊：</span>
                    <button type="button" onClick={() => genDesc(p)} style={{ background: "#f3ece1", color: "#5c4e41", border: "1px solid #d5c7b2", borderRadius: 4, padding: "2px 6px", fontSize: 11, cursor: "pointer" }}>✨ 一鍵生成草稿</button>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <label style={btn}>📄 {p.detail_image ? "更換詳情圖" : "上傳詳情圖"}<input type="file" accept="image/*" onChange={(e) => upImg(p.id, e.target.files?.item(0) || undefined, "detail_image")} style={{ display: "none" }} /></label>
                    {p.detail_image && <>
                      <a href={p.detail_image} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#8c7864" }}>預覽</a>
                      <button onClick={() => upProd(p.id, "detail_image", null)} style={delBtn}>刪圖</button>
                    </>}
                  </div>
                </div>
                <textarea rows={2} value={p.description || ""} placeholder="輸入簡短重點，或點擊上方「✨ 一鍵生成草稿」..." onChange={(e) => setItems((x) => x.map((i) => (i.id === p.id ? { ...i, description: e.target.value } : i)))} onBlur={(e) => upProd(p.id, "description", e.target.value.trim())} style={{ ...inp, width: "100%", boxSizing: "border-box", lineHeight: 1.5, resize: "vertical" }} />
              </div>
            </div>
          ))}
        </div>
      )}
      {tab === "banners" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ ...box, background: "#f8f5ef", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#5c4e41" }}>建議尺寸比例 <b>16:6</b>（如 1200×450），上傳後首頁將自動切換顯示。</span>
            <label style={{ ...darkBtn, display: "inline-flex", alignItems: "center" }}>🖼️ 新增廣告輪播圖<input type="file" accept="image/*" onChange={(e) => uploadBanner(e.target.files?.item(0) || undefined)} style={{ display: "none" }} /></label>
          </div>
          {banners.length === 0 ? <p style={{ color: "#968778", fontSize: 13, textAlign: "center", padding: 20 }}>目前後台尚未上傳輪播圖。</p> : banners.map((b) => (
            <div key={b.id} style={{ ...box, display: "flex", flexDirection: "column", gap: 8 }}>
              <img src={b.image_url} alt="廣告預覽" style={{ width: "100%", maxHeight: 180, objectFit: "cover", borderRadius: 6 }} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                  <span>點擊跳轉品牌：</span>
                  <select value={b.target_brand || "全部"} onChange={async (e) => { await supabase.from("banners").update({ target_brand: e.target.value }).eq("id", b.id); load(); }} style={inp}>
                    {["全部", "小羊嚴選", "愛康", "葡眾", "安麗", "艾多美"].map((br) => <option key={br} value={br}>{br}</option>)}
                  </select>
                  <span>排序：</span>
                  <input type="number" defaultValue={b.sort_order ?? 0} onBlur={async (e) => { await supabase.from("banners").update({ sort_order: +e.target.value }).eq("id", b.id); load(); }} style={{ ...inp, width: 55 }} />
                </div>
                <button onClick={async () => { if (confirm("確定刪除此張輪播圖？")) { await supabase.from("banners").delete().eq("id", b.id); load(); } }} style={delBtn}>刪除廣告</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "faqs" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ ...box, background: "#f8f5ef", display: "flex", flexDirection: "column", gap: 8 }}>
            <b style={{ fontSize: 13, color: "#5c4e41" }}>➕ 新增常見問題</b>
            <input placeholder="輸入問題標題（例如：💳 下單後要如何付款？）" value={nfaq.question} onChange={(e) => setNfaq({ ...nfaq, question: e.target.value })} style={{ ...inp, width: "100%", boxSizing: "border-box" }} />
            <textarea rows={3} placeholder="輸入詳細回答內容..." value={nfaq.answer} onChange={(e) => setNfaq({ ...nfaq, answer: e.target.value })} style={{ ...inp, width: "100%", boxSizing: "border-box", resize: "vertical" }} />
            <button onClick={addFaq} style={{ ...darkBtn, alignSelf: "flex-end" }}>新增 FAQ</button>
          </div>
          {faqs.map((f) => (
            <div key={f.id} style={{ ...box, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span style={{ fontSize: 11, color: "#8c7864" }}>排序</span>
                <input type="number" defaultValue={f.sort_order ?? 0} onBlur={async (e) => { await supabase.from("faqs").update({ sort_order: +e.target.value }).eq("id", f.id); load(); }} style={{ ...inp, width: 48 }} />
                <input defaultValue={f.question} onBlur={async (e) => { const v = e.target.value.trim(); if (v && v !== f.question) { await supabase.from("faqs").update({ question: v }).eq("id", f.id); load(); } }} style={{ ...inp, flex: 1, fontWeight: 600 }} />
                <button onClick={async () => { if (confirm("確定刪除此題 FAQ？")) { await supabase.from("faqs").delete().eq("id", f.id); load(); } }} style={delBtn}>刪除</button>
              </div>
              <textarea rows={3} defaultValue={f.answer} onBlur={async (e) => { const v = e.target.value.trim(); if (v && v !== f.answer) { await supabase.from("faqs").update({ answer: v }).eq("id", f.id); load(); } }} style={{ ...inp, width: "100%", boxSizing: "border-box", lineHeight: 1.6, resize: "vertical" }} />
            </div>
          ))}
        </div>
      )}

      {tab === "members" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button onClick={() => dlCSV("姓名,電話,Email,註冊日期,有效訂單數,累積消費", members.map((m) => [m.full_name, m.phone, m.email, new Date(m.created_at).toLocaleDateString("zh-TW"), m.order_count, m.total_spent]), `members_${new Date().toISOString().slice(0, 10)}.csv`)} style={darkBtn}>匯出 CSV</button>
          {members.map((m) => (
            <div key={m.id} style={{ ...box, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <b>{m.full_name}</b>（{m.phone}）
                <div style={{ fontSize: 12, color: "#8c7864" }}>{m.email} ｜ {new Date(m.created_at).toLocaleDateString("zh-TW")}</div>
                <div style={{ fontSize: 12, color: "#5c4e41" }}>訂單：{m.order_count} 筆 ｜ 消費：NT$ {fmt(m.total_spent)}</div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => editMem(m)} style={btn}>編輯</button>
                {m.email !== ADMIN && <button onClick={async () => { if (confirm("確定刪除？")) { await supabase.rpc("delete_admin_member", { target_id: m.id }); load(); } }} style={delBtn}>刪除</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
