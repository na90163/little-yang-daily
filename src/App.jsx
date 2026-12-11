import React, { useMemo, useState } from 'react';

const products = [
  // 葡眾：依目前對話提供的商品資料建檔
  {id:'p1',brand:'葡眾',category:'保健品',name:'康爾喜',price:1890},
  {id:'p2',brand:'葡眾',category:'保健品',name:'康爾喜(N)',price:1950},
  {id:'p3',brand:'葡眾',category:'保健品',name:'康爾暢',price:2050},
  {id:'p4',brand:'葡眾',category:'保健品',name:'紓衛菓軟糖',price:700},
  {id:'p5',brand:'葡眾',category:'日常用品',name:'貝益潔牙膏',price:700},
  {id:'p6',brand:'葡眾',category:'日常用品',name:'Hi Kiss+洗面乳',price:700},
  {id:'p7',brand:'葡眾',category:'保養品',name:'蘆露50g',price:280},
  {id:'p8',brand:'葡眾',category:'保養品',name:'蘆露180g',price:840},
  {id:'p9',brand:'葡眾',category:'保養品',name:'YaYa Mini*1',price:234},
  // 安麗：目前已提供的商品
  {id:'a1',brand:'安麗',category:'保健品',name:'三倍強效魚油膠囊',price:1590},
  {id:'a2',brand:'安麗',category:'保健品',name:'晶明+金盞花葉黃素膠囊',price:2900},
  {id:'a3',brand:'安麗',category:'保健品',name:'優質蛋白素-關鍵行動力配方',price:1800},
  {id:'a4',brand:'安麗',category:'保健品',name:'蜂蜜卵磷酯粉',price:2150},
  {id:'a5',brand:'安麗',category:'保健品',name:'蜂蜜卵磷脂嚼片',price:760},
  {id:'a6',brand:'安麗',category:'保健品',name:'雙效Ｂ群能量錠',price:990},
  {id:'a7',brand:'安麗',category:'保健品',name:'加美D鈣片',price:660},
  {id:'a8',brand:'安麗',category:'保健品',name:'強效C營養片',price:925},
  {id:'a9',brand:'安麗',category:'日常用品',name:'紐崔萊便利錠片盒',price:80},
  {id:'a10',brand:'安麗',category:'日常用品',name:'Bodykey營養超纖飲-香蕉口味',price:1600},
  ...['纖穀蔬菜','纖穀玉米','咖啡拿鐵','巧克力','莓果'].map((v,i)=>({id:`a${11+i}`,brand:'安麗',category:'日常用品',name:`BodyKey營養超纖飲-${v}口味`,price:1600})),
  {id:'a16',brand:'安麗',category:'日常用品',name:'口氣清新劑（薄荷口味）',price:140},
  {id:'a17',brand:'安麗',category:'日常用品',name:'多效氟潔牙膏200克',price:140},
  {id:'a18',brand:'安麗',category:'日常用品',name:'多效氟潔牙膏50克',price:50},
  {id:'a19',brand:'安麗',category:'日常用品',name:'多效氟潔白茶牙膏200克',price:170},
  {id:'a20',brand:'安麗',category:'日常用品',name:'多效氟潔白茶牙膏50克',price:65},
  {id:'a21',brand:'安麗',category:'保養品',name:'水潤潔顏慕斯',price:860},
  {id:'a22',brand:'安麗',category:'保養品',name:'ARTISTRY 雅芝完美持妝蜜粉',price:980},
  {id:'a23',brand:'安麗',category:'保養品',name:'植萃清新去角質沐浴露',price:720},
  {id:'a24',brand:'安麗',category:'保養品',name:'植萃潤澤沐浴乳',price:590},
  {id:'a25',brand:'安麗',category:'保養品',name:'植萃潤澤身體乳',price:340},
  // 艾多美
  {id:'t1',brand:'艾多美',category:'保健品',name:'苦瓜萃取複方膠囊',price:2000},
  {id:'t2',brand:'艾多美',category:'日常用品',name:'艾多美環保衛生紙(24包)',price:300},
  {id:'t3',brand:'艾多美',category:'日常用品',name:'艾多美 蜂膠牙膏200g',price:97},
  {id:'t4',brand:'艾多美',category:'日常用品',name:'蜂膠牙膏50g',price:38},
  {id:'t5',brand:'艾多美',category:'日常用品',name:'牙刷(小型刷頭)',price:33},
  {id:'t6',brand:'艾多美',category:'日常用品',name:'牙刷(大型刷頭)',price:33},
  // 愛康：三系列合併計算數量折扣
  ...['15.5公分','19公分','24公分','28公分','33公分','41公分'].map((n,i)=>({id:`k${i+1}`,brand:'愛康',category:'沁涼系列',name:n,price:55,unitCount:1})),
  ...['M','L','XL'].map((n,i)=>({id:`k${i+7}`,brand:'愛康',category:'沁涼系列',name:`褲型棉(${n})`,price:65,unitCount:1})),
  ...['15公分隨身包','24公分隨身包','28公分隨身包','33公分隨身包'].map((n,i)=>({id:`k${i+10}`,brand:'愛康',category:'沁涼系列',name:n,price:215,unitCount:1})),
  ...['15.5公分','24公分','28公分','33公分','褲型棉(L)'].map((n,i)=>({id:`k${i+14}`,brand:'愛康',category:'抑菌系列',name:n,price:45,unitCount:1})),
  ...['24公分','28公分','33公分','41公分'].map((n,i)=>({id:`k${i+19}`,brand:'愛康',category:'超引力涼感系列',name:n,price:65,unitCount:1})),
];

