"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { products as initProducts } from "@/lib/products";

const ADMIN = "na90163@gmail.com";
const STD = ["待匯款 / 處理中", "已核帳 / 備貨中", "已出貨", "已完成", "已取消"];
const fmt = (n: number) => new Intl.NumberFormat("zh-TW").format(n);

export default function AdminPage() {
  const [u, setU] = useState<any>(null);
  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [ok, setOk] = useState(false);
  const [ed, setEd] = useState<any>(null);
  const [brand, setBrand] = useState("全部");
  const [kw, setKw] = useState("");
  const [np, setNp] = useState({ brand: "", name: "", price: "", stock: "50", category: "" });
  const [ym, setYm] = useState(new Date().toISOString().slice(0, 7));

  const load = async () => {
    const [{ data: o }, { data: p }, { data: m }] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*").order("id"),
      supabase.rpc("get_admin_members"),
    ]);
    if (o) setOrders(o);
    if (p) setItems(p);
    if (m) setMembers(m);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setU(data.user);
      setOk(true);
      if (data.user?.email === ADMIN) load();
    });
  }, []);

  const addProd = async () => {
    if (!np.name.trim() || !np.price) return alert("請填寫商品名稱與價格");
    const row = {
      id: `p-${Date.now()}`,
      brand: np.brand.trim() || "其他",
      category: np.category.trim() || "一般",
      name: np.name.trim(),
      price: +np.price,
      stock: +(np.stock || 50),
      active: true,
    };
    const { error } = await supabase.from("products").insert(row);
    if (error) return alert("新增失敗：" + error.message);
    setNp({ brand: "", name: "", price: "", stock: "50", category: "" });
    load();
  };

  const exportOrders = () => {
    const list = orders.filter((o) => o.created_at?.startsWith(ym));
    if (!list.length) return alert(`${ym} 沒有訂單資料`);
    const csv =
      "\uFEFF下單時間,姓名,電話,購買內容,贈品,配送方式,配送地址,總金額,狀態\n" +
      list
        .map((o) =>
          [
            new Date(o.created_at).toLocaleString("zh-TW"),
            o.customer_name,
            o.customer_phone,
            (o.items_text || "").replace(/\n/g, " / "),
            o.gifts_text || "",
            o.delivery_method,
            o.delivery_address,
            o.total_amount,
            o.status,
          ]
            .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
            .join(",")
        )
        .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    a.download = `小羊日常訂單_${ym}.csv`;
    a.click();
  };

  const startEd = (o: any) =>
    setEd({
      id: o.id,
      rows: (o.items_text || "")
        .split("\n")
        .filter(Boolean)
        .map((l: string) => {
          const m = l.match(/^(.*?)\s*[x×*]\s*(\d+)/i),
            name = (m ? m[1] : l).trim(),
            qty = m ? +m[2] : 1;
          const p = items.find((i) => name.includes(i.name) || i.name.includes(name));
          return { name, old: qty, qty, price: p?.price || 0, pid: p?.id };
        }),
    });

  const saveEd = async (o: any) => {
    if (!ed) return;
    const diff = ed.rows.reduce((s: number, r: any) => s + (r.qty - r.old) * r.price, 0);
    for (const r of ed.rows) {
      const d = r.qty - r.old,
        p = items.find((i) => i.id === r.pid);
      if (d && p) await supabase.from("products").update({ stock: Math.max(0, p.stock - d) }).eq("id", p.id);
    }
    const items_text = ed.rows
      .filter((r: any) => r.qty > 0)
      .map((r: any) => `${r.name} x${r.qty}`)
      .join("\n");
    await supabase
      .from("orders")
      .update({ items_text, total_amount: Math.max(0, (o.total_amount || 0) + diff) })
      .eq("id", o.id);
    setEd(null);
    load();
  };

  const upProd = async (id: string, f: string, v: any) => {
    await supabase.from("products").update({ [f]: v }).eq("id", id);
    setItems((x) => x.map((i) => (i.id === id ? { ...i, [f]: v } : i)));
  };

  const upImg = async (id: string, f?: File) => {
    if (!f) return;
    const p = `img-${Date.now()}.${f.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase.storage.from("product-images").upload(p, f, { upsert: true });
    if (!error)
      await upProd(id, "image", supabase.storage.from("product-images").getPublicUrl(p).data.publicUrl);
  };

  const editMem = async (m: any) => {
    const n = prompt("姓名：", m.full_name === "未填寫" ? "" : m.full_name);
    if (n === null) return;
    const p = prompt("電話：", m.phone === "未填寫" ? "" : m.phone);
    if (p !== null) {
      await supabase.rpc("update_admin_member", { target_id: m.id, new_name: n.trim(), new_phone: p.trim() });
      load();
    }
  };

  const exportCSV = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "\uFEFF姓名,電話,Email,註冊日期,有效訂單數,累積消費\n" +
            members
              .map(
                (m) =>
                  `${m.full_name},${m.phone},${m.email},${new Date(m.created_at).toLocaleDateString("zh-TW")},${m.order_count},${m.total_spent}`
              )
              .join("\n"),
        ],
        { type: "text/csv;charset=utf-8;" }
      )
    );
    a.download = `members_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  if (!ok) return <div style={{ padding: 40, textAlign: "center" }}>載入中...</div>;
  if (u?.email !== ADMIN)
    return (
      <div style={{ padding: 40, textAlign: "center" }}>
        <h3>僅限管理員</h3>
        <a href="/">返回</a>
      </div>
    );

  const box = { background: "#fff", border: "1px solid #dfd6c7", padding: 12, borderRadius: 8, fontSize: 13 };
  const btn = { background: "#ebe3d5", border: 0, borderRadius: 4, padding: "5px 8px", fontSize: 12 };
  const delBtn = {
    background: "#fff5f2",
    color: "#8c584c",
    border: "1px solid #edd6cb",
    borderRadius: 4,
    padding: "5px 8px",
    fontSize: 12,
  };
  const inp = { padding: "6px 8px", border: "1px solid #dfd6c7", borderRadius: 4, fontSize: 12 };
  const brands = ["全部", ...Array.from(new Set(items.map((p) => p.brand).filter(Boolean)))];
  const cats = Array.from(new Set(items.map((p) => p.category).filter(Boolean)));
  const filtered = items.filter(
    (p) => (brand === "全部" || p.brand === brand) && (!kw || p.name?.includes(kw) || p.brand?.includes(kw))
  );

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: 16, fontFamily: "sans-serif" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #dfd6c7",
          paddingBottom: 12,
          marginBottom: 14,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 18 }}>🐑 小羊日常管理後台</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <a href="/" style={{ fontSize: 13, color: "#8c7864" }}>
            回前台
          </a>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              location.href = "/";
            }}
            style={delBtn}
          >
            登出
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
        {[
          ["orders", `訂單(${orders.length})`],
          ["products", `商品(${items.length})`],
          ["members", `會員(${members.length})`],
        ].map(([k, t]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            style={{
              flex: 1,
              padding: 10,
              borderRadius: 6,
              border: "1px solid #dfd6c7",
              background: tab === k ? "#8c7864" : "#fff",
              color: tab === k ? "#fff" : "#5c4e41",
              fontWeight: 600,
              fontSize: 12,
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="month"
              value={ym}
              onChange={(e) => setYm(e.target.value)}
              style={{ padding: "7px 10px", border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13 }}
            />
            <button
              onClick={exportOrders}
              style={{
                flex: 1,
                background: "#5c4e41",
                color: "#fff",
                border: 0,
                borderRadius: 6,
                padding: "9px 12px",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              📊 匯出 {ym} 訂單 (Excel CSV)
            </button>
          </div>
          {orders.map((o) => {
            const al = !STD.includes(o.status),
              isEd = ed?.id === o.id;
            return (
              <div
                key={o.id}
                style={{ ...box, border: al ? "2px solid #d9534f" : "1px solid #dfd6c7", lineHeight: 1.6 }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #eee",
                    paddingBottom: 6,
                    marginBottom: 6,
                  }}
                >
                  <b>
                    {o.customer_name}（{o.customer_phone}）
                  </b>
                  <small style={{ color: "#8c7864" }}>{new Date(o.created_at).toLocaleString("zh-TW")}</small>
                </div>
                {isEd ? (
                  <div
                    style={{
                      background: "#f8f5ef",
                      padding: 8,
                      borderRadius: 6,
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    {ed.rows.map((r: any, i: number) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>
                          {r.name} (${r.price})
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={r.qty}
                          onChange={(e) =>
                            setEd({
                              ...ed,
                              rows: ed.rows.map((x: any, j: number) =>
                                j === i ? { ...x, qty: Math.max(0, +e.target.value) } : x
                              ),
                            })
                          }
                          style={{
                            width: 55,
                            padding: 4,
                            border: "1px solid #8c7864",
                            borderRadius: 4,
                            textAlign: "center",
                          }}
                        />
                      </div>
                    ))}
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                      <button onClick={() => setEd(null)} style={btn}>
                        取消
                      </button>
                      <button onClick={() => saveEd(o)} style={{ ...btn, background: "#8c7864", color: "#fff" }}>
                        儲存
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ whiteSpace: "pre-line", background: "#f8f5ef", padding: 8, borderRadius: 6 }}>
                    {o.items_text}
                  </div>
                )}
                {o.gifts_text && <div style={{ color: "#8c584c", marginTop: 4 }}>🎁 {o.gifts_text}</div>}
                <div style={{ marginTop: 4 }}>
                  🚚 {o.delivery_method}：{o.delivery_address}
                </div>
                <div style={{ marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <b>NT$ {fmt(o.total_amount)}</b>
                  <div style={{ display: "flex", gap: 6 }}>
                    {!isEd && (
                      <button onClick={() => startEd(o)} style={btn}>
                        改數量
                      </button>
                    )}
                    <select
                      value={o.status}
                      onChange={async (e) => {
                        await supabase.from("orders").update({ status: e.target.value }).eq("id", o.id);
                        load();
                      }}
                      style={{
                        padding: 5,
                        borderRadius: 6,
                        border: "1px solid #8c7864",
                        fontWeight: 600,
                        background: al ? "#ffe6e6" : "#fff5f2",
                        fontSize: 12,
                      }}
                    >
                      {al && <option value={o.status}>{o.status}</option>}
                      {STD.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={async () => {
                        if (confirm("確定刪除？")) {
                          await supabase.from("orders").delete().eq("id", o.id);
                          load();
                        }
                      }}
                      style={delBtn}
                    >
                      刪
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "products" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <datalist id="brand-list">
            {brands.filter((b) => b !== "全部").map((b: any) => (
              <option key={b} value={b} />
            ))}
          </datalist>
          <datalist id="cat-list">
            {cats.map((c: any) => (
              <option key={c} value={c} />
            ))}
          </datalist>

          <div style={{ ...box, background: "#f8f5ef", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <input
              list="brand-list"
              placeholder="選擇/輸入廠商"
              value={np.brand}
              onChange={(e) => setNp({ ...np, brand: e.target.value })}
              style={{ ...inp, width: 105 }}
            />
            <input
              list="cat-list"
              placeholder="選擇/輸入分類"
              value={np.category}
              onChange={(e) => setNp({ ...np, category: e.target.value })}
              style={{ ...inp, width: 105 }}
            />
            <input
              placeholder="商品名稱*"
              value={np.name}
              onChange={(e) => setNp({ ...np, name: e.target.value })}
              style={{ ...inp, flex: 1, minWidth: 110 }}
            />
            <input
              type="number"
              placeholder="價格*"
              value={np.price}
              onChange={(e) => setNp({ ...np, price: e.target.value })}
              style={{ ...inp, width: 65 }}
            />
            <input
              type="number"
              placeholder="庫存"
              value={np.stock}
              onChange={(e) => setNp({ ...np, stock: e.target.value })}
              style={{ ...inp, width: 55 }}
            />
            <button
              onClick={addProd}
              style={{
                background: "#8c7864",
                color: "#fff",
                border: 0,
                borderRadius: 4,
                padding: "6px 10px",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              ➕新增
            </button>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              onClick={async () => {
                const { error } = await supabase.from("products").upsert(
                  initProducts.map(({ id, brand, category, name, price, active }) => ({
                    id,
                    brand,
                    category,
                    name,
                    price,
                    stock: 50,
                    active,
                  }))
                );
                alert(error ? error.message : "匯入成功");
                load();
              }}
              style={{
                background: "#5c4e41",
                color: "#fff",
                border: 0,
                borderRadius: 6,
                padding: "8px 12px",
                fontSize: 12,
              }}
            >
              匯入初始商品
            </button>
            <input
              placeholder="搜尋商品或廠商..."
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              style={{ flex: 1, padding: "8px 10px", border: "1px solid #dfd6c7", borderRadius: 6, fontSize: 13 }}
            />
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {brands.map((b: any) => (
              <button
                key={b}
                onClick={() => setBrand(b)}
                style={{
                  padding: "5px 10px",
                  borderRadius: 16,
                  border: "1px solid #8c7864",
                  background: brand === b ? "#8c7864" : "#fff",
                  color: brand === b ? "#fff" : "#5c4e41",
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {b}
              </button>
            ))}
          </div>
          {filtered.map((p) => (
            <div key={p.id} style={{ ...box, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {p.image && <img src={p.image} alt="" style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 6 }} />}
              <div style={{ flex: 1, minWidth: 150 }}>
                <div style={{ display: "flex", gap: 4, marginBottom: 4 }}>
                  <input
                    list="brand-list"
                    defaultValue={p.brand || ""}
                    placeholder="廠商名稱"
                    onBlur={(e) => upProd(p.id, "brand", e.target.value.trim())}
                    style={{
                      fontSize: 11,
                      color: "#8c7864",
                      border: "1px dashed #dfd6c7",
                      borderRadius: 4,
                      padding: "2px 6px",
                      width: 95,
                    }}
                  />
                  <input
                    list="cat-list"
                    defaultValue={p.category || ""}
                    placeholder="分類"
                    onBlur={(e) => upProd(p.id, "category", e.target.value.trim())}
                    style={{
                      fontSize: 11,
                      color: "#8c7864",
                      border: "1px dashed #dfd6c7",
                      borderRadius: 4,
                      padding: "2px 6px",
                      width: 85,
                    }}
                  />
                </div>
                  <input
                  defaultValue={p.name || ""}
                  placeholder="商品名稱"
                  onBlur={(e) => {
                    const val = e.target.value.trim();
                    if (val && val !== p.name) upProd(p.id, "name", val);
                  }}
                  style={{
                    fontWeight: 600,
                    fontSize: 13,
                    color: "#333",
                    border: "1px dashed #dfd6c7",
                    borderRadius: 4,
                    padding: "3px 6px",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
                <span>$</span>
                <input
                  type="number"
                  defaultValue={p.price}
                  onBlur={(e) => upProd(p.id, "price", +e.target.value)}
                  style={{ width: 60, padding: 5, border: "1px solid #dfd6c7", borderRadius: 4 }}
                />
                <span>庫存</span>
                <input
                  type="number"
                  defaultValue={p.stock}
                  onBlur={(e) => upProd(p.id, "stock", +e.target.value)}
                  style={{ width: 50, padding: 5, border: "1px solid #dfd6c7", borderRadius: 4 }}
                />
                <label style={btn}>
                  圖
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => upImg(p.id, e.target.files?.[0])}
                    style={{ display: "none" }}
                  />
                </label>
                {p.image && (
                  <button onClick={() => upProd(p.id, "image", null)} style={delBtn}>
                    刪圖
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "members" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button
            onClick={exportCSV}
            style={{ background: "#5c4e41", color: "#fff", border: 0, borderRadius: 6, padding: 10, fontSize: 13 }}
          >
            匯出 CSV
          </button>
          {members.map((m) => (
            <div
              key={m.id}
              style={{
                ...box,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div>
                <b>{m.full_name}</b>（{m.phone}）
                <div style={{ fontSize: 12, color: "#8c7864" }}>
                  {m.email} ｜ {new Date(m.created_at).toLocaleDateString("zh-TW")}
                </div>
                <div style={{ fontSize: 12, color: "#5c4e41" }}>
                  訂單：{m.order_count} 筆 ｜ 消費：NT$ {fmt(m.total_spent)}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => editMem(m)} style={btn}>
                  編輯
                </button>
                {m.email !== ADMIN && (
                  <button
                    onClick={async () => {
                      if (confirm("確定刪除？")) {
                        await supabase.rpc("delete_admin_member", { target_id: m.id });
                        load();
                      }
                    }}
                    style={delBtn}
                  >
                    刪除
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

