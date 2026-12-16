/* Perfect Silhouette storefront — front-end cart & checkout.
   Backend hook: replace submitOrder() with a call to your own API when the backend is ready. */
(function(){
let P=window.PS_PRODUCTS||[];
let BY={};P.forEach(p=>BY[p.h]=p);
let COLLS=window.PS_COLLECTIONS||[];
let SET={shipFlat:8,freeOver:100};
const money=c=>'$'+(c/100).toFixed(2);
const IMG=(u,w)=>{if(!u)return'';if(/^(https?:|data:)/.test(u))return u;let s=u.startsWith('F/')?'https://cdn.shopify.com/s/files/1/0546/0964/1651/files/'+u.slice(2):'https://cdn.shopify.com/s/files/'+u;return s+(w?'?width='+w:'')};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cents=v=>Math.round(parseFloat(v||0)*100);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const getCart=()=>store.get('ps_cart',[]);
const setCart=c=>{store.set('ps_cart',c);updateCount()};
function updateCount(){const n=getCart().reduce((a,i)=>a+i.q,0);document.querySelectorAll('.ps-cart-link span').forEach(s=>s.textContent='('+n+')')}
const subtotal=c=>c.reduce((a,i)=>a+i.p*i.q,0);
const shipping=s=>s===0?0:(s>SET.freeOver*100?0:Math.round(SET.shipFlat*100));
window.PS={money,IMG,getCart,setCart};

function syncCart(){const c=getCart();if(!c.length)return;let ch=false;const out=[];c.forEach(i=>{const p=BY[i.h];if(!p){ch=true;return}const v=p.v[i.vi];if(!v){ch=true;return}const price=Math.round(+v[3]*100);const o=[v[0],v[1],v[2]].filter(x=>x&&x!=='Default Title').join(' / ');const n={...i,t:p.t,p:price,o,img:p.i[0]||i.img,soldOut:!v[5]};if(JSON.stringify(n)!==JSON.stringify(i))ch=true;out.push(n)});if(ch){store.set('ps_cart',out);try{updateCount()}catch(e){}}}
function addToCart(h,vi,q){const p=BY[h],v=p.v[vi];const c=getCart();const key=h+'|'+vi;const ex=c.find(i=>i.k===key);
 if(ex)ex.q+=q;else c.push({k:key,h,vi,t:p.t,o:[v[0],v[1],v[2]].filter(x=>x&&x!=='Default Title').join(' / '),p:cents(v[3]),img:p.i[0]||'',q});
 setCart(c);openDrawer();}

/* drawer (Added to bag) */
function openDrawer(){let d=document.querySelector('.ps-drawer');if(!d){document.body.insertAdjacentHTML('beforeend','<div class="ps-drawer-bg"></div><aside class="ps-drawer" aria-label="Bag"><button class="ps-close" aria-label="Close">×</button><h3>Added to bag</h3><div class="ps-drawer-items"></div><div class="ps-drawer-sum"></div><a class="ps-button" href="/cart">View bag</a><button class="ps-btn-outline ps-continue">Continue shopping</button></aside>');d=document.querySelector('.ps-drawer');
 const close=()=>{d.classList.remove('open');document.querySelector('.ps-drawer-bg').classList.remove('open')};d.querySelector('.ps-close').onclick=close;d.querySelector('.ps-continue').onclick=close;document.querySelector('.ps-drawer-bg').onclick=close;}
 const c=getCart();d.querySelector('.ps-drawer-items').innerHTML=c.map(i=>`<div class="ps-line-item"><img src="${IMG(i.img,200)}" alt=""><div><b>${esc(i.t)}</b><br>${esc(i.o)}<br>Qty ${i.q} · ${money(i.p*i.q)}</div></div>`).join('');
 d.querySelector('.ps-drawer-sum').innerHTML=`<p style="font-size:13px"><b>Subtotal: ${money(subtotal(c))}</b></p>`;
 d.classList.add('open');document.querySelector('.ps-drawer-bg').classList.add('open');}

/* product page markup (same as the static pages) */
function productHTML(p){const v0=p.v.find(v=>v[5])||p.v[0];const pr=cents(v0[3]),cp=cents(v0[4]);const imgs=p.i||[];
 const thumbs=imgs.length>1?imgs.map((u,k)=>`<button type="button" class="${k?'':'on'}" data-src="${IMG(u,1200)}" aria-label="Image ${k+1}"><img loading="lazy" src="${IMG(u,200)}" alt=""></button>`).join(''):'';
 const opts=(p.o.length===1&&p.o[0][0]==='Title')?'':p.o.map((o,k)=>`<div><label for="opt${k}">${esc(o[0])}</label><select id="opt${k}">${[...new Set(o[1])].map(x=>`<option>${esc(x)}</option>`).join('')}</select></div>`).join('');
 const rel=[];COLLS.filter(c=>(c.products||[]).includes(p.h)).forEach(c=>c.products.forEach(h=>{if(h!==p.h&&!rel.includes(h)&&BY[h])rel.push(h)}));
 return `<nav class="ps-crumbs"><a href="/">Home</a> &nbsp;›&nbsp; ${esc(p.t)}</nav><div class="ps-product" data-product="${p.h}"><div class="ps-gallery"><div class="ps-thumbs">${thumbs}</div><div class="ps-main-img"><img src="${IMG(imgs[0],1200)}" alt="${esc(p.t)}"><button type="button" class="ps-fit-btn">Fit</button></div></div>
 <div class="ps-info"><h1>${esc(p.t)}</h1><p class="ps-price">${money(pr)}${cp>pr?` <s>${money(cp)}</s>`:''}</p><div class="ps-opts">${opts}</div><a class="ps-sg-link" href="/pages/guia-de-tallas">Size guide</a>
 <div class="ps-buy"><div class="ps-qty"><button type="button" class="ps-minus" aria-label="Decrease">−</button><input value="1" inputmode="numeric" aria-label="Quantity"><button type="button" class="ps-plus" aria-label="Increase">+</button></div><button type="button" class="ps-add">Add to bag</button></div>
 <div class="ps-note"><p>Questions about sizing? Check the garment guide before you order.</p><p><a href="/pages/guia-de-tallas">Size guide</a> · <a href="/pages/contactanos">Contact us</a></p><p>U.S. shipping: $${SET.shipFlat} on orders of $${SET.freeOver} or less; free over $${SET.freeOver}. Eligible returns within 30 days of purchase receive store credit only. No monetary refunds. <a href="/pages/politica-de-cambios-y-envios">See the full conditions.</a></p></div>
 <button type="button" class="ps-wish">♡ Add To Wishlist</button><div class="ps-details"><h2>Product details</h2>${p.desc||''}</div></div></div>${rel.length?`<section class="ps-related"><h2>You may also like</h2><div class="ps-grid">${rel.slice(0,4).map(h=>card(BY[h])).join('')}</div></section>`:''}`;}
function renderLiveProduct(){const dyn=document.querySelector('[data-dynamic-product]');const st=document.querySelector('[data-product]');
 const h=dyn?decodeURIComponent(location.pathname.split('/').filter(Boolean).pop()):st&&st.dataset.product;if(!h)return;const p=BY[h];
 const box=dyn||st.closest('.ps-page');if(!p){if(dyn)dyn.innerHTML='<p class="ps-empty">This product is not available. <a href="/collections/all">Shop all</a></p>';return}
 box.innerHTML=productHTML(p);document.title=p.t+' – Perfect Silhouette';}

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
 const ch=location.pathname.split('/').pop();const lc=COLLS.find(c=>c.h===ch);let list=(ch==='all'?P.map(p=>p.h):lc?lc.products:JSON.parse(g.dataset.collection)).map(h=>BY[h]).filter(Boolean);const order=list.slice();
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
async function submitOrder(order){const r=await window.PSDB.createOrder(order);return {ok:true,id:r.number||r.id};}
function initCheckout(){const el=document.querySelector('[data-checkout]');if(!el)return;const c=getCart();
 if(!c.length){el.innerHTML='<p class="ps-empty" style="grid-column:1/-1">Your bag is empty. <a href="/collections/all">Continue shopping</a></p>';return}
 const s=subtotal(c);let disc=null;
 const draw=()=>{const off=disc?disc.off:0,sh=disc&&disc.freeShip?0:shipping(s);el.querySelector('aside').innerHTML=c.map(i=>`<div class="ps-line-item"><img src="${IMG(i.img,150)}" alt=""><div style="flex:1">${esc(i.t)}<br><small>${esc(i.o)} × ${i.q}</small></div><b>${money(i.p*i.q)}</b></div>`).join('')+`<div class="ps-cart-sum" style="width:auto"><div><span>Subtotal</span><span>${money(s)}</span></div>${disc?`<div><span>Discount (${esc(disc.code)})</span><span>−${money(off)}</span></div>`:''}<div><span>Shipping</span><span>${sh?money(sh):'Free'}</span></div><div class="tot"><span>Total</span><span>USD ${money(s-off+sh)}</span></div></div>`;return {off,sh}};let T=draw();
 const ap=el.querySelector('#ApplyDiscount');if(ap)ap.onclick=async()=>{const r=await window.PSDB.checkDiscount(el.querySelector('#DiscountCode').value,s);const m=el.querySelector('#DiscountMsg');if(!r||r.error){disc=null;m.textContent=r?r.error:'';}else{disc=r;m.textContent=r.label+' applied';}T=draw();};
 const f=el.querySelector('form');f.onsubmit=async e=>{e.preventDefault();const fd=Object.fromEntries(new FormData(f));const id='PS'+Date.now().toString().slice(-8);
  const order={id,date:new Date().toISOString(),smsOptIn:!!fd.smsOptIn,customer:fd,items:c,subtotal:s,discount:T.off,discountCode:disc?disc.code:'',shipping:T.sh,total:s-T.off+T.sh,note:store.get('ps_note',''),status:'open',payment:'pending',fulfillment:'unfulfilled',source:'web',ref:(store.get('ps_src',null)||{}).src||'',campaign:(store.get('ps_src',null)||{}).campaign||'',log:[{t:new Date().toISOString(),m:'Order placed'}]};
  const btn=f.querySelector('button[type=submit]');btn.disabled=true;btn.textContent='Placing order…';
  let r;try{r=await submitOrder(order)}catch(err){btn.disabled=false;btn.textContent='Place order';alert('Could not place order: '+err.message);return}if(r.ok){setCart([]);store.set('ps_note','');el.innerHTML=`<div style="grid-column:1/-1;text-align:center;padding:40px 0"><h1>Thank you, ${esc(fd.first||'')}!</h1><p>Your order <b>#${r.id}</b> has been received. We will contact you at ${esc(fd.email)} to confirm payment and shipping.</p><p><a class="ps-button" href="/">Back to the store</a></p></div>`;scrollTo(0,0)}};}

async function loadLive(){if(!window.PSDB)return;try{const [ps,cs,st]=await Promise.all([PSDB.listProducts(),PSDB.listCollections(),PSDB.getSettings()]);
 if(ps&&ps.length){P=ps.filter(p=>p.status!=='draft');BY={};P.forEach(p=>BY[p.h]=p);}if(cs&&cs.length)COLLS=cs;if(st)SET=st;
 if(st&&st.announcement)document.querySelectorAll('.ps-announcement').forEach(a=>a.textContent=st.announcement);}catch(e){console.warn('Live data unavailable',e)}}
/* builder sections */
function secHTML(x){window.PS_BY=BY;window.psAddToCart=(h,vi,q)=>{addToCart(h,vi,q);try{openDrawer()}catch(e){}};return window.PSX?PSX.render(x,{card,BY,colls:COLLS}):''}
function applySections(){const home=document.querySelector('.ps-home');const pk=pageKey();if(!home){const L=(SET.sections||[]).filter(x=>!x.hidden&&x.page===pk);if(!L.length)return;if(window.PSX)PSX.loadFonts(PSX.fontsUsed(L));const m=document.querySelector('main');const Tp=L.filter(x=>x.top),Bt=L.filter(x=>!x.top);const w=l=>l.map(x=>`<div data-edit="sec:${x.id}">${secHTML(x)}</div>`).join('');if(m&&Tp.length)m.insertAdjacentHTML('afterbegin',`<div class="ps-xpage">${w(Tp)}</div>`);if(m&&Bt.length)m.insertAdjacentHTML('beforeend',`<div class="ps-xpage">${w(Bt)}</div>`);return}const secs=(SET.sections||[]).filter(x=>!x.hidden&&(!x.page||x.page==='/'));if(!secs.length)return;if(window.PSX)PSX.loadFonts(PSX.fontsUsed(secs));
 const benefits=home.querySelector('.ps-benefits'),prodSec=home.querySelector('.ps-products')&&home.querySelector('.ps-products').closest('section'),bout=home.querySelector('.ps-boutiques');
 const at={top:benefits,middle:prodSec};
 ['top','middle','bottom'].forEach(pos=>{const html=secs.filter(x=>(x.pos||'bottom')===pos).map(x=>`<div data-edit="sec:${x.id}">${secHTML(x)}</div>`).join('');if(!html)return;
  if(pos==='bottom'&&bout)bout.insertAdjacentHTML('beforebegin',html);else if(at[pos])at[pos].insertAdjacentHTML('afterend',html);else home.insertAdjacentHTML('beforeend',html)});}
function applyMenu(){const M=SET.menu;if(!M||!M.length)return;
 const html=M.map(m=>m.children&&m.children.length?`<details class="ps-nav-group"><summary>${esc(m.label)}</summary><div>${m.children.map(c=>`<a href="${esc(c.link)}">${esc(c.label)}</a>`).join('')}</div></details>`:`<a href="${esc(m.link)}">${esc(m.label)}</a>`).join('');
 document.querySelectorAll('.ps-desktop-nav, .ps-mobile-menu nav').forEach(n=>n.innerHTML=html);}
function renderCustomPage(){const box=document.querySelector('[data-custom-page]');if(!box)return;const slug=new URLSearchParams(location.search).get('slug')||decodeURIComponent(location.pathname.split('/').filter(Boolean).pop());const pg=(SET.customPages||[]).find(p=>p.slug===slug&&(!p.hidden||EDITOR));
 if(!pg){box.innerHTML='<p class="ps-empty">Page not found. <a href="/">Go home</a></p>';return}document.title=pg.title+' – Perfect Silhouette';
 box.innerHTML=`${pg.img?`<section class="psx psx-hero ${pg.fit?'fit':''}" style="min-height:360px"><img class="bg" src="${IMG(pg.img,1800)}" alt=""></section>`:''}<div class="ps-custom-page ps-prose"><h1>${esc(pg.title)}</h1><div class="ps-cp-body">${pg.html||''}</div></div>`;}
function origEl(k){return document.querySelector(`[data-edit="${k}"]`)}
function applyOrig(){const O=(SET.home||{}).orig||{};const home=!!document.querySelector('.ps-home');Object.entries(O).forEach(([k,o])=>{if(!o||(k!=='orig:footer'&&!home))return;const e=origEl(k);if(!e)return;if(o.html!=null)e.innerHTML=o.html;if(o.hidden){if(EDITOR)e.style.opacity='.35';else e.style.display='none'}})}
function enhanceReviews(){const g=document.querySelector('.ps-google-reviews');if(!g||g.dataset.enh||!window.PSX)return;g.dataset.enh=1;g.innerHTML=PSX.render({type:'reviews',kicker:'Google reviews',title:'Loved by our customers'},{BY})}
function applyContent(){enhanceReviews();markEdit();applyOrig();const path=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'')||'/';
 const h=SET.home||{};if((path==='/'||path==='')&&document.querySelector('.ps-hero')){const hero=document.querySelector('.ps-hero');
  const set=(sel,v,attr)=>{const e=hero.querySelector(sel);if(e&&v!=null&&v!==''){if(attr)e.setAttribute(attr,v);else e.innerHTML=v}};
  set('.ps-kicker',h.kicker&&esc(h.kicker));set('h1',h.title&&esc(h.title).replace(/\n/g,'<br>'));set('.ps-hero-copy > p:not(.ps-kicker)',h.text&&esc(h.text));
  const b=hero.querySelectorAll('.ps-actions a');if(b[0]){if(h.btn1)b[0].textContent=h.btn1;if(h.btn1Link)b[0].href=h.btn1Link}if(b[1]){if(h.btn2)b[1].textContent=h.btn2;if(h.btn2Link)b[1].href=h.btn2Link}
  if(h.img){const im=hero.querySelector('.ps-hero-photo img');im.src=IMG(h.img,1440);im.style.objectFit=h.imgFit?'contain':''}
  if(h.imgCaption!=null){const c=hero.querySelector('.ps-hero-photo span');if(c)c.textContent=h.imgCaption}
  if(h.featured&&h.featured.length){const g=document.querySelector('.ps-products');const L=h.featured.map(x=>BY[x]).filter(Boolean);if(g&&L.length)g.innerHTML=L.map(card).join('')}
  if(h.featuredTitle){const t=document.querySelectorAll('.ps-heading h2')[1];if(t)t.textContent=h.featuredTitle}}
 const pg=(SET.pages||{})[path];if(pg){const box=document.querySelector('main .ps-prose, main .ps-contact');if(box)box.innerHTML=pg}}
function captureSource(){const u=new URLSearchParams(location.search);const src=u.get('utm_source')||u.get('ref');if(src)store.set('ps_src',{src,campaign:u.get('utm_campaign')||'',t:Date.now()});
 const add=u.get('add');if(add){const [h,vi]=add.split(':');if(BY[h]){const i=+vi||Math.max(0,BY[h].v.findIndex(v=>v[5]));addToCart(h,i,1);}}}

const TXT='h1,h2,h3,h4,h5,p,a,li,small,strong,em,b,span,summary,label';
function pageKey(){const cp=document.querySelector('[data-custom-page]');if(cp)return 'cp:'+(new URLSearchParams(location.search).get('slug')||decodeURIComponent(location.pathname.split('/').filter(Boolean).pop()));return location.pathname.replace(/\.html$/,'').replace(/\/index$/,'')||'/'}
function elPath(root,el){const p=[];while(el&&el!==root){p.unshift([...el.parentNode.children].indexOf(el));el=el.parentNode}return p.join('/')}
function byPath(root,path){let e=root;if(path==='')return root;for(const i of path.split('/')){e=e&&e.children[+i]}return e}
function rootOf(key){return document.querySelector(`[data-edit="${key}"]`)}
function applyTheme(){const t=SET.theme||{};let el=document.getElementById('psTheme');if(!el){el=document.createElement('style');el.id='psTheme';document.head.appendChild(el)}
 const v=(k,n)=>t[k]?`${n}:${t[k]};`:'';const fam=f=>f?(window.PSX&&PSX.SYS[f]!=null&&PSX.SYS[f]?PSX.SYS[f]:`"${f}",Georgia,serif`):'';if(window.PSX)PSX.loadFonts([t.headFont,t.bodyFont].filter(f=>f&&PSX.FONTS.includes(f)));
 el.textContent=`:root{${v('gold','--ps-gold')}${v('ink','--ps-ink')}${v('cream','--ps-cream')}${v('muted','--ps-muted')}${v('line','--ps-line')}${t.headFont?`--ps-serif:${fam(t.headFont)};`:''}}
 ${t.bg?`body,.ps-header,.main-content{background:${t.bg}!important}`:''}${t.ink?`body{color:${t.ink}}`:''}
 ${t.gold?`.ps-button,.btn{background:${t.gold};border-color:${t.gold}}.ps-button:hover,.btn:hover{filter:brightness(.88);background:${t.gold};border-color:${t.gold}}.ps-kicker{color:${t.gold}}`:''}${t.btnText?`.ps-button,.btn,.ps-button:hover{color:${t.btnText}}`:''}
 ${t.link?`main a:not(.ps-button):not(.psx-banner){color:${t.link}}`:''}${t.headColor?`h1,h2,h3{color:${t.headColor}}`:''}
 ${t.annBg?`.ps-announcement{background:${t.annBg}!important}`:''}${t.annText?`.ps-announcement{color:${t.annText}!important}`:''}
 ${t.headerBg?`.ps-header{background:${t.headerBg}!important}`:''}${t.navText?`.ps-header a,.ps-header summary{color:${t.navText}!important}`:''}
 ${t.footerBg?`.ps-footer{background:${t.footerBg}!important}`:''}${t.footerText?`.ps-footer,.ps-footer a,.ps-footer h2,.ps-footer h3,.ps-footer p{color:${t.footerText}!important}`:''}
 ${t.bodyFont?`body,p,a,li,input,button,select{font-family:${fam(t.bodyFont)}}`:''}${t.headFont?`h1,h2,h3{font-family:${fam(t.headFont)}}`:''}${t.radius?`.ps-button,.btn,.psx-pc .qa{border-radius:${t.radius}px}`:''}`}
function applyAttrs(){const A=((SET.attrs||{})[pageKey()])||{};Object.entries(A).forEach(([k,a])=>{const [key,path]=k.split('|');const r=rootOf(key);const e=r&&byPath(r,path);if(e)setAttrs(e,a)})}
function setAttrs(e,a){if(e.tagName==='IMG'&&(a.href!=null||a.target!=null)){const an=e.closest('a');if(an)setAttrs(an,{href:a.href,target:a.target});a={...a};delete a.href;delete a.target}if(a.text!=null)e.textContent=a.text;if(a.href!=null){if(a.href)e.setAttribute('href',a.href);else e.removeAttribute('href')}if(a.target!=null){if(a.target)e.setAttribute('target',a.target);else e.removeAttribute('target')}if(a.src!=null&&e.tagName==='IMG'){e.removeAttribute('srcset');e.src=a.src}if(a.alt!=null)e.alt=a.alt}
function applyStyles(){applyAttrs();const S=((SET.styles||{})[pageKey()])||{};const fonts=[];Object.entries(S).forEach(([k,css])=>{const [key,path]=k.split('|');const r=rootOf(key);const e=r&&byPath(r,path);if(!e)return;const c={...css};if(c._font){fonts.push(c._font)}delete c._font;Object.assign(e.style,c)});if(fonts.length&&window.PSX)PSX.loadFonts(fonts.filter(f=>PSX.FONTS.includes(f)))}
function fieldOf(key,root,el){if(key==='announcement')return 'announcement';
 if(key==='featured')return el.matches('h2')?'featuredTitle':null;
 if(key==='hero'){if(el.matches('.ps-kicker'))return 'kicker';if(el.matches('h1'))return 'title';if(el.matches('.ps-hero-copy > p'))return 'text';const b=[...root.querySelectorAll('.ps-actions a')].indexOf(el);if(b===0)return 'btn1';if(b===1)return 'btn2';if(el.matches('.ps-hero-photo span'))return 'imgCaption';return null}
 if(key.startsWith('sec:')){if(el.closest('.sl'))return null;if(el.matches('a.psx-banner'))return 'text';if(el.matches('.ps-kicker'))return 'kicker';if(el.matches('h2'))return 'title';if(el.matches('.ps-button'))return 'btn';if(el.matches('p'))return 'text';return null}return null}
function dragHandle(el,key,kind){let bar=document.getElementById('psBar');if(bar)bar.remove();bar=document.createElement('div');bar.id='psBar';
 const chips=kind==='image'?[['changeImage','Change Image'],['editImage','Edit Image'],['fit','Fit / Fill'],['link','🔗']]:kind==='button'?[['changeText','Change Text'],['design','🖌'],['link','🔗']]:[['editText','Edit Text'],['link','🔗']];
 bar.innerHTML=chips.map(([a,l])=>`<span data-a="${a}">${l}</span>`).join('');bar.querySelectorAll('span').forEach(c=>{c.onpointerdown=ev=>{ev.preventDefault();ev.stopPropagation()};c.onclick=ev=>{ev.preventDefault();ev.stopPropagation();if(c.dataset.a==='editText'&&el.isContentEditable){el.focus();return}parent.postMessage({ps:'act',a:c.dataset.a},'*')}});document.body.appendChild(bar);
 let h=document.getElementById('psMove');if(!h){h=document.createElement('div');h.id='psMove';h.title='Drag to move';h.textContent='✥';document.body.appendChild(h)}
 let place=()=>{const r=el.getBoundingClientRect();const top=Math.max(scrollY+4,r.top+scrollY-40);h.style.cssText=`position:absolute;z-index:99;left:${r.left+scrollX}px;top:${top}px;width:30px;height:30px;display:grid;place-items:center;background:#116dff;color:#fff;font:700 15px system-ui;border-radius:50%;cursor:grab;user-select:none;box-shadow:0 2px 8px rgba(0,0,0,.25)`;bar.style.cssText=`position:absolute;z-index:99;left:${r.left+scrollX+36}px;top:${top}px;display:flex;gap:6px;font:600 13px system-ui`};place();
 h.onpointerdown=e=>{e.preventDefault();e.stopPropagation();h.setPointerCapture(e.pointerId);const sx=e.clientX,sy=e.clientY,l0=parseFloat(el.style.left)||0,t0=parseFloat(el.style.top)||0;if(getComputedStyle(el).position==='static')el.style.position='relative';
  h.onpointermove=ev=>{el.style.left=Math.round(l0+ev.clientX-sx)+'px';el.style.top=Math.round(t0+ev.clientY-sy)+'px';place()};
  h.onpointerup=()=>{h.onpointermove=null;parent.postMessage({ps:'tmove',key,path:window._tsel.path,css:{position:'relative',left:el.style.left,top:el.style.top}},'*')}};
 h.onclick=e=>{e.preventDefault();e.stopPropagation()};
 let z=document.getElementById('psSize');if(!z){z=document.createElement('div');z.id='psSize';z.title='Drag to resize';document.body.appendChild(z)}
 const pz=()=>{const r=el.getBoundingClientRect();z.style.cssText=`position:absolute;z-index:99;left:${r.right+scrollX-1}px;top:${r.top+scrollY+r.height/2-9}px;width:12px;height:18px;border-radius:6px;background:#fff;border:2px solid #116dff;cursor:ew-resize`};pz();
 const op=place;place=()=>{op();pz()};
 z.onpointerdown=e=>{e.preventDefault();e.stopPropagation();z.setPointerCapture(e.pointerId);const sx=e.clientX,w0=el.getBoundingClientRect().width;z.onpointermove=ev=>{el.style.maxWidth='none';el.style.width=Math.max(40,Math.round(w0+ev.clientX-sx))+'px';place()};z.onpointerup=()=>{z.onpointermove=null;parent.postMessage({ps:'tmove',key,path:window._tsel.path,css:{width:el.style.width,maxWidth:'none'}},'*')}};z.onclick=e=>{e.preventDefault();e.stopPropagation()}}
function selText(key,el,kind){kind=kind||'text';['psMove','psSize','psBar'].forEach(i=>{const x=document.getElementById(i);if(x)x.remove()});document.querySelectorAll('.ps-tsel').forEach(x=>{x.classList.remove('ps-tsel');if(x._tce){x.removeAttribute('contenteditable');x._tce=0;x.oninput=null}});if(!el)return;
 const root=rootOf(key);if(!root)return;el.classList.add('ps-tsel');const field=fieldOf(key,root,el);window._tsel={key,path:elPath(root,el)};
 if(kind==='text'&&field&&!el.isContentEditable){el.contentEditable='true';el._tce=1;el.oninput=()=>{parent.postMessage({ps:'fieldText',key,field,value:el.innerText},'*');}; setTimeout(()=>el.focus(),0)}
 dragHandle(el,key,kind);const cs=getComputedStyle(el);parent.postMessage({ps:'text',kind,key,path:window._tsel.path,field,tag:el.tagName.toLowerCase(),text:el.innerText,href:el.getAttribute('href')||'',target:el.getAttribute('target')||'',src:el.currentSrc||el.getAttribute('src')||'',alt:el.getAttribute('alt')||'',st:{backgroundColor:cs.backgroundColor,borderColor:cs.borderTopColor,borderRadius:cs.borderTopLeftRadius,objectFit:cs.objectFit,filter:cs.filter,fontFamily:cs.fontFamily,fontSize:parseFloat(cs.fontSize),color:cs.color,fontWeight:cs.fontWeight,fontStyle:cs.fontStyle,textDecoration:cs.textDecorationLine,textAlign:cs.textAlign,letterSpacing:cs.letterSpacing,lineHeight:cs.lineHeight,href:el.getAttribute('href')}},'*')}
const EDITOR=new URLSearchParams(location.search).has('editor');let ORIG=null;
function markEdit(){const q=(sel,k)=>{const e=document.querySelector(sel);if(e)e.dataset.edit=k};q('.ps-announcement','announcement');q('.ps-header','menu');if(document.querySelector('.ps-home > [data-edit]:not([data-edit^="sec:"])'))return;
 const kids=[...document.querySelectorAll('.ps-home > *')].filter(e=>!e.matches('[data-edit^="sec:"]'));kids.forEach((e,i)=>{if(e.dataset.edit)return;if(e.matches('.ps-hero'))e.dataset.edit='hero';else if(e.querySelector('.ps-products')&&!e.matches('.psx-products'))e.dataset.edit='featured';else e.dataset.edit='orig:'+i});
 const f=document.querySelector('.ps-footer');if(f&&!f.dataset.edit)f.dataset.edit='orig:footer'}
function applyOrder(){const home=document.querySelector('.ps-home'),O=(SET.home||{}).order;if(!home||!O||!O.length)return;const kids=[...home.children].filter(e=>e.dataset.edit);const cur=kids.map(e=>e.dataset.edit);const fin=O.filter(k=>cur.includes(k));cur.forEach((k,i)=>{if(!fin.includes(k))fin.splice(Math.min(i,fin.length),0,k)});fin.forEach(k=>{const e=kids.find(x=>x.dataset.edit===k);if(e)home.appendChild(e)})}
function origName(e){if(e.matches('.ps-hero'))return 'Hero';if(e.matches('[data-edit^="sec:"]'))return 'Your section';if(e.matches('.ps-footer'))return 'Footer';if(e.matches('.ps-benefits'))return 'Benefits bar';const h=e.querySelector('h2,h3')||e.querySelector('.ps-kicker');if(!h)return 'Section';const t=(h.innerText||h.textContent).trim().replace(/\s+/g,' ');return (t.charAt(0)+t.slice(1).toLowerCase()).slice(0,40)}
function origList(){return [...document.querySelectorAll('.ps-home > [data-edit], [data-edit="orig:footer"]')].map(e=>({key:e.dataset.edit,label:origName(e)}))}
function previewApply(d){SET=d||{};const m=document.querySelector('main'),hd=document.querySelector('#shopify-section-header');m.innerHTML=ORIG.main;hd.innerHTML=ORIG.head;
 if(SET.announcement)document.querySelectorAll('.ps-announcement').forEach(a=>a.textContent=SET.announcement);applyTheme();applyMenu();applyContent();applySections();applyOrder();renderCustomPage();markEdit();editText();applyStyles();parent.postMessage({ps:'list',list:origList()},'*');if(window._sel)selEdit(window._sel);const T=window._tsel;if(T){const r=rootOf(T.key),e=r&&byPath(r,T.path);if(e)e.classList.add('ps-tsel')}}
function editText(){const r=document.querySelector('.ps-cp-body')||document.querySelector('main .ps-prose, main .ps-contact');if(!r||r.closest('.ps-home'))return;r.contentEditable='true';r.dataset.edit='pagetext';r.style.minHeight='120px';r.oninput=()=>parent.postMessage({ps:'pageHtml',html:r.innerHTML},'*')}
function selEdit(k){window._sel=k;document.querySelectorAll('[data-edit^="orig:"][contenteditable]').forEach(e=>{e.removeAttribute('contenteditable');e.oninput=null});
 const oe=k&&k.startsWith('orig:')?document.querySelector(`[data-edit="${k}"]`):null;if(oe&&!document.documentElement.classList.contains('ps-plain')){oe.contentEditable='true';oe.oninput=()=>parent.postMessage({ps:'origHtml',key:k,html:cleanHTML(oe)},'*');parent.postMessage({ps:'info',key:k,label:origName(oe),imgs:[...oe.querySelectorAll('img')].map(i=>i.getAttribute('src')),links:[...oe.querySelectorAll('a')].map(a=>({t:a.textContent.trim(),h:a.getAttribute('href')||''}))},'*')}document.querySelectorAll('[data-edit].ps-on').forEach(e=>e.classList.remove('ps-on'));const e=document.querySelector(`[data-edit="${k}"]`);if(e){e.classList.add('ps-on');const r=e.getBoundingClientRect();if(r.top<0||r.top>innerHeight-80)window.scrollTo({top:r.top+scrollY-10,behavior:'smooth'})}}
function cleanHTML(e){const c=e.cloneNode(true);c.querySelectorAll('.ps-on,.ps-tsel').forEach(x=>x.classList.remove('ps-on','ps-tsel'));c.querySelectorAll('[contenteditable]').forEach(x=>x.removeAttribute('contenteditable'));return c.innerHTML}
function initEditor(o){if(!EDITOR||!o)return;ORIG=o;
 document.documentElement.classList.add('ps-editing');document.head.insertAdjacentHTML('beforeend',`<style>[data-edit]{position:relative;cursor:pointer}#psBar span{background:#fff;color:#116dff;border-radius:16px;padding:6px 12px;box-shadow:0 2px 8px rgba(0,0,0,.2);cursor:pointer;white-space:nowrap}#psBar span:hover{background:#eef3ff}.ps-tsel{outline:2px solid #116dff!important;outline-offset:3px;background:rgba(17,109,255,.07)}.ps-plain .ps-tsel{outline:none!important;background:none}.ps-plain [data-edit]{outline:none!important;cursor:auto}.ps-plain [data-edit]::after{display:none!important}[data-edit]:hover{outline:2px dashed #116dff;outline-offset:-2px}[data-edit].ps-on{outline:3px solid #116dff!important;outline-offset:-3px}[data-edit]:hover::after,[data-edit].ps-on::after{content:attr(data-label);position:absolute;top:0;left:0;background:#116dff;color:#fff;font:600 12px/1 system-ui;padding:5px 8px;z-index:50;pointer-events:none}</style>`);
 const label=()=>document.querySelectorAll('[data-edit]').forEach(e=>{const k=e.dataset.edit;e.dataset.label=k.startsWith('orig:')?'✎ '+origName(e):({announcement:'Announcement bar',menu:'Menu',hero:'Hero',featured:'Featured products',pagetext:'Click and type to edit'})[k]||'Your section'});
 const mo=new MutationObserver(label);mo.observe(document.body,{childList:true,subtree:true});
 document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#psBar,#psMove,#psSize'))return;const t=e.target.closest('[data-edit]');e.preventDefault();e.stopPropagation();if(!t)return;if(t.dataset.edit!==window._sel){selEdit(t.dataset.edit);parent.postMessage({ps:'select',key:t.dataset.edit},'*')}const im=e.target.closest('img')||(e.target.matches('span,p,h1,h2,h3,b,small')?null:document.elementsFromPoint(e.clientX,e.clientY).find(x=>x.tagName==='IMG')),bt=e.target.closest('a,button'),te=e.target.closest(TXT);if(im&&t.contains(im))selText(t.dataset.edit,im,'image');else if(bt&&t.contains(bt)&&bt!==t)selText(t.dataset.edit,bt,'button');else if(te&&t.contains(te)&&te.innerText.trim())selText(t.dataset.edit,te,'text');else selText(null,null)},true);
 document.addEventListener('submit',e=>e.preventDefault(),true);
 addEventListener('message',e=>{const m=e.data||{};if(m.ps==='draft')previewApply(m.set);if(m.ps==='select')selEdit(m.key);if(m.ps==='plain'){['psMove','psSize','psBar'].forEach(i=>{const x=document.getElementById(i);if(x)x.style.display=m.on?'none':''});document.documentElement.classList.toggle('ps-plain',m.on);document.querySelectorAll('[contenteditable]').forEach(e=>e.contentEditable=m.on?'false':'true')}if(m.ps==='cmd'){const r=document.querySelector('[data-edit][contenteditable=true]');if(r){r.focus();document.execCommand(m.c,false,m.v);r.oninput&&r.oninput()}}
 if(m.ps==='attr'){const r=rootOf(m.key),el=r&&byPath(r,m.path);if(!el)return;setAttrs(el,m.attrs);if(m.key.startsWith('orig:'))parent.postMessage({ps:'origHtml',key:m.key,html:cleanHTML(r)},'*');if(m.key==='pagetext')parent.postMessage({ps:'pageHtml',html:r.innerHTML},'*');return}
 if(m.ps==='tstyle'){const r=rootOf(m.key),el=r&&byPath(r,m.path);if(!el)return;const c={...m.css};if(c._font&&window.PSX&&PSX.FONTS.includes(c._font))PSX.loadFonts([c._font]);delete c._font;Object.assign(el.style,c);if(m.href!=null&&el.tagName==='A')el.setAttribute('href',m.href);if(m.key.startsWith('orig:')||m.key==='pagetext'){const o=r;parent.postMessage(m.key==='pagetext'?{ps:'pageHtml',html:o.innerHTML}:{ps:'origHtml',key:m.key,html:cleanHTML(o)},'*')}return}
 if(m.ps==='setImg'||m.ps==='setLink'){const e=document.querySelector(`[data-edit="${m.key}"]`);if(!e)return;if(m.ps==='setImg'){const im=e.querySelectorAll('img')[m.i];if(im){im.removeAttribute('srcset');if(m.src)im.src=m.src;if(m.fit!=null)im.style.objectFit=m.fit?'contain':''}}else{const a=e.querySelectorAll('a')[m.i];if(a){if(m.text!=null)a.textContent=m.text;if(m.href!=null)a.setAttribute('href',m.href)}}parent.postMessage({ps:'origHtml',key:m.key,html:cleanHTML(e)},'*')}});
 markEdit();editText();applyStyles();label();parent.postMessage({ps:'ready',path:location.pathname,list:origList()},'*')}
document.addEventListener('DOMContentLoaded',async()=>{try{const c=JSON.parse(localStorage.ps_theme||'null');if(c){SET.theme=c;applyTheme()}}catch(e){}updateCount();const _m=document.querySelector('main'),_h=document.querySelector('#shopify-section-header');const _o=_m&&_h?{main:_m.innerHTML,head:_h.innerHTML}:null;await loadLive();syncCart();applyTheme();try{localStorage.ps_theme=JSON.stringify(SET.theme||null)}catch(e){}applyMenu();applyContent();applySections();applyOrder();renderCustomPage();if(!EDITOR)captureSource();if(!EDITOR)applyStyles();renderLiveProduct();initProduct();initCollection();initSearch();initCart();initCheckout();initEditor(_o);
 document.querySelectorAll('.ps-language button[lang="es"]').forEach(b=>b.onclick=e=>{e.preventDefault();const t=document.querySelector('.ps-toast')||document.body.appendChild(Object.assign(document.createElement('div'),{className:'ps-toast'}));t.textContent='Español — coming soon';t.style.display='block';setTimeout(()=>t.style.display='none',2200)});
});
})();
