/* lib.js — trechos reaproveitados do planner atual */
/* ===== helpers ===== */
const $=(s,r=document)=>r.querySelector(s);
function h(tag,attrs={},...kids){const e=document.createElement(tag);attrs=attrs||{};attrs={...attrs};{const c=attrs.class||'';if(tag==='button'&&!/(^|\s)btn(\s|$)/.test(c)&&!attrs.nobs)attrs.class=(c.replace('small','')+' btn'+(/\bbtn-/.test(c)?'':' btn-outline-secondary')+(/small|del|rot/.test(c)?' btn-sm':'')).trim();else if(tag==='textarea')attrs.class=(c+' form-control').trim();else if(tag==='select')attrs.class=(c+' form-select').trim();else if(tag==='input'&&(!attrs.type||attrs.type==='text'||attrs.type==='date'))attrs.class=(c+' form-control').trim();else if(tag==='input'&&attrs.type==='checkbox')attrs.class=(c+' form-check-input').trim();else if(tag==='table')attrs.class=(c+' table table-borderless align-middle mb-0').trim()}for(const[k,v]of Object.entries(attrs)){if(k==='class')e.className=v;else if(k==='nobs')continue;else if(k==='style')e.style.cssText=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}for(const c of kids.flat(Infinity)){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(c))}return e}
const uid=()=>Math.random().toString(36).slice(2,10);
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2600)}