const brands = ['全部','愛康','葡眾','安麗','艾多美'];
const money = n => '$' + Math.round(n).toLocaleString('zh-TW');

function aikangRate(qty) {
  if (qty <= 12) return 1;
  if (qty <= 15) return .9;
  if (qty <= 24) return .85;
  if (qty <= 35) return .8;
  if (qty <= 112) return .75;
  if (qty <= 300) return .7; // 300包仍為7折
  return .65;
}
function App() {
  const [brand,setBrand] = useState('全部');
  const [cart,setCart] = useState({});
  const [page,setPage] = useState('shop');
  const [customer,setCustomer] = useState({name:'',phone:'',email:'',delivery:'宅配到府',address:'',store:'',storeCode:'',last5:''});
  const [orders,setOrders] = useState([]);
  const [notice,setNotice] = useState('');
  const quantities = Object.entries(cart).filter(([,q])=>q>0);
  const cartItems = quantities.map(([id,q])=>({...products.find(p=>p.id===id),qty:q})).filter(x=>x.id);
  const byBrand = useMemo(()=>Object.fromEntries(['愛康','葡眾','安麗','艾多美'].map(b=>[b,cartItems.filter(x=>x.brand===b)])),[cartItems]);
  const summary = useMemo(()=>{
    const rows = {};
    for (const b of ['愛康','葡眾','安麗','艾多美']) {
      const items=byBrand[b]||[];
      const raw=items.reduce((s,p)=>s+p.price*p.qty,0);
      const qty=items.reduce((s,p)=>s+p.qty,0);
      let rate=1, gift='無';
      if(b==='愛康') rate=aikangRate(qty);
      if(b==='葡眾' && raw>=6000) gift='贈品2瓶（滿額贈不累加）';
      if(b==='安麗') gift=`愛康護墊 ${Math.floor(raw/1000)} 包（每滿$1,000贈1包）`;
      if(b==='艾多美' && raw>=2000) gift='蜂膠牙膏200g 1條';
      else if(b==='艾多美' && raw>=1000) gift='牙刷1支（小型或大型刷頭擇一）';
      rows[b]={raw,rate,discounted:Math.round(raw*rate),qty,gift};
    }
    const subtotal=Object.values(rows).reduce((s,r)=>s+r.discounted,0);
    const shipping=subtotal>=1000||subtotal===0?0:60;
    return {rows,subtotal,shipping,total:subtotal+shipping};
  },[byBrand]);
  const add = id => setCart(c=>({...c,[id]:(c[id]||0)+1}));
  const change = (id,v) => setCart(c=>({...c,[id]:Math.max(0,Math.min(999,Number(v)||0))}));
  const visible=products.filter(p=>brand==='全部'||p.brand===brand);
  const submit = e => {
    e.preventDefault();
    if(!cartItems.length) return setNotice('購物車尚無商品。');
    if(!customer.name.trim()||!customer.phone.trim()) return setNotice('請填寫姓名及手機。');
    if(customer.delivery==='宅配到府'&&!customer.address.trim()) return setNotice('請填寫宅配地址。');
    if(customer.delivery==='7-ELEVEN超商取貨'&&(!customer.store.trim()||!customer.storeCode.trim())) return setNotice('請填寫7-ELEVEN門市名稱及代號。');
    const order={id:'LYD-'+Date.now().toString().slice(-8),date:new Date().toLocaleString('zh-TW'),customer:{...customer},items:cartItems,summary};
    setOrders(o=>[order,...o]); setCart({}); setPage('success'); setNotice('');
  };
  return <div className="app">
    <header><div className="brandmark">羊</div><div><h1>小羊日常</h1><p>Little Yang Daily · 把日常過得更美好</p></div><button className="cartButton" onClick={()=>setPage('checkout')}>購物車 ({cartItems.reduce((s,p)=>s+p.qty,0)})</button></header>
    <nav>{['shop','checkout','orders'].map((p,i)=><button className={page===p?'active':''} onClick={()=>setPage(p)}>{['商品商城','購物車／結帳','訂單紀錄'][i]}</button>)}</nav>
    {page==='shop'&&<main><section className="hero"><span>GOOD THINGS, EVERY DAY</span><h2>讓喜歡的日常，<br/>從這裡開始。</h2><p>四大品牌，一次選購；優惠依品牌分開計算。</p></section>
      <div className="filters">{brands.map(b=><button className={brand===b?'selected':''} onClick={()=>setBrand(b)}>{b}</button>)}</div>
      <div className="productGrid">{visible.map(p=><article className="product"><div className="photo">{p.brand==='愛康'?'✿':'❀'}</div><small>{p.brand} · {p.category}</small><h3>{p.name}</h3><strong>{money(p.price)}</strong><button onClick={()=>add(p.id)}>加入購物車</button></article>)}</div>
    </main>}
    {page==='checkout'&&<main><h2>購物車與結帳</h2>{!cartItems.length?<p className="empty">購物車目前是空的，先去商城挑選商品吧。</p>:<>
      {cartItems.map(p=><div className="cartLine"><div><b>{p.name}</b><small>{p.brand} · {money(p.price)}</small></div><input aria-label="數量" type="number" min="0" value={p.qty} onChange={e=>change(p.id,e.target.value)}/><b>{money(p.price*p.qty)}</b></div>)}
      <section className="summary"><h3>品牌優惠明細</h3>{Object.entries(summary.rows).map(([b,r])=><div className="sumLine"><span>{b}（{r.qty}件）</span><span>{money(r.discounted)} {r.rate<1&&<small>／原價{money(r.raw)}</small>}</span><small className="gift">{r.gift}</small></div>)}<hr/><div className="sumLine"><span>折扣後商品小計</span><b>{money(summary.subtotal)}</b></div><div className="sumLine"><span>全館運費</span><b>{summary.shipping===0?'免運':money(summary.shipping)}</b></div><div className="total">應付總額　{money(summary.total)}</div></section>
      <form onSubmit={submit} className="form"><h3>收件及付款資料</h3><label>收件人姓名<input value={customer.name} onChange={e=>setCustomer({...customer,name:e.target.value})}/></label><label>手機號碼<input value={customer.phone} onChange={e=>setCustomer({...customer,phone:e.target.value})}/></label><label>Email（選填）<input value={customer.email} onChange={e=>setCustomer({...customer,email:e.target.value})}/></label><label>配送方式<select value={customer.delivery} onChange={e=>setCustomer({...customer,delivery:e.target.value})}><option>宅配到府</option><option>7-ELEVEN超商取貨</option></select></label>{customer.delivery==='宅配到府'?<label>宅配地址<input value={customer.address} onChange={e=>setCustomer({...customer,address:e.target.value})}/></label>:<><label>7-ELEVEN門市名稱<input value={customer.store} onChange={e=>setCustomer({...customer,store:e.target.value})}/></label><label>門市代號<input value={customer.storeCode} onChange={e=>setCustomer({...customer,storeCode:e.target.value})}/></label></>}<p className="hint">送出訂單後顯示匯款資訊：中華郵政／戶名楊芷琪。正式環境請由安全的後端設定完整帳號，不要將銀行帳號寫死在前端程式。</p><button className="primary">送出訂單</button>{notice&&<p className="error">{notice}</p>}</form>
    </>}</main>}
    {page==='success'&&<main className="success"><div className="successIcon">✓</div><h2>訂單已建立</h2><p>感謝訂購！請依訂單金額完成匯款，待小羊日常人工核對入帳。</p><section className="summary"><h3>匯款資訊</h3><p>銀行：中華郵政</p><p>戶名：楊芷琪</p><p>帳號：請於正式環境由安全設定載入</p><p>提醒：目前此原型不會將訂單或付款資料傳送到伺服器。</p></section><button onClick={()=>setPage('orders')}>查看訂單紀錄</button><button className="secondary" onClick={()=>setPage('shop')}>返回商城</button></main>}
    {page==='orders'&&<main><h2>本機訂單紀錄（展示用）</h2>{orders.length===0?<p className="empty">目前沒有訂單。</p>:orders.map(o=><article className="order"><b>{o.id}</b><small>{o.date} · {o.customer.name} · {o.customer.phone}</small><p>應付總額：{money(o.summary.total)}　／　待人工核帳</p><small>{o.items.map(i=>`${i.name} x${i.qty}`).join('、')}</small></article>)}</main>}
    <footer>© 小羊日常 Little Yang Daily · 網站原型</footer>
  </div>;
}
export default App;
