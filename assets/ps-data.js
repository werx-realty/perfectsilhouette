/* Perfect Silhouette data layer — shared by the storefront and /admin.
   Works in two modes:
   - "local": everything saved in this browser (preview until the database is connected)
   - "supabase": set window.PS_CONFIG = {url, key} in /assets/config.js and everything goes to the database. */
(function(){
const CFG = window.PS_CONFIG || {};
const LIVE = !!(CFG.url && CFG.key);
const LKEY = 'psdb_v1';
let sb = null;
async function client(){ if(sb) return sb; if(!window.supabase){ await new Promise((r,j)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';s.onload=r;s.onerror=j;document.head.appendChild(s)}) } sb = window.supabase.createClient(CFG.url, CFG.key); return sb; }

const DEFAULT_SETTINGS = {name:'Perfect Silhouette', email:'info@perfect-silhouette.com', phone:'661-404-7417', shipFlat:8, freeOver:100, currency:'USD', announcement:'Free shipping on orders over $100.',
  stores:[{id:'delano',name:'Delano',address:'816 11th Avenue, Delano, CA 93215',tax:0},{id:'bakersfield',name:'Bakersfield',address:'3699 Ming Avenue, Suite H, Bakersfield, CA 93309',tax:0}]};
/* inventory: product.stock = {storeId: [qty per variant]}. No stock object = not tracked (uses the in-stock switch). */
const qtyTotal=(p,i)=>Object.values(p.stock||{}).reduce((a,arr)=>a+(+(arr||[])[i]||0),0);
function norm(p){ if(p&&p.stock){ p.v.forEach((v,i)=>v[5]=qtyTotal(p,i)>0?1:0); } return p; }
function takeStock(p,vi,q,store){ if(!p||!p.stock) return; if(!store||!p.stock[store]){ store=Object.keys(p.stock).sort((a,b)=>((p.stock[b]||[])[vi]||0)-((p.stock[a]||[])[vi]||0))[0]; } if(!store) return; const arr=p.stock[store]=p.stock[store]||[]; arr[vi]=Math.max(0,(+arr[vi]||0)-q); norm(p); }

/* ---------- local store ---------- */
function seed(){
  const P = (window.PS_PRODUCTS||[]).map(p=>({...p, status:'active', desc:(window.PS_DESC||{})[p.h]||''}));
  const C = (window.PS_COLLECTIONS||[]).map(c=>({h:c.h, t:c.t, products:c.products||[]}));
  return {products:P, collections:C, orders:[], customers:[], discounts:[], settings:DEFAULT_SETTINGS};
}
function load(){ try{ const d=JSON.parse(localStorage.getItem(LKEY)); if(d&&d.products) return d; }catch(e){} const d=seed(); save(d); return d; }
function save(d){ try{ localStorage.setItem(LKEY, JSON.stringify(d)); }catch(e){ alert('Browser storage is full. Connect the database to save more.'); } }
const up = (arr,key,obj)=>{ const i=arr.findIndex(x=>x[key]===obj[key]); if(i>=0) arr[i]=obj; else arr.unshift(obj); };

/* ---------- supabase helpers (rows are {id, data jsonb}) ---------- */
async function sbList(table, order){ const c=await client(); let q=c.from(table).select('data'); if(order) q=q.order(order,{ascending:false}); const {data,error}=await q; if(error) throw error; return data.map(r=>r.data); }
async function sbSave(table, id, obj){ const c=await client(); const {error}=await c.from(table).upsert({id, data:obj, updated_at:new Date().toISOString()}); if(error) throw error; return obj; }
async function sbDel(table, id){ const c=await client(); const {error}=await c.from(table).delete().eq('id',id); if(error) throw error; }

const db = {
  live: LIVE,
  async listProducts(){ return (LIVE ? await sbList('products') : load().products).map(norm); },
  qtyTotal, norm,
  async saveProduct(p){ if(LIVE) return sbSave('products',p.h,p); const d=load(); up(d.products,'h',p); save(d); return p; },
  async deleteProduct(h){ if(LIVE) return sbDel('products',h); const d=load(); d.products=d.products.filter(x=>x.h!==h); save(d); },
  async listCollections(){ return LIVE ? sbList('collections') : load().collections; },
  async saveCollection(c){ if(LIVE) return sbSave('collections',c.h,c); const d=load(); up(d.collections,'h',c); save(d); return c; },
  async deleteCollection(h){ if(LIVE) return sbDel('collections',h); const d=load(); d.collections=d.collections.filter(x=>x.h!==h); save(d); },
  async listOrders(){ return LIVE ? sbList('orders','created_at') : load().orders; },
  async saveOrder(o){ if(LIVE) return sbSave('orders',o.id,o); const d=load(); up(d.orders,'id',o); save(d); return o; },
  async listCustomers(){ return LIVE ? sbList('customers') : load().customers; },
  async saveCustomer(c){ if(LIVE) return sbSave('customers',c.email,c); const d=load(); up(d.customers,'email',c); save(d); return c; },
  async listDiscounts(){ return LIVE ? sbList('discounts') : load().discounts; },
  async saveDiscount(x){ if(LIVE) return sbSave('discounts',x.code,x); const d=load(); up(d.discounts,'code',x); save(d); return x; },
  async deleteDiscount(code){ if(LIVE) return sbDel('discounts',code); const d=load(); d.discounts=d.discounts.filter(x=>x.code!==code); save(d); },
  async listPosts(){ return LIVE ? sbList('posts') : (load().posts||[]); },
  async savePost(x){ if(LIVE) return sbSave('posts',x.id,x); const d=load(); d.posts=d.posts||[]; up(d.posts,'id',x); save(d); return x; },
  async deletePost(id){ if(LIVE) return sbDel('posts',id); const d=load(); d.posts=(d.posts||[]).filter(x=>x.id!==id); save(d); },
  async published(force){ if(LIVE) return null; if(!force&&this._pub!==undefined) return this._pub; try{ const r=await fetch((window.PS_API||'')+'/api/site?t='+Date.now(),{cache:'no-store'}); this._pub=r.ok?await r.json():null; }catch(e){ this._pub=null; } return this._pub; },
  siteKey(ask){ let k=localStorage.getItem('ps_site_key'); if(!k&&ask){ k=prompt('Enter your site password to publish website changes live:'); if(k) localStorage.setItem('ps_site_key',k.trim()); } return k; },
  async publish(s){ const W=['announcement','home','sections','menu','pages','customPages','styles','attrs','theme']; const o={}; W.forEach(k=>{ if(s[k]!==undefined) o[k]=s[k]; }); for(let t=0;t<2;t++){ const k=this.siteKey(true); if(!k) throw new Error('Not published — no site password'); const r=await fetch((window.PS_API||'')+'/api/site',{method:'POST',headers:{'Content-Type':'application/json','x-site-key':k},body:JSON.stringify(o)}); if(r.status===401){ localStorage.removeItem('ps_site_key'); alert('Wrong site password — try again.'); continue; } if(!r.ok) throw new Error('Publish failed: '+(await r.text())); this._pub=o; return true; } throw new Error('Not published'); },
  async getSettings(){ if(LIVE){ const c=await client(); const {data}=await c.from('settings').select('data').eq('id','store').maybeSingle(); return {...DEFAULT_SETTINGS,...(data&&data.data||{})}; } const pub=await this.published(); return {...DEFAULT_SETTINGS,...load().settings,...(pub||{})}; },
  async saveSettings(s){ if(LIVE) return sbSave('settings','store',s); const d=load(); d.settings=s; save(d); if(window.PS_ADMIN){ try{ await this.publish(s); }catch(e){ alert(e.message+'\nYour changes are saved in this browser only.'); } } return s; },

  /* discount check used at checkout */
  async checkDiscount(code, subtotalCents){
    code=(code||'').trim().toUpperCase(); if(!code) return null;
    let list; if(LIVE){ const c=await client(); const {data,error}=await c.rpc('check_discount',{p_code:code}); if(error||!data) return {error:'Code not found'}; list=[data]; } else list=await db.listDiscounts();
    const x=list.find(d=>d.code===code); if(!x||!x.active) return {error:'Code not found'};
    if(x.ends && new Date(x.ends)<new Date()) return {error:'This code has expired'};
    if(x.min && subtotalCents < x.min*100) return {error:`Minimum order $${x.min}`};
    const off = x.type==='percent' ? Math.round(subtotalCents*x.value/100) : x.type==='shipping' ? 0 : Math.min(subtotalCents, Math.round(x.value*100));
    return {code, off, freeShip:x.type==='shipping', label:x.type==='percent'?x.value+'% off':x.type==='shipping'?'Free shipping':'$'+x.value+' off'};
  },
  /* place an order from the storefront */
  async createOrder(order){
    if(LIVE){ const c=await client(); const {data,error}=await c.rpc('place_order',{p_order:order}); if(error) throw error;
      try{ fetch('/api/notify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:data.id}),keepalive:true}); }catch(e){}
      return data; }
    const d=load(); order.number = 1001 + d.orders.length; d.orders.unshift(order);
    order.items.forEach(it=>takeStock(d.products.find(p=>p.h===it.h),it.vi,it.q,order.store));
    const em=(order.customer.email||'').toLowerCase(); if(!em){ save(d); return {id:order.id, number:order.number}; } const cu=d.customers.find(c=>c.email===em)||{email:em, first:order.customer.first, last:order.customer.last, phone:order.customer.phone, created:order.date, notes:''};
    cu.address=[order.customer.address1,order.customer.city,order.customer.state,order.customer.zip].filter(Boolean).join(', ');
    up(d.customers,'email',cu); save(d); return {id:order.id, number:order.number};
  },
  /* admin auth */
  async signIn(email,pw){ if(!LIVE) return {ok:true,local:true}; const c=await client(); const {error}=await c.auth.signInWithPassword({email,password:pw}); if(error) return {error:error.message}; return {ok:true}; },
  async signUp(email,pw){ const c=await client(); const {error}=await c.auth.signUp({email,password:pw}); return error?{error:error.message}:{ok:true}; },
  async session(){ if(!LIVE) return {local:true}; const c=await client(); const {data}=await c.auth.getSession(); return data.session; },
  async signOut(){ if(LIVE){ const c=await client(); await c.auth.signOut(); } },
  async listAdmins(){ if(!LIVE) return []; const c=await client(); const {data}=await c.from('admins').select('email'); return (data||[]).map(r=>r.email); },
  async addAdmin(email){ const c=await client(); const {error}=await c.from('admins').insert({email:email.toLowerCase()}); if(error) throw error; },
  async removeAdmin(email){ const c=await client(); const {error}=await c.from('admins').delete().eq('email',email); if(error) throw error; },
  async notifyStatus(){ try{ const r=await fetch('/api/notify'); return r.ok?await r.json():{sms:false,email:false,db:false}; }catch(e){ return {sms:false,email:false,db:false,offline:true}; } },
  async sendTest(){ if(!LIVE) return {error:'Connect the database first'}; const c=await client(); const {data}=await c.auth.getSession(); const r=await fetch('/api/notify',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(data.session&&data.session.access_token||'')},body:JSON.stringify({test:true})}); return r.json(); },
  async uploadImage(file){
    if(LIVE){ const c=await client(); const path=Date.now()+'-'+file.name.replace(/[^\w.-]/g,''); const {error}=await c.storage.from('products').upload(path,file); if(error) throw error; return c.storage.from('products').getPublicUrl(path).data.publicUrl; }
    const small=await new Promise(r=>{ const img=new Image(); img.onload=()=>{ const s=Math.min(1,1000/img.width); const cv=document.createElement('canvas'); cv.width=img.width*s; cv.height=img.height*s; cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); r(cv.toDataURL('image/jpeg',.8)); }; img.src=URL.createObjectURL(file); });
    if(window.PS_ADMIN){ try{ const k=this.siteKey(true); if(k){ const blob=await (await fetch(small)).blob(); const res=await fetch((window.PS_API||'')+'/api/upload?name='+encodeURIComponent((file.name||'img').replace(/\.[^.]+$/,'')+'.jpg'),{method:'POST',headers:{'Content-Type':'image/jpeg','x-site-key':k},body:blob}); if(res.ok) return (await res.json()).url; if(res.status===401) localStorage.removeItem('ps_site_key'); } }catch(e){} }
    return small;
  },
  resetLocal(){ localStorage.removeItem(LKEY); }
};
window.PSDB = db;
})();
