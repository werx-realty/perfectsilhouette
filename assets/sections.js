/* Homepage builder sections — shared by the storefront and the admin preview */
(function(){
const FONTS=['Playfair Display','Cormorant Garamond','Libre Baskerville','Lora','Merriweather','DM Serif Display','Abril Fatface','Bodoni Moda','Cinzel','Prata','Italiana','Marcellus','Cormorant','Gloock','Montserrat','Poppins','Inter','Raleway','Lato','Open Sans','Nunito','Josefin Sans','Work Sans','Jost','Oswald','Bebas Neue','Anton','Archivo Black','Space Grotesk','Syne','Unbounded','Righteous','Great Vibes','Dancing Script','Pacifico','Allura','Satisfy','Parisienne','Caveat','Permanent Marker'];
const SYS={'Default':'','Georgia':'Georgia,"Times New Roman",serif','Helvetica':'"Helvetica Neue",Helvetica,Arial,sans-serif'};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const IMG=(u,w)=>!u?'':/^(https?:|data:)/.test(u)?u:(u.startsWith('F/')?'https://cdn.shopify.com/s/files/1/0546/0964/1651/files/'+u.slice(2):'https://cdn.shopify.com/s/files/'+u)+(w?'?width='+w:'');
const fam=f=>!f||f==='Default'?'':SYS[f]||`"${f}",serif`;
const st=o=>Object.entries(o).filter(([k,v])=>v).map(([k,v])=>`${k}:${v}`).join(';');
function fontsUsed(list){const s=new Set();(list||[]).forEach(x=>{[x.titleFont,x.textFont].forEach(f=>{if(f&&FONTS.includes(f))s.add(f)})});return [...s]}
function fontsLink(list){if(!list.length)return '';return 'https://fonts.googleapis.com/css2?'+list.map(f=>'family='+f.replace(/ /g,'+')+':wght@400;600;700').join('&')+'&display=swap'}
function loadFonts(list){const href=fontsLink(list);if(!href)return;if(document.querySelector(`link[href="${href}"]`))return;const l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l)}
function render(x,ctx){ctx=ctx||{};
 const T=st({'font-family':fam(x.titleFont),color:x.titleColor}),P=st({'font-family':fam(x.textFont),color:x.textColor});
 const B=(t,l)=>t?`<a class="ps-button" href="${esc(l||'#')}" style="${st({background:x.btnBg,'border-color':x.btnBg,color:x.btnColor,'font-family':fam(x.textFont)})}">${esc(t)}</a>`:'';
 if(x.type==='hero')return `<section class="psx psx-hero ${x.align==='center'?'center':''} ${x.shade?'shade':''} ${x.fit?'fit':''}" style="${st({background:x.bg})}">${x.img?`<img class="bg" src="${IMG(x.img,1800)}" alt="">`:''}<div class="in">${x.kicker?`<p class="ps-kicker" style="${P}">${esc(x.kicker)}</p>`:''}<h2 style="${T}">${esc(x.title||'').replace(/\n/g,'<br>')}</h2>${x.text?`<p style="${P}">${esc(x.text)}</p>`:''}${B(x.btn,x.link)}</div></section>`;
 if(x.type==='banner')return `<a class="psx psx-banner" href="${esc(x.link||'#')}" style="${st({background:x.bg||'#25251f',color:x.textColor||x.color||'#fff','font-family':fam(x.textFont)})}">${esc(x.text||'')}</a>`;
 if(x.type==='cta')return `<section class="psx"><div class="psx-cta" style="${st({background:x.bg||'#f6f3eb',color:x.textColor||x.color||'#25251f'})}"><h2 style="${T}">${esc(x.title||'')}</h2>${x.text?`<p style="${P}">${esc(x.text)}</p>`:''}${B(x.btn,x.link)}</div></section>`;
 if(x.type==='collage'){const it=(x.items||[]).filter(i=>i.img);return `<section class="psx psx-collage" style="${st({background:x.bg,padding:x.bg?'30px 20px':''})}">${x.title?`<h2 class="t" style="${T}">${esc(x.title)}</h2>`:''}<div class="g n${it.length}" style="--n:${it.length}">${it.map(i=>`<a class="${i.fit?'fit':''}" href="${esc(i.link||'#')}"><img src="${IMG(i.img,900)}" alt="${esc(i.label||'')}" loading="lazy">${i.label?`<span style="${P}">${esc(i.label)}</span>`:''}</a>`).join('')}</div></section>`}
 if(x.type==='products'){const BY=ctx.BY||{},card=ctx.card;const L=(x.products||[]).map(h=>BY[h]).filter(Boolean);
  const c=card||(p=>`<article class="ps-card"><a href="/products/${p.h}"><div class="ps-card-photo"><img src="${IMG(p.i[0],600)}"></div><h3>${esc(p.t)}</h3><p>$${(+p.v[0][3]).toFixed(2)}</p></a></article>`);
  return `<section class="psx psx-products" style="${st({background:x.bg,padding:x.bg?'30px 20px':''})}">${x.title?`<h2 class="t" style="${T}">${esc(x.title)}</h2>`:''}<div class="ps-products">${L.map(c).join('')}</div>${x.btn?`<div class="more">${B(x.btn,x.link)}</div>`:''}</section>`}
 return '';}
window.PSX={FONTS,SYS,render,fontsUsed,fontsLink,loadFonts,IMG};
})();
