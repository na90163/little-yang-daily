"use client";

import { useMemo, useState } from "react";
import { products, Product } from "@/lib/products";

// 👇 未來只要把引號內的網址換成你的 LINE 官方帳號或加好友連結即可（例如：https://line.me）
const LINE_CHAT_URL = "https://line.me";

const brands = ["全部", "愛康", "葡眾", "安麗", "艾多美"];
const money = (n: number) => new Intl.NumberFormat("zh-TW").format(Math.round(n));

export default function HomePage() {
  const [brand, setBrand] = useState("全部");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  // 結帳表單狀態
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState("7-11 店到店");
  const [deliveryDetail, setDeliveryDetail] = useState("");
  const [note, setNote] = useState("");
  const [atomBrushType, setAtomBrushType] = useState("小型刷頭");
  const [copiedSuccess, setCopiedSuccess] = useState(false);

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

  // 購物車數量增減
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

  // 四大品牌優惠與運費核心計算
  const summary = useMemo(() => {
    const items: { product: Product; qty: number }[] = [];
    let totalCount = 0;

    let puzhongTotal = 0;
    let amwayTotal = 0;
    let atomyTotal = 0;
    let ikangOriginalTotal = 0;
    let ikangQty = 0;

    Object.entries(cart).forEach(([id, qty]) => {
      const product = products.find((p) => p.id === id);
      if (!product || qty <= 0) return;
      items.push({ product, qty });
      totalCount += qty;

      const sub = product.price * qty;
      if (product.brand === "葡眾") puzhongTotal += sub;
      else if (product.brand === "安麗") amwayTotal += sub;
      else if (product.brand === "艾多美") atomyTotal += sub;
      else if (product.brand === "愛康") {
        ikangOriginalTotal += sub;
        ikangQty += qty;
      }
    });

    // 1. 愛康包數階梯折扣（只針對愛康商品）
    let ikangRate = 1;
    let ikangDiscountLabel = "原價（未滿 13 包）";
    let nextIkangHint = "";

    if (ikangQty >= 300) {
      ikangRate = 0.65;
      ikangDiscountLabel = "65 折（滿 300 包）";
    } else if (ikangQty >= 113) {
      ikangRate = 0.7;
      ikangDiscountLabel = "7 折（113～299 包）";
      nextIkangHint = `愛康再買 ${300 - ikangQty} 包可享 65 折！`;
    } else if (ikangQty >= 36) {
      ikangRate = 0.75;
      ikangDiscountLabel = "75 折（36～112 包）";
      nextIkangHint = `愛康再買 ${113 - ikangQty} 包可享 7 折！`;
    } else if (ikangQty >= 25) {
      ikangRate = 0.8;
      ikangDiscountLabel = "8 折（25～35 包）";
      nextIkangHint = `愛康再買 ${36 - ikangQty} 包可享 75 折！`;
    } else if (ikangQty >= 16) {
      ikangRate = 0.85;
      ikangDiscountLabel = "85 折（16～24 包）";
      nextIkangHint = `愛康再買 ${25 - ikangQty} 包可享 8 折！`;
    } else if (ikangQty >= 13) {
      ikangRate = 0.9;
      ikangDiscountLabel = "9 折（13～15 包）";
      nextIkangHint = `愛康再買 ${16 - ikangQty} 包可享 85 折！`;
    } else if (ikangQty > 0) {
      nextIkangHint = `愛康再買 ${13 - ikangQty} 包可享全單 9 折！`;
    }

    const ikangFinalTotal = Math.round(ikangOriginalTotal * ikangRate);
    const ikangSaved = ikangOriginalTotal - ikangFinalTotal;

    // 2. 各品牌贈品判定
    const gifts: string[] = [];

    // 葡眾：滿 3500 送 1 瓶，滿 6000 送 2 瓶（不累加）
    if (puzhongTotal >= 6000) {
      gifts.push("【葡眾滿額贈】YaYa 舒緩膏 2 瓶");
    } else if (puzhongTotal >= 3500) {
      gifts.push("【葡眾滿額贈】YaYa 舒緩膏 1 瓶");
    }

    // 艾多美：滿 1000 送牙刷 1 支，滿 2000 兩者皆送
    if (atomyTotal >= 1000) {
      gifts.push(`【艾多美滿額贈】牙刷（${atomBrushType}）1 支`);
    }
    if (atomyTotal >= 2000) {
      gifts.push("【艾多美滿額贈】大條蜂膠牙膏（200g）1 條");
    }

    // 安麗：每滿 1000 送愛康護墊 1 包（可累贈）
    const amwayGiftPacks = Math.floor(amwayTotal / 1000);
    if (amwayGiftPacks > 0) {
      gifts.push(`【安麗滿額贈】愛康護墊 ${amwayGiftPacks} 包（共 ${amwayGiftPacks * 20} 片）`);
    }

    // 3. 四品牌商品最終總金額 & 運費計算
    const finalGoodsTotal = puzhongTotal + amwayTotal + atomyTotal + ikangFinalTotal;
    const shippingFee = finalGoodsTotal === 0 || finalGoodsTotal >= 1000 ? 0 : 60;
    const freeShippingGap = finalGoodsTotal > 0 && finalGoodsTotal < 1000 ? 1000 - finalGoodsTotal : 0;
    const grandTotal = finalGoodsTotal + shippingFee;

    return {
      items,
      totalCount,
      atomyTotal,
      ikangFinalTotal,
      ikangQty,
      ikangDiscountLabel,
      ikangSaved,
      nextIkangHint,
      gifts,
      finalGoodsTotal,
      shippingFee,
      freeShippingGap,
      grandTotal,
    };
  }, [cart, atomBrushType]);

  // 產生並複製訂單明細
  const handleCopyOrder = async () => {
    if (!customerName.trim() || !customerPhone.trim() || !deliveryDetail.trim()) {
      alert("請先填寫「收件人姓名、聯絡電話、門市/收件地址」喔！");
      return;
    }

    const itemLines = summary.items
      .map(
        ({ product, qty }) =>
          `• [${product.brand}] ${product.name} x ${qty} = NT$ ${money(product.price * qty)}`
      )
      .join("\n");

    const giftLines =
      summary.gifts.length > 0
        ? `\n🎁 符合贈品：\n${summary.gifts.map((g) => `• ${g}`).join("\n")}`
        : "";

    const ikangDiscountLine =
      summary.ikangSaved > 0
        ? `\n✨ 愛康優惠（${summary.ikangQty}包 ${summary.ikangDiscountLabel}）：-NT$ ${money(summary.ikangSaved)}`
        : "";

    const orderText = `🐑【小羊日常 Little Yang Daily 訂單明細】
------------------------
🛒 訂購商品：
${itemLines}
------------------------
商品原價小計：NT$ ${money(summary.finalGoodsTotal + summary.ikangSaved)}${ikangDiscountLine}
商品折後金額：NT$ ${money(summary.finalGoodsTotal)}
運費（滿千免運）：${summary.shippingFee === 0 ? "免運費 (NT$ 0)" : `NT$ ${summary.shippingFee}`}
💰 應付總金額：NT$ ${money(summary.grandTotal)}${giftLines}
------------------------
📦 收件資訊：
姓名：${customerName}
電話：${customerPhone}
方式：${deliveryMethod}
門市/地址：${deliveryDetail}${note.trim() ? `\n備註：${note}` : ""}`;

    try {
      await navigator.clipboard.writeText(orderText);
      setCopiedSuccess(true);
    } catch {
      alert("請全選複製以下訂單明細傳送至 LINE：\n\n" + orderText);
    }
  };

  return (
    <main>
      <header className="topbar" style={{ position: "sticky", top: 0, zIndex: 40 }}>
        <a className="brandmark" href="#">
          <img
            src="/logo.png"
            alt="小羊日常"
            style={{ height: "54px", width: "54px", objectFit: "cover", borderRadius: "50%" }}
          />
          <span>
            <b>小羊日常</b>
            <small>Little Yang Daily</small>
          </span>
        </a>
        <nav style={{ alignItems: "center" }}>
          <a href="#mall">商城</a>
          <a href="#promo">優惠說明</a>
          <button
            onClick={() => setCartOpen(true)}
            style={{
              background: "#8c7864",
              color: "#fff",
              border: "none",
              borderRadius: "20px",
              padding: "8px 16px",
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontWeight: 500,
            }}
          >
            🛒 購物車 ({summary.totalCount})
          </button>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">LITTLE YANG DAILY</span>
          <h1>
            把日常過成
            <br />
            <em>喜歡的模樣。</em>
          </h1>
          <p>追求生活中的美好能量</p>
          <a className="primary" href="#mall">
            開始逛逛 <span>→</span>
          </a>
        </div>
        <div
          className="hero-art"
          aria-label="小羊日常品牌主視覺"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            boxShadow: "none",
            height: "auto",
            minHeight: "340px",
          }}
        >
          <img
            src="/logo.png"
            alt="小羊日常 Little Yang Daily"
            style={{
              width: "360px",
              height: "360px",
              maxWidth: "100%",
              objectFit: "contain",
              borderRadius: "24px",
            }}
          />
        </div>
      </section>

      {/* 四大品牌優惠與運費說明看板 */}
      <section
        id="promo"
        style={{
          padding: "50px clamp(20px,8vw,110px)",
          background: "#f8f5ef",
          borderBottom: "1px solid #dfd6c7",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <span className="eyebrow">SPECIAL OFFERS</span>
          <h2 style={{ fontSize: "24px", letterSpacing: "2px", margin: "8px 0" }}>
            館內優惠與<em>免運指南</em>
          </h2>
          <p style={{ color: "#8c7864", fontSize: "13px", margin: 0 }}>
            📦 全館四品牌合計滿 <b>NT$ 1,000</b> 即享免運費（未滿運費 NT$ 60）
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
            gap: "16px",
          }}
        >
          <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: "18px", borderRadius: "8px" }}>
            <b style={{ color: "#8c7864", fontSize: "15px" }}>🌿 葡眾滿額贈（不累加）</b>
            <p style={{ fontSize: "13px", color: "#5c4e41", lineHeight: 1.7, margin: "10px 0 0" }}>
              • 滿 $3,500 送 YaYa 舒緩膏 1 瓶
              <br />• 滿 $6,000 送 YaYa 舒緩膏 2 瓶
            </p>
          </div>

          <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: "18px", borderRadius: "8px" }}>
            <b style={{ color: "#8c7864", fontSize: "15px" }}>🪥 艾多美滿額贈</b>
