"use client";

import { useMemo, useState } from "react";
import { products, Product } from "@/lib/products";

const LINE_CHAT_URL = "https://lin.ee/Uw8wsxO";
const LOGO_SRC = "/logo.png.png";

const brands = ["全部", "愛康", "葡眾", "安麗", "艾多美"];
const money = (n: number) => new Intl.NumberFormat("zh-TW").format(Math.round(n));

export default function HomePage() {
  const [brand, setBrand] = useState("全部");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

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

    const gifts: string[] = [];

    if (puzhongTotal >= 6000) {
      gifts.push("【葡眾滿額贈】YaYa 舒緩膏 2 瓶");
    } else if (puzhongTotal >= 3500) {
      gifts.push("【葡眾滿額贈】YaYa 舒緩膏 1 瓶");
    }

    if (atomyTotal >= 1000) {
      gifts.push(`【艾多美滿額贈】牙刷（${atomBrushType}）1 支`);
    }
    if (atomyTotal >= 2000) {
      gifts.push("【艾多美滿額贈】大條蜂膠牙膏（200g）1 條");
    }

    const amwayGiftPacks = Math.floor(amwayTotal / 1000);
    if (amwayGiftPacks > 0) {
      gifts.push(`【安麗滿額贈】愛康護墊 ${amwayGiftPacks} 包（共 ${amwayGiftPacks * 20} 片）`);
    }

    const finalGoodsTotal = puzhongTotal + amwayTotal + atomyTotal + ikangFinalTotal;
    const shippingFee = finalGoodsTotal === 0 || finalGoodsTotal >= 1000 ? 0 : 60;
    const freeShippingGap = finalGoodsTotal > 0 && finalGoodsTotal < 1000 ? 1000 - finalGoodsTotal : 0;
    const grandTotal = finalGoodsTotal + shippingFee;

    return {
      items,
      totalCount,
      atomyTotal,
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
            src={LOGO_SRC}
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
            src={LOGO_SRC}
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
            <p style={{ fontSize: "13px", color: "#5c4e41", lineHeight: 1.7, margin: "10px 0 0" }}>
              • 滿 $1,000 送 牙刷 1 支（可選大小頭）
              <br />• 滿 $2,000 加送 蜂膠牙膏 200g 1 條（兩者皆送）
            </p>
          </div>

          <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: "18px", borderRadius: "8px" }}>
            <b style={{ color: "#8c7864", fontSize: "15px" }}>🎁 安麗獨家累贈
              • 每滿 $1,000 送 愛康護墊 1 包（20片）
              • 滿 $2,000 送 2 包，買越多送越多！
              <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: "18px", borderRadius: "8px" }}>
                <b style={{ color: "#8c7864", fontSize: "15px" }}>🌸 愛康多件折扣
                  13～15包 9折 ｜ 16～24包 85折
                  25～35包 8折 ｜ 36～112包 75折
                  113～299包 7折 ｜ 300包以上 65折
                  SHOP BY BRAND
                  探索品牌商城
                  
                  共 {visible.length} 項商品
                  {brands.map((b) => (
          <button key={b} className={brand === b ? "selected" : ""} onClick={() => setBrand(b)}>
            {b}

            ))}
            ⌕
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋商品名稱…"
              aria-label="搜尋商品名稱"
              />
            {visible.map((p) => {
            const inCartQty = cart[p.id] || 0;
            return (
              <article className="product-card" key={p.id} style={{ display: "flex", flexDirection: "column" }}>
                
                {p.brand}
                小羊日常
                
                <div className="product-info" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                  {p.category}
                  {p.name}
                  <div
                    style={{
                      marginTop: "auto",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                    }}
                    >
                    NT$ {money(p.price)}
                    {inCartQty === 0 ? (
                      <button
                        onClick={() => updateQty(p.id, 1)}
                        style={{
                          background: "#8c7864",
                          color: "#fff",
                          border: "none",
                          borderRadius: "4px",
                          padding: "6px 12px",
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                        >
                        + 加入
                        
                        ) : (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            background: "#ebe3d5",
                            borderRadius: "4px",
                            padding: "3px 8px",
                          }}
                          >
                          <button
                            onClick={() => updateQty(p.id, -1)}
                            style={{ border: "none", background: "none", cursor: "pointer", fontWeight: "bold", color: "#5c4e41" }}
                            >
                            -
                            
                            <span style={{ fontSize: "13px", fontWeight: 600 }}>{inCartQty}
                              <button
                                onClick={() => updateQty(p.id, 1)}
                                style={{ border: "none", background: "none", cursor: "pointer", fontWeight: "bold", color: "#5c4e41" }}
                                >
                                +


                                )}



                                );
                                })}

                                {vi
                                ible.length === 0 && 找不到符合的商品，請試試其他關鍵字。}
                                {summary.totalCount > 0 && !cartOpen && (
                                  <div
                                    onClick={() => setCartOpen(true)}
                                    style={{
                                      position: "fixed",
                                      bottom: "20px",
                                      left: "50%",
                                      transform: "translateX(-50%)",
                                      background: "#5c4e41",
                                      color: "#fff",
                                      padding: "12px 24px",
                                      borderRadius: "30px",
                                      boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "16px",
                                      cursor: "pointer",
                                      zIndex: 45,
                                      fontSize: "13px",
                                      width: "max-content",
                                      maxWidth: "92vw",
                                    }}
                                    >

                                    🛒 已選 {summary.totalCount} 件商品

                                    ｜

                                    折後合計 NT$ {money(summary.finalGoodsTotal)}

                                    <span style={{ background: "#ebe3d5", color: "#5c4e41", padding: "4px 10px", borderRadius: "14px", fontWeight: 600 }}>
                                      查看明細與結帳 →


                                      )}
                                      {cartOpen && (
                                      <div
                                        style={{
                                          position: "fixed",
                                          inset: 0,
                                          background: "rgba(0,0,0,0.45)",
                                          zIndex: 60,
                                          display: "flex",
                                          justifyContent: "flex-end",
                                        }}
                                        onClick={() => setCartOpen(false)}
                                        >
                                        <div
                                          onClick={(e) => e.stopPropagation()}
                                          style={{
                                            width: "100%",
                                            maxWidth: "460px",
                                            background: "#fcfaf6",
                                            height: "100%",
                                            overflowY: "auto",
                                            padding: "24px",
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "18px",
                                          }}
                                          >
                                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #dfd6c7", paddingBottom: "14px" }}>
                                            <h3 style={{ margin: 0, fontSize: "18px" }}>🛒 購物車與優惠試算
                                              <button
                                                onClick={() => setCartOpen(false)}
                                                style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#5c4e41" }}
                                                >
                                                ✕
                                                
                                                {summary.items.length === 0 ? (
                                                  購物車目前是空的，快去挑選喜歡的商品吧！
                                                ) : (
                                                  <>
                                                    {(summary.nextIkangHint || summary.freeShippingGap > 0) && (
                                                    <div style={{ background: "#ebe3d5", padding: "12px 14px", borderRadius: "8px", fontSize: "12px", color: "#5c4e41", lineHeight: 1.6 }}>
                                                      {summary.nextIkangHint && 💡 {summary.nextIkangHint}}
                                                      {summary.freeShippingGap > 0 && (

                                                      🚚 再買 NT$ {money(summary.freeShippingGap)} 即可享全館免運！

                                                      )}

                                                      )}
                                                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                                        {summary.items.map(({ product, qty }) => (
                                                      <div
                                                        key={product.id}
                                                        style={{
                                                          display: "flex",
                                                          justifyContent: "space-between",
                                                          alignItems: "center",
                                                          background: "#fff",
                                                          padding: "10px 12px",
                                                          borderRadius: "6px",
                                                          border: "1px solid #dfd6c7",
                                                          gap: "10px",
                                                        }}
                                                        >
                                                        <div style={{ flex: 1 }}>
                                                          <span style={{ fontSize: "11px", color: "#8c7864" }}>{product.brand}
                                                            <div style={{ fontSize: "13px", fontWeight: 500 }}>{product.name}
                                                              <div style={{ fontSize: "12px", color: "#968778" }}>NT$ {money(product.price)} / 件

                                                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                                                  <button
                                                                    onClick={() => updateQty(product.id, -1)}
                                                                    style={{ width: "26px", height: "26px", border: "1px solid #dfd6c7", background: "#f8f5ef", borderRadius: "4px", cursor: "pointer" }}
                                                                    >
                                                                    -

                                                                    <span style={{ fontSize: "13px", minWidth: "18px", textAlign: "center" }}>{qty}
                                                                      <button
                                                                        onClick={() => updateQty(product.id, 1)}
                                                                        style={{ width: "26px", height: "26px", border: "1px solid #dfd6c7", background: "#f8f5ef", borderRadius: "4px", cursor: "pointer" }}
                                                                        >
                                                                        +



                                                                        ))}
                                                                        {summary.gifts.length > 0 && (
                                                                          <div style={{ background: "#fff5f2", border: "1px solid #edd6cb", padding: "14px", borderRadius: "8px" }}>
                                                                            <b style={{ fontSize: "13px", color: "#8c584c" }}>🎁 恭喜獲得以下滿額贈品：
                                                                              {summary.gifts.map((g, i) => (• {g}
                                                                              ))}
                                                                              {summary.atomyTotal >= 1000 && (
                                                                            <div style={{ marginTop: "10px", fontSize: "12px" }}>
                                                                              請選擇艾多美贈品牙刷刷頭：
                                                                              <select
                                                                                value={atomBrushType}
                                                                                onChange={(e) => setAtomBrushType(e.target.value)}
                                                                                style={{ padding: "6px", borderRadius: "4px", border: "1px solid #dfd6c7", width: "100%", fontSize: "12px" }}
                                                                                >
                                                                                小型刷頭
                                                                                大型刷頭


                                                                                )}

                                                                                )}
                                                                                <div style={{ background: "#fff", border: "1px solid #dfd6c7", padding: "14px", borderRadius: "8px", fontSize: "13px", display: "flex", flexDirection: "column", gap: "8px" }}>
                                                                                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                                                                                    商品原價小計
                                                                                    NT$ {money(summary.finalGoodsTotal + summary.ikangSaved)}

                                                                                    {summary.ikangQty > 0 && (
                                                                                  <div style={{ display: "flex", justifyContent: "space-between", color: "#8c7864" }}>
                                                                                    愛康折扣（共 {summary.ikangQty} 包 / {summary.ikangDiscountLabel}）
                                                                                    - NT$ {money(summary.ikangSaved)}

                                                                                    )}
                                                                                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                                                                                      運費（滿 $1,000 免運）
                                                                                      {summary.shippingFee === 0 ? "免運費" : NT$ ${summary.shippingFee}}

                                                                                      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #dfd6c7", paddingTop: "8px", fontSize: "16px", fontWeight: "bold", color: "#5c4e41" }}>
                                                                                        應付總金額
                                                                                        NT$ {money(summary.grandTotal)}

                                                                                        <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderTop: "1px solid #dfd6c7", paddingTop: "14px" }}>
                                                                                          <b style={{ fontSize: "14px" }}>📦 填寫收件資訊
                                                                                            <input
                                                                                              placeholder="收件人姓名（必填）"
                                                                                              value={customerName}
                                                                                              onChange={(e) => setCustomerName(e.target.value)}
                                                                                              style={{ padding: "10px", border: "1px solid #dfd6c7", borderRadius: "6px", fontSize: "13px" }}
                                                                                              />
                                                                                            <input
                                                                                              placeholder="聯絡電話（必填）"
                                                                                              value={customerPhone}
                                                                                              onChange={(e) => setCustomerPhone(e.target.value)}
                                                                                              style={{ padding: "10px", border: "1px solid #dfd6c7", borderRadius: "6px", fontSize: "13px" }}
                                                                                              />
                                                                                            <select
                                                                                              value={deliveryMethod}
                                                                                              onChange={(e) => setDeliveryMethod(e.target.value)}
                                                                                              style={{ padding: "10px", border: "1px solid #dfd6c7", borderRadius: "6px", fontSize: "13px", background: "#fff" }}
                                                                                              >
                                                                                              7-11 店到店
                                                                                              全家 店到店
                                                                                              宅配到府
                                                                                              面交自取

                                                                                              <input
                                                                                                placeholder="取貨門市名稱 / 宅配地址（必填）"
                                                                                                value={deliveryDetail}
                                                                                                onChange={(e) => setDeliveryDetail(e.target.value)}
                                                                                                style={{ padding: "10px", border: "1px solid #dfd6c7", borderRadius: "6px", fontSize: "13px" }}
                                                                                                />
                                                                                              <input
                                                                                                placeholder="訂單備註（選填）"
                                                                                                value={note}
                                                                                                onChange={(e) => setNote(e.target.value)}
                                                                                                style={{ padding: "10px", border: "1px solid #dfd6c7", borderRadius: "6px", fontSize: "13px" }}
                                                                                                />
                                                                                              <button
                                                                                                onClick={handleCopyOrder}
                                                                                                style={{
                                                                                                  marginTop: "6px",
                                                                                                  background: "#8c7864",
                                                                                                  color: "#fff",
                                                                                                  border: "none",
                                                                                                  borderRadius: "6px",
                                                                                                  padding: "14px",
                                                                                                  fontSize: "14px",
                                                                                                  fontWeight: 600,
                                                                                                  cursor: "pointer",
                                                                                                }}
                                                                                                >
                                                                                                📋 一鍵複製完整訂單明細
                                                                                                {copiedSuccess && (
                                                                                                  <div style={{ background: "#e6f4ea", color: "#1e7e34", padding: "14px", borderRadius: "6px", fontSize: "13px", textAlign: "center", lineHeight: 1.6, display: "flex", flexDirection: "column", gap: "10px" }}>
                                                                                                    
                                                                                                    ✅ 訂單明細已成功複製！


                                                                                                    請點擊下方綠色按鈕打開小羊日常 LINE 官方帳號，在聊天室長按「貼上」傳送即可完成訂購。

                                                                                                    <a
                                                                                                      href={LINE_CHAT_URL}
                                                                                                      target="_blank"
                                                                                                      rel="noopener noreferrer"
                                                                                                      style={{
                                                                                                        background: "#06C755",
                                                                                                        color: "#fff",
                                                                                                        padding: "12px",
                                                                                                        borderRadius: "6px",
                                                                                                        fontWeight: 600,
                                                                                                        textDecoration: "none",
                                                                                                        display: "block",
                                                                                                      }}
                                                                                                      >
                                                                                                      💬 前往小羊日常 LINE 貼上訂單 →


                                                                                                      )}

                                                                                                    </>
                                                                                                    )}


                                                                                                    )}
                                                                                                    小羊日常 Little Yang Daily
                                                                                                    追求生活中的美好能量
                                                                                                    © 2026 Little Yang Daily.


                                                                                                    );
                                                                                                    }