/* ===== IndexedDB ===== */
const DB=new Promise((res,rej)=>{const r=indexedDB.open('planner-builder',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('img')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
DB.catch(()=>{});
const idb=async(store,mode,fn)=>{const db=await DB;return new Promise((res,rej)=>{const tx=db.transaction(store,mode);const rq=fn(tx.objectStore(store));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error)})};
const kvGet=k=>idb('kv','readonly',s=>s.get(k)), kvSet=(k,v)=>idb('kv','readwrite',s=>s.put(v,k));
const imgPut=(id,b)=>idb('img','readwrite',s=>s.put(b,id)), imgGet=id=>idb('img','readonly',s=>s.get(id)), imgDel=id=>idb('img','readwrite',s=>s.delete(id));
const imgAll=async()=>{const db=await DB;return new Promise(res=>{const out=[];const c=db.transaction('img').objectStore('img').openCursor();c.onsuccess=()=>{const cur=c.result;if(cur){out.push([cur.key,cur.value]);cur.continue()}else res(out)}})};

const urlCache=new Map();
async function blobURL(id){if(urlCache.has(id))return urlCache.get(id);const b=await imgGet(id);if(!b)return null;const u=URL.createObjectURL(b);urlCache.set(id,u);return u}
async function setSrc(img,ref){if(!ref)return;if(ref.startsWith('idb:')){const u=await blobURL(ref.slice(4));if(u)img.src=u}else img.src=ref}
function shrink(file,max=1600){return new Promise(res=>{if(file.type==='image/gif'||file.type==='image/svg+xml')return res(file);const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height));const c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(u);res(b||file)},'image/jpeg',.88)};i.onerror=()=>res(file);i.src=u})}
async function storeFile(file){const b=await shrink(file);try{const id=uid();await imgPut(id,b);return'idb:'+id}catch(e){toast('Armazenamento indisponível: a foto não será salva ao fechar.');return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})}}
function pickFile(){return new Promise(res=>{const f=$('#fileIn');f.value='';f.onchange=()=>res(f.files[0]||null);f.click()})}
function askLink(){const u=prompt('Cole o endereço (link) da imagem:');if(!u)return null;if(!/^https?:\/\//i.test(u)&&!u.startsWith('data:')){toast('O link precisa começar com http:// ou https://');return null}return u}
const imgFrom=dt=>{for(const f of dt.files||[])if(f.type.startsWith('image/'))return f;for(const it of dt.items||[])if(it.type.startsWith('image/'))return it.getAsFile();return null};

/* ===== money ===== */
const num=v=>{const n=parseFloat(String(v||'').replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.'));return isNaN(n)?0:n};
const fmt=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});

function lightbox(ref,cap){const img=$('#lbImg');img.removeAttribute('src');setSrc(img,ref);$('#lbCap').textContent=cap||'';bootstrap.Modal.getOrCreateInstance($('#lb')).show()}
function slot(p,b,redraw,remove,canRemove){
 const el=h('div',{class:'slot'+(p.ref?' has':''),tabindex:0,style:p.ref?'':`height:${b.h}px`});
 const setRef=async f=>{if(!f)return;p.ref=await storeFile(f);redraw()};
 if(p.ref){const im=h('img',{alt:''});setSrc(im,p.ref);im.style.cursor='zoom-in';im.title='Clique para ampliar';im.onclick=()=>lightbox(p.ref,p.cap);im.onerror=()=>{toast('Não consegui carregar essa imagem (o site pode bloquear). Baixe e envie como arquivo.')};el.append(im,h('div',{class:'ov'},h('button',{class:'small btn-light',title:'Trocar',onclick:async()=>setRef(await pickFile())},h('i',{class:'bi bi-arrow-repeat'})),h('button',{class:'small btn-light',title:'Limpar',onclick:()=>{p.ref='';redraw()}},h('i',{class:'bi bi-eraser'})),canRemove?h('button',{class:'small btn-light',title:'Remover espaço',onclick:remove},h('i',{class:'bi bi-x-lg'})):null))}
 else el.append(h('div',{class:'ph',onclick:async e=>{if(e.target.tagName==='BUTTON')return;setRef(await pickFile())}},h('i',{class:'bi bi-image big'}),h('b',{},b.label||'Clique para enviar uma foto'),h('small',{},'ou arraste, ou cole (Ctrl+V)'),h('span',{},h('button',{class:'small',onclick:e=>{e.stopPropagation();const u=askLink();if(u){p.ref=u;redraw()}}},h('i',{class:'bi bi-link-45deg me-1'}),'usar link'),' ',canRemove?h('button',{class:'small',onclick:e=>{e.stopPropagation();remove()}},h('i',{class:'bi bi-trash'})):null)));
 el.addEventListener('dragover',e=>{e.preventDefault();el.classList.add('drag')});el.addEventListener('dragleave',()=>el.classList.remove('drag'));
 el.addEventListener('drop',e=>{e.preventDefault();el.classList.remove('drag');const f=imgFrom(e.dataTransfer);if(f)setRef(f);else{const u=e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain');if(/^https?:\/\//.test(u)){p.ref=u.trim();redraw()}}});
 el.addEventListener('paste',e=>{const f=imgFrom(e.clipboardData);if(f){e.preventDefault();setRef(f)}});
 return h('div',{},el,h('div',{class:'cap'},h('input',{type:'text',placeholder:'Legenda…',value:p.cap||'',oninput:e=>{p.cap=e.target.value;save()}})));
}

/* ===== mural (adesivos, fotos livres, post-its) ===== */
const EMOJIS='📷 🎞️ 💡 ✨ 🌿 🪴 🌸 🤍 💛 ⭐ 🖼️ 🪞 🛋️ 🕯️ 🎨 📐 🏗️ 🔨 🧱 🚪 🔑 💰 🧾 🛒 📅 ✅ ❗ ❤️ 🎉 🥂 🎀 📌 📎 ✂️ 🌞 ☁️ 🍃 🦋 🎈 🧸 📸 🎬 🔦 🪑 📦 🚚 🏷️ 💻 🖨️ 📝 🎯 🏆 🌟 💫 🌈 🌻 🍂 🕊️ 🔔 📣'.split(' ');
const NOTE_COLORS=['#FFF1A8','#FFD6E0','#CFEFD8','#CFE5FF','#E7D9FF','#FFE0B8'];
function mural(sid){
 const m=S.mural[sid]=S.mural[sid]||{h:460,items:[]};const area=h('div',{class:'mural',style:`height:${m.h}px`});
 const el=item=>{
  const d=h('div',{class:'mi '+item.type,style:`left:${item.x}px;top:${item.y}px;width:${item.w}px;height:${item.h}px;transform:rotate(${item.r||0}deg)`+(item.type==='note'?`;background:${item.color}`:'')});
  if(item.type==='photo'){const im=h('img');setSrc(im,item.ref);d.append(im);d.title='Clique duas vezes para ampliar';d.addEventListener('dblclick',e=>{if(!e.target.closest('[data-nodrag]'))lightbox(item.ref)})}
  if(item.type==='sticker'){d.textContent=item.c;d.style.fontSize=Math.min(item.w,item.h)*.82+'px'}
  if(item.type==='note'||item.type==='txt'){const t=h('textarea',{'data-nodrag':1,oninput:e=>{item.c=e.target.value;save()}});t.value=item.c||'';d.append(t)}
  d.append(h('button',{class:'del btn-danger','data-nodrag':1,title:'Apagar',nobs:0,onclick:()=>{m.items.splice(m.items.indexOf(item),1);d.remove();save()}},h('i',{class:'bi bi-x'})),h('button',{class:'rot btn-light','data-nodrag':1,title:'Girar',onclick:()=>{item.r=((item.r||0)+10)%360;d.style.transform=`rotate(${item.r}deg)`;save()}},h('i',{class:'bi bi-arrow-clockwise'})));
  const rs=h('div',{class:'rs','data-nodrag':1});d.append(rs);
  d.addEventListener('pointerdown',e=>{if(e.target.closest('[data-nodrag]'))return;e.preventDefault();d.setPointerCapture(e.pointerId);const sx=e.clientX-item.x,sy=e.clientY-item.y;area.append(d);m.items.push(m.items.splice(m.items.indexOf(item),1)[0]);
   const mv=ev=>{item.x=Math.max(-20,Math.min(area.clientWidth-30,ev.clientX-sx));item.y=Math.max(-20,Math.min(area.clientHeight-30,ev.clientY-sy));d.style.left=item.x+'px';d.style.top=item.y+'px'};const up=()=>{d.removeEventListener('pointermove',mv);d.removeEventListener('pointerup',up);save()};d.addEventListener('pointermove',mv);d.addEventListener('pointerup',up)});
  rs.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();rs.setPointerCapture(e.pointerId);const sx=e.clientX,sy=e.clientY,w0=item.w,h0=item.h;
   const mv=ev=>{item.w=Math.max(40,w0+ev.clientX-sx);item.h=Math.max(40,h0+ev.clientY-sy);d.style.width=item.w+'px';d.style.height=item.h+'px';if(item.type==='sticker')d.style.fontSize=Math.min(item.w,item.h)*.82+'px'};const up=()=>{rs.removeEventListener('pointermove',mv);rs.removeEventListener('pointerup',up);save()};rs.addEventListener('pointermove',mv);rs.addEventListener('pointerup',up)});
  area.append(d)};
 const add=o=>{const it={id:uid(),x:30+Math.random()*120,y:30+Math.random()*80,w:160,h:160,r:Math.round(Math.random()*8-4),...o};m.items.push(it);el(it);save()};
 const addPhoto=async f=>{if(f)add({type:'photo',ref:await storeFile(f),w:200,h:220})};
 const ib=(i,t)=>[h('i',{class:'bi bi-'+i+' me-1'}),t];
 const tools=h('div',{class:'mtools'},
  h('button',{onclick:async()=>addPhoto(await pickFile())},ib('camera','Foto')),
  h('button',{onclick:()=>{const u=askLink();if(u)add({type:'photo',ref:u,w:200,h:220})}},ib('link-45deg','Foto por link')),
  h('button',{onclick:e=>emojiPop(e.currentTarget,c=>add({type:'sticker',c,w:80,h:80}))},ib('emoji-smile','Adesivo')),
  h('button',{onclick:()=>add({type:'note',color:NOTE_COLORS[Math.floor(Math.random()*NOTE_COLORS.length)],c:'',w:170,h:150})},ib('sticky','Post-it')),
  h('button',{onclick:()=>add({type:'txt',c:'Texto',w:220,h:60})},ib('fonts','Texto')),
  h('button',{onclick:()=>{m.h+=200;area.style.height=m.h+'px';save()}},ib('arrows-expand','Aumentar área')));
 m.items.forEach(el);
 area.addEventListener('dragover',e=>e.preventDefault());area.addEventListener('drop',e=>{e.preventDefault();const f=imgFrom(e.dataTransfer);if(f)addPhoto(f)});
 area.tabIndex=0;area.addEventListener('paste',e=>{const f=imgFrom(e.clipboardData);if(f){e.preventDefault();addPhoto(f)}});
 return h('div',{class:'mural-wrap'},h('h4',{class:'mb-1'},h('i',{class:'bi bi-pin-angle me-2'}),'Mural livre'),h('p',{class:'hint'},'Solte fotos, adesivos e post-its. Arraste para mover, canto para redimensionar. Clique na área e use Ctrl+V para colar imagens.'),tools,area);
}
function emojiPop(anchor,cb){document.querySelectorAll('.pop').forEach(p=>p.remove());const r=anchor.getBoundingClientRect();
 const pop=h('div',{class:'pop',style:`left:${Math.min(r.left,innerWidth-350)}px;top:${Math.min(r.bottom+4,innerHeight-300)}px`},h('div',{class:'em'},EMOJIS.map(c=>h('button',{onclick:()=>{cb(c);pop.remove()}},c))),h('button',{class:'small mt-2',onclick:()=>{const c=prompt('Digite ou cole um emoji / símbolo:');if(c){cb(c);pop.remove()}}},'Outro…'));
 document.body.append(pop);setTimeout(()=>document.addEventListener('click',function f(e){if(!pop.contains(e.target)){pop.remove();document.removeEventListener('click',f)}}),0)}

