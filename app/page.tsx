"use client";

import { useMemo, useState } from "react";
import { products } from "@/lib/products";

const brands = ["全部", "愛康", "葡眾", "安麗", "艾多美"];
const money = (n: number) => new Intl.NumberFormat("zh-TW").format(n);

export default function HomePage() {
  const [brand, setBrand] = useState("全部");
  const [query, setQuery] = useState("");
  const visible = useMemo(() => products.filter((p) =>
    p.active && (brand === "全部" || p.brand === brand) &&
    p.name.toLowerCase().includes(query.trim().toLowerCase())
  ), [brand, query]);

  return (
    <main>
      <header className="topbar">
        <a className="brandmark" href="#">
          <img src="/logo.png.png" alt="小羊日常" style={{ height: "54px", width: "54px", objectFit: "cover", borderRadius: "50%" }} />
          <span><b>小羊日常</b><small>Little Yang Daily</small></span>
        </a>
        <nav><a href="#mall">商城</a><a href="#about">品牌故事</a><a href="#member">會員中心</a></nav>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">LITTLE YANG DAILY</span>
          <h1>把日常過成<br/><em>喜歡的模樣。</em></h1>
          <p>追求生活中的美好能量</p>
          <a className="primary" href="#mall">開始逛逛 <span>→</span></a>
        </div>
        <div className="hero-art" aria-label="小羊日常品牌主視覺" style={{ display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", boxShadow: "none", height: "auto", minHeight: "340px" }}>
          <img src="/logo.png.png" alt="小羊日常 Little Yang Daily" style={{ width: "360px", height: "360px", maxWidth: "100%", objectFit: "contain", borderRadius: "24px" }} />
        </div>
      </section>
      <section className="intro" id="about">
        <span className="eyebrow">A GENTLE DAILY LIFE</span>
        <h2>日常選物，<em>剛剛好。</em></h2>
        <p>從照顧自己到生活所需，慢慢挑選每一份喜歡。</p>
      </section>
      <section className="mall" id="mall">
        <div className="section-head"><div><span className="eyebrow">SHOP BY BRAND</span><h2>探索品牌商城</h2></div><span className="count">共 {products.length} 項商品</span></div>
        <div className="brand-tabs">{brands.map((b) => <button key={b} className={brand===b?"selected":""} onClick={()=>setBrand(b)}>{b}</button>)}</div>
        <div className="search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜尋商品名稱…" aria-label="搜尋商品名稱"/></div>
        <div className="product-grid">
          {visible.map((p) => <article className="product-card" key={p.id}>
            <div className="product-image"><span>{p.brand}</span><div>小羊日常</div></div>
            <div className="product-info"><small>{p.category}</small><h3>{p.name}</h3><b>NT$ {money(p.price)}</b></div>
          </article>)}
        </div>
        {visible.length===0 && <p className="empty">找不到符合的商品，請試試其他關鍵字。</p>}
      </section>
      <section className="member" id="member"><span className="eyebrow">LITTLE YANG MEMBER</span><h2>讓每一次日常選擇，<em>都有溫度。</em></h2><p>會員註冊、訂單查詢及專屬優惠，將於後續版本逐步開放。</p></section>
      <footer><b>小羊日常 Little Yang Daily</b><span>追求生活中的美好能量</span><small>© 2026 Little Yang Daily. Preview version.</small></footer>
    </main>
  );
}
