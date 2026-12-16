/* Perfect Silhouette storefront — front-end cart & checkout.
   Backend hook: replace submitOrder() with a call to your own API when the backend is ready. */
(function(){
const P=window.PS_PRODUCTS||[];
const BY={};P.forEach(p=>BY[p.h]=p);
const money=c=>'$'+(c/100).toFixed(2);
const IMG=(u,w)=>{if(!u)return'';let s=u.startsWith('F/')?'https://cdn.shopify.com/s/files/1/0546/0964/1651/files/'+u.slice(2):'https://cdn.shopify.com/s/files/'+u;return s+(w?'?width='+w:'')};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cents=v=>Math.round(parseFloat(v||0)*100);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const getCart=()=>store.get('ps_cart',[]);
const setCart=c=>{store.set('ps_cart',c);updateCount()};
function updateCount(){const n=getCart().reduce((a,i)=>a+i.q,0);document.querySelectorAll('.ps-cart-link span').forEach(s=>s.textContent='('+n+')')}
const subtotal=c=>c.reduce((a,i)=>a+i.p*i.q,0);
const shipping=s=>s===0?0:(s>10000?0:800);
window.PS={money,IMG,getCart,setCart};

function addToCart(h,vi,q){const p=BY[h],v=p.v[vi];const c=getCart();const key=h+'|'+vi;const ex=c.find(i=>i.k===key);
 if(ex)ex.q+=q;else c.push({k:key,h,vi,t:p.t,o:[v[0],v[1],v[2]].filter(x=>x&&x!=='Default Title').join(' / '),p:cents(v[3]),img:p.i[0]||'',q});
 setCart(c);openDrawer();}

/* drawer (Added to bag) */
function openDrawer(){let d=document.querySelector('.ps-drawer');if(!d){document.body.insertAdjacentHTML('beforeend','<div class="ps-drawer-bg"></div><aside class="ps-drawer" aria-label="Bag"><button class="ps-close" aria-label="Close">×</button><h3>Added to bag</h3><div class="ps-drawer-items"></div><div class="ps-drawer-sum"></div><a class="ps-button" href="/cart">View bag</a><button class="ps-btn-outline ps-continue">Continue shopping</button></aside>');d=document.querySelector('.ps-drawer');
 const close=()=>{d.classList.remove('open');document.querySelector('.ps-drawer-bg').classList.remove('open')};d.querySelector('.ps-close').onclick=close;d.querySelector('.ps-continue').onclick=close;document.querySelector('.ps-drawer-bg').onclick=close;}
 const c=getCart();d.querySelector('.ps-drawer-items').innerHTML=c.map(i=>`<div class="ps-line-item"><img src="${IMG(i.img,200)}" alt=""><div><b>${esc(i.t)}</b><br>${esc(i.o)}<br>Qty ${i.q} · ${money(i.p*i.q)}</div></div>`).join('');
 d.querySelector('.ps-drawer-sum').innerHTML=`<p style="font-size:13px"><b>Subtotal: ${money(subtotal(c))}</b></p>`;
 d.classList.add('open');document.querySelector('.ps-drawer-bg').classList.add('open');}

/* product page */
function initProduct(){const root=document.querySelector('[data-product]');if(!root)return;const p=BY[root.dataset.product];if(!p)return;
 const sels=[...root.querySelectorAll('.ps-opts select')],price=root.querySelector('.ps-price'),btn=root.querySelector('.ps-add'),qty=root.querySelector('.ps-qty input');
 const find=()=>{const vals=sels.map(s=>s.value);return p.v.findIndex(v=>vals.every((x,i)=>v[i]===x))};
 const upd=()=>{const i=find();if(i<0){btn.disabled=true;btn.textContent='Unavailable';return}const v=p.v[i];const pr=cents(v[3]),cp=cents(v[4]);
  price.innerHTML=money(pr)+(cp>pr?` <s>${money(cp)}</s>`:'');btn.disabled=!v[5];btn.textContent=v[5]?'Add to bag':'Sold out';};
 sels.forEach(s=>s.onchange=upd);
 const first=p.v.findIndex(v=>v[5]);if(first>0)sels.forEach((s,i)=>s.value=p.v[first][i]);upd();
 root.querySelector('.ps-minus').onclick=()=>qty.value=Math.max(1,(+qty.value||1)-1);
 root.querySelector('.ps-plus').onclick=()=>qty.value=(+qty.value||1)+1;
 btn.onclick=()=>{const i=find();if(i>=0)addToCart(p.h,i,Math.max(1,+qty.value||1))};
 const main=root.querySelector('.ps-main-img img');root.querySelectorAll('.ps-thumbs button').forEach(b=>b.onclick=()=>{root.querySelectorAll('.ps-thumbs button').forEach(x=>x.classList.remove('on'));b.classList.add('on');main.src=b.dataset.src});
 const fit=root.querySelector('.ps-fit-btn');if(fit)fit.onclick=()=>root.querySelector('.ps-main-img').classList.toggle('fit');
 const w=root.querySelector('.ps-wish');if(w){const l=store.get('ps_wish',[]);const set=()=>w.textContent=(store.get('ps_wish',[]).includes(p.h)?'♥ Added to wishlist':'♡ Add To Wishlist');set();w.onclick=()=>{let l=store.get('ps_wish',[]);l=l.includes(p.h)?l.filter(x=>x!==p.h):l.concat(p.h);store.set('ps_wish',l);set()}}
}

/* product card html */
function card(p){const v=p.v.find(x=>x[5])||p.v[0];const pr=cents(v[3]),cp=cents(v[4]);const avail=p.v.some(x=>x[5]);
 const opts=p.v.length>1||p.o[0][0]!=='Title';
 return `<article class="ps-card" data-available="${avail}" data-price="${pr}" data-title="${esc(p.t)}"><a href="/products/${p.h}"><div class="ps-card-photo"><img alt="${esc(p.t)}" loading="lazy" src="${IMG(p.i[0],600)}"></div><h3>${esc(p.t)}</h3><p>${money(pr)}${cp>pr?` <s>${money(cp)}</s>`:''}</p><small>${avail?(opts?'Choose size &amp; color':'Add to bag'):'<span class="ps-soldout">Sold out</span>'}</small></a></article>`}
window.PS.card=card;

/* collection page: sort / in-stock / view filters */
function initCollection(){const g=document.querySelector('[data-collection]');if(!g)return;
 let list=JSON.parse(g.dataset.collection).map(h=>BY[h]).filter(Boolean);const order=list.slice();
 const view=new URLSearchParams(location.search).get('view');
 const VIEWS={bodysuits:[/bodysuit|body/i,'Shapewear bodysuits'],shorts:[/short/i,'Shorts'],vests:[/vest|waist trainer|cinturilla|chaleco/i,'Shaping Vests & Waist Trainers']};
 if(view&&VIEWS[view]){list=P.filter(p=>VIEWS[view][0].test(p.t+' '+p.ty));const h=document.querySelector('.ps-coll-hero h1');if(h)h.textContent=VIEWS[view][1];document.title=VIEWS[view][1]+' – Perfect Silhouette';}
 const sort=document.getElementById('SortBy'),stock=document.getElementById('InStock'),count=document.querySelector('.ps-count');
 const minP=p=>Math.min(...p.v.map(v=>cents(v[3])));
 const render=()=>{let l=list.slice();if(stock&&stock.checked)l=l.filter(p=>p.v.some(v=>v[5]));
  const s=sort?sort.value:'featured';if(s==='price-asc')l.sort((a,b)=>minP(a)-minP(b));if(s==='price-desc')l.sort((a,b)=>minP(b)-minP(a));if(s==='az')l.sort((a,b)=>a.t.localeCompare(b.t));if(s==='za')l.sort((a,b)=>b.t.localeCompare(a.t));
  g.innerHTML=l.length?l.map(card).join(''):'<p class="ps-empty">No products found.</p>';if(count)count.textContent=l.length+' products';};
 if(sort)sort.onchange=render;if(stock)stock.onchange=render;render();}

/* search */
function initSearch(){const g=document.querySelector('[data-search]');if(!g)return;const q=(new URLSearchParams(location.search).get('q')||'').trim();
 const inp=document.querySelector('.ps-search-form input');if(inp)inp.value=q;const t=document.querySelector('.ps-search-title');
 if(!q){g.innerHTML='';return}const words=q.toLowerCase().split(/\s+/);const r=P.filter(p=>{const s=(p.t+' '+p.ty+' '+p.h).toLowerCase();return words.every(w=>s.includes(w))});
 if(t)t.textContent=r.length+' results for “'+q+'”';g.innerHTML=r.length?r.map(card).join(''):'<p class="ps-empty">No results. Try another search.</p>';}

/* cart page */
function initCart(){const el=document.querySelector('[data-cart]');if(!el)return;
 const render=()=>{const c=getCart();if(!c.length){el.innerHTML='<p class="ps-empty">Your bag is empty.</p><p style="text-align:center"><a class="ps-button" href="/collections/all">Continue shopping</a></p>';return}
  const s=subtotal(c);el.innerHTML=`<table class="ps-cart-table"><thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th style="text-align:right">Total</th></tr></thead><tbody>${c.map((i,n)=>`<tr><td><div class="ps-cart-prod"><a href="/products/${i.h}"><img src="${IMG(i.img,200)}" alt=""></a><div><a href="/products/${i.h}">${esc(i.t)}</a><small>${esc(i.o)}</small><button class="ps-remove" data-n="${n}">Remove</button></div></div></td><td>${money(i.p)}</td><td><div class="ps-qty" style="width:max-content"><button data-d="-1" data-n="${n}">−</button><input value="${i.q}" data-n="${n}" inputmode="numeric"><button data-d="1" data-n="${n}">+</button></div></td><td style="text-align:right">${money(i.p*i.q)}</td></tr>`).join('')}</tbody></table>
  <div class="ps-cart-foot"><div class="ps-cart-sum"><div><span>Subtotal</span><span>${money(s)}</span></div><div><span>Shipping</span><span>${shipping(s)?money(shipping(s)):'Free'}</span></div><p style="font-size:11px;color:var(--ps-muted)">${s>10000?'You qualify for free shipping.':'Free shipping on orders over $100.'}</p><textarea placeholder="Order note (optional)" id="CartNote">${esc(store.get('ps_note',''))}</textarea><a class="ps-button" href="/checkout">Check out</a></div></div>`;
  el.querySelectorAll('.ps-remove').forEach(b=>b.onclick=()=>{const c=getCart();c.splice(+b.dataset.n,1);setCart(c);render()});
  el.querySelectorAll('.ps-qty button').forEach(b=>b.onclick=()=>{const c=getCart();const i=c[+b.dataset.n];i.q=Math.max(1,i.q+ +b.dataset.d);setCart(c);render()});
  el.querySelectorAll('.ps-qty input').forEach(b=>b.onchange=()=>{const c=getCart();c[+b.dataset.n].q=Math.max(1,parseInt(b.value)||1);setCart(c);render()});
  const note=document.getElementById('CartNote');note.oninput=()=>store.set('ps_note',note.value);};
 render();}

/* checkout */
async function submitOrder(order){/* BACKEND: POST order to your API here, e.g. await fetch('/api/orders',{method:'POST',body:JSON.stringify(order)}) */
 const all=store.get('ps_orders',[]);all.push(order);store.set('ps_orders',all);return {ok:true,id:order.id};}
function initCheckout(){const el=document.querySelector('[data-checkout]');if(!el)return;const c=getCart();
 if(!c.length){el.innerHTML='<p class="ps-empty" style="grid-column:1/-1">Your bag is empty. <a href="/collections/all">Continue shopping</a></p>';return}
 const s=subtotal(c),sh=shipping(s);
 el.querySelector('aside').innerHTML=c.map(i=>`<div class="ps-line-item"><img src="${IMG(i.img,150)}" alt=""><div style="flex:1">${esc(i.t)}<br><small>${esc(i.o)} × ${i.q}</small></div><b>${money(i.p*i.q)}</b></div>`).join('')+`<div class="ps-cart-sum" style="width:auto"><div><span>Subtotal</span><span>${money(s)}</span></div><div><span>Shipping</span><span>${sh?money(sh):'Free'}</span></div><div class="tot"><span>Total</span><span>USD ${money(s+sh)}</span></div></div>`;
 const f=el.querySelector('form');f.onsubmit=async e=>{e.preventDefault();const fd=Object.fromEntries(new FormData(f));const id='PS'+Date.now().toString().slice(-8);
  const order={id,date:new Date().toISOString(),customer:fd,items:c,subtotal:s,shipping:sh,total:s+sh,note:store.get('ps_note',''),status:'pending'};
  const btn=f.querySelector('button[type=submit]');btn.disabled=true;btn.textContent='Placing order…';
  const r=await submitOrder(order);if(r.ok){setCart([]);store.set('ps_note','');el.innerHTML=`<div style="grid-column:1/-1;text-align:center;padding:40px 0"><h1>Thank you, ${esc(fd.first||'')}!</h1><p>Your order <b>#${r.id}</b> has been received. We will contact you at ${esc(fd.email)} to confirm payment and shipping.</p><p><a class="ps-button" href="/">Back to the store</a></p></div>`;scrollTo(0,0)}};}

document.addEventListener('DOMContentLoaded',()=>{updateCount();initProduct();initCollection();initSearch();initCart();initCheckout();
 document.querySelectorAll('.ps-language button[lang="es"]').forEach(b=>b.onclick=e=>{e.preventDefault();const t=document.querySelector('.ps-toast')||document.body.appendChild(Object.assign(document.createElement('div'),{className:'ps-toast'}));t.textContent='Español — coming soon';t.style.display='block';setTimeout(()=>t.style.display='none',2200)});
});
})();
