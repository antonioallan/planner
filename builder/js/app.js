/* app.js — Planner Builder: projetos, renderização por dados e modo de edição */
let P=null,INDEX=[],EDIT=false,RECALC=[];
const S={get mural(){return P.mural}};            // usado pelo mural (lib.js)
const DEFAULT_THEME={accent:'#4A4036',sand:'#D9C8B0',bg:'#EFE8DC',paper:'#F7F3EC',ink:'#4A4036',bs:'bootstrap'};
const BS_THEMES={bootstrap:'Bootstrap · padrão',lux:'Lux · elegante',journal:'Journal · editorial',minty:'Minty · fresco',sketchy:'Sketchy · à mão',zephyr:'Zephyr · moderno'};
const PRESETS={'Areia':['#4A4036','#D9C8B0','#EFE8DC','#F7F3EC','#4A4036'],'Rosé':['#6B3B4A','#E8C4CB','#F6E9EA','#FFF7F7','#4A2A33'],'Sálvia':['#3E5446','#C5D3BF','#E6ECE2','#F6F9F4','#2D3D33'],'Grafite':['#2B2B33','#F2C9D0','#F4EEF0','#FFFFFF','#2B2B33'],'Azul névoa':['#34506B','#C3D3E3','#E3EAF1','#F6F9FC','#26394C']};
const STAT={'Concluída':'bg-success-subtle','Concluído':'bg-success-subtle','Pronto':'bg-success-subtle','Entregue':'bg-success-subtle','Fechado':'bg-success-subtle','Sim':'bg-success-subtle','Publicado':'bg-success-subtle','À venda':'bg-success-subtle','Em andamento':'bg-warning-subtle','Parcial':'bg-warning-subtle','Produzindo':'bg-warning-subtle','Em produção':'bg-warning-subtle','Orçado':'bg-info-subtle','Em contato':'bg-info-subtle','Pesquisando':'bg-info-subtle','Comprado':'bg-info-subtle','Agendado':'bg-info-subtle','Em criação':'bg-info-subtle','Não':'bg-danger-subtle','Esgotado':'bg-danger-subtle','Não iniciada':'bg-secondary-subtle','A fazer':'bg-secondary-subtle','Ideia':'bg-secondary-subtle'};
const ICONS='stars bullseye palette camera bricks cash-coin lightbulb calendar3 journal-check truck check2-square bag-heart shop tags box-seam graph-up people heart megaphone instagram geo-alt clipboard-data briefcase gem star house tools scissors gift trophy book cart credit-card wallet2 chat-heart clock flag list-task pencil rulers brush images film balloon globe'.split(' ');
const TYPES={
 text:{name:'Texto livre',icon:'textarea-t',desc:'Área para escrever anotações',mk:()=>({t:'text',id:uid(),label:'',rows:4})},
 info:{name:'Campos curtos',icon:'input-cursor-text',desc:'Lista de campos de uma linha',mk:()=>({t:'info',id:uid(),fields:['Campo 1','Campo 2']})},
 table:{name:'Tabela',icon:'table',desc:'Colunas de texto, valores, datas, listas e cálculos',mk:()=>({t:'table',id:uid(),cols:[col(uid(),'Item'),money(uid(),'Valor (R$)',{sum:true})],init:3,total:true})},
 check:{name:'Checklist',icon:'check2-square',desc:'Itens para marcar, com barra de progresso',mk:()=>({t:'check',id:uid(),items:['Item 1','Item 2','Item 3'],progress:true})},
 photos:{name:'Fotos',icon:'images',desc:'Mosaico de fotos com ampliação',mk:()=>({t:'photos',id:uid(),n:3,cols:3,h:200,label:''})},
 palette:{name:'Paleta de cores',icon:'palette',desc:'Cores que você escolhe',mk:()=>({t:'palette',id:uid(),colors:['#F7F3EC','#D9C8B0','#8C7B6A','#4A4036','#FFFFFF']})},
 repeat:{name:'Fichas repetíveis',icon:'files',desc:'Um modelo que você duplica (semanas, cenários, clientes…)',mk:()=>({t:'repeat',id:uid(),title:'Ficha',add:'Nova ficha',n:1,children:[{t:'text',id:uid(),label:'',rows:3}]})},
 summary:{name:'Cartões de resumo',icon:'speedometer2',desc:'Totais calculados a partir das tabelas',mk:()=>({t:'summary',id:uid(),cards:[]})},
 hint:{name:'Aviso / dica',icon:'info-circle',desc:'Caixa informativa',mk:()=>({t:'hint',x:'Escreva aqui uma orientação.'})},
 label:{name:'Subtítulo',icon:'type-h3',desc:'Um rótulo para separar partes',mk:()=>({t:'label',x:'Subtítulo'})}
};
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const ic=(n,c='')=>h('i',{class:'bi bi-'+n+(c?' '+c:'')});
function reid(o){if(Array.isArray(o))return o.map(reid);if(o&&typeof o==='object'){const c={};for(const k in o)c[k]=reid(o[k]);if(c.t&&c.id)c.id=uid();return c}return o}

/* ===== persistência ===== */
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(persist,300)}
async function persist(){if(!P)return;try{P.updated=Date.now();await kvSet('proj:'+P.id,P);const e=INDEX.find(x=>x.id===P.id);if(e){e.name=P.name;e.updated=P.updated}await kvSet('index',INDEX)}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(saveT);persist()}});
const recalc=()=>RECALC.forEach(f=>f());

/* ===== busca de tabelas / cálculos ===== */
const colIndex=(b,id)=>b.cols.findIndex(c=>c.id===id);
function val(b,r,ci,d=0){const c=b.cols[ci];if(!c)return 0;if(c.type==='calc'){if(d>3)return 0;const A=val(b,r,colIndex(b,c.a),d+1),B=val(b,r,colIndex(b,c.b),d+1);switch(c.op){case'add':return A+B;case'sub':return A-B;case'mul':return A*B;case'div':return B?A/B:0;case'margin':return A?(A-B)/A*100:0}return 0}return num(r[ci])}
const fmtOf=c=>c.fmt&&c.fmt!=='auto'?c.fmt:(c.type==='calc'?(c.op==='margin'?'pct':c.op==='div'?'num':'money'):c.type==='money'?'money':'num');
function fmtVal(c,v){const f=fmtOf(c);if(f==='money')return fmt(v);if(f==='pct')return fmt(v)+'%';return v.toLocaleString('pt-BR',{maximumFractionDigits:2})}
function allTables(){const out=[];for(const sec of P.sections)for(const card of sec.cards)for(const b of card.blocks)if(b.t==='table')out.push({sec,card,b});return out}
const tableLabel=x=>x.sec.title+' › '+(x.card.title||x.b.cols.slice(0,2).map(c=>c.h).join(', '));
function rowsOf(sec,b){const o=(P.data[sec.id]||{})[b.id];if(o)return o.rows;const init=Array.isArray(b.init)?b.init:[];return init.map(r=>b.cols.map((_,i)=>r[i]||''))}
function sumCol(tid,cid){const t=allTables().find(x=>x.b.id===tid);if(!t)return null;const ci=colIndex(t.b,cid);if(ci<0)return null;const c=t.b.cols[ci];return{v:rowsOf(t.sec,t.b).reduce((s,r)=>s+val(t.b,r,ci),0),c}}
function checkStats(){let t=0,d=0;for(const sec of P.sections)for(const card of sec.cards)for(const b of card.blocks)if(b.t==='check'){const a=(P.data[sec.id]||{})[b.id]||(b.items||[]).map(x=>({t:x,d:false}));t+=a.length;d+=a.filter(x=>x.d).length}return{t,d}}
function summaryValue(k){
 if(k.kind==='check'){const{t,d}=checkStats();return t?Math.round(d*100/t)+'%':'—'}
 const A=sumCol(k.table,k.col);if(!A)return'—';
 let v=A.v;if(k.kind==='diff'){const B=sumCol(k.table2,k.col2);if(!B)return'—';v-=B.v}
 const f=fmtOf(A.c);return f==='money'?'R$ '+fmt(v):fmtVal(A.c,v)}

/* ===== renderizadores de blocos ===== */
const R={
hint:b=>h('div',{class:'alert alert-light border d-flex gap-2 align-items-start py-2 mb-3'},ic('info-circle','mt-1'),h('div',{},b.x)),
label:b=>h('label',{class:'f'},b.x),
text(b,st){const t=h('textarea',{rows:b.rows||3,oninput:e=>{st[b.id]=e.target.value;save()}});t.value=st[b.id]||'';return b.label?h('div',{},h('label',{class:'f'},b.label),t):t},
info(b,st){const o=st[b.id]=st[b.id]||{};return h('div',{class:'row g-3'},b.fields.map(f=>h('div',{class:'col-md-6'},h('div',{class:'form-floating'},h('input',{type:'text',placeholder:f,value:o[f]||'',oninput:e=>{o[f]=e.target.value;save()}}),h('label',{},f)))))},
palette(b,st){const a=st[b.id]=st[b.id]||[];while(a.length<b.colors.length)a.push(b.colors[a.length]||'#cccccc');return h('div',{class:'swatches',style:`grid-template-columns:repeat(${Math.min(b.colors.length,5)},1fr)`},b.colors.map((_,i)=>{const c=a[i];const col=h('input',{type:'color',value:c});const hx=h('input',{type:'text',value:c});col.oninput=()=>{a[i]=hx.value=col.value;save()};hx.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(hx.value)){a[i]=col.value=hx.value;save()}};return h('div',{class:'sw'},col,hx)}))},
check(b,st){const arr=st[b.id]=st[b.id]||(b.items||[]).map(t=>({t,d:false}));const box=h('div',{class:'list-group mb-2'});const bar=b.progress?h('div',{},h('div',{class:'progress'},h('div',{class:'progress-bar',style:'width:0'})),h('div',{class:'hint'})):null;
 const prog=()=>{if(bar){const d=arr.filter(x=>x.d).length;bar.lastChild.textContent=`${d} de ${arr.length} concluídos`;bar.firstChild.firstChild.style.width=(arr.length?d*100/arr.length:0)+'%'}recalc()};
 const draw=()=>{box.innerHTML='';arr.forEach((it,i)=>{const row=h('div',{class:'list-group-item check'+(it.d?' done':'')},h('input',{type:'checkbox',checked:it.d,onchange:e=>{it.d=e.target.checked;row.classList.toggle('done',it.d);prog();save()}}),h('input',{type:'text',value:it.t,oninput:e=>{it.t=e.target.value;save()}}),h('button',{class:'btn btn-sm btn-outline-danger border-0 no-print',title:'Remover',onclick:()=>{arr.splice(i,1);draw();prog();save()}},ic('x-lg')));box.append(row)});box.append(h('div',{class:'list-group-item border-0 px-0 addrow'},h('button',{class:'small btn-outline-primary',onclick:()=>{arr.push({t:'',d:false});draw();save()}},ic('plus-lg','me-1'),'Item')))};
 draw();prog();return h('div',{},bar,box)},
photos(b,st){const arr=st[b.id]=st[b.id]||[];while(arr.length<b.n)arr.push({ref:'',cap:''});const grid=h('div',{class:'masonry',style:`column-count:${b.cols}`});
 const draw=()=>{grid.innerHTML='';arr.forEach((p,i)=>grid.append(slot(p,b,()=>{draw();save()},()=>{arr.splice(i,1);draw();save()},arr.length>1)))};draw();
 return h('div',{},grid,h('button',{class:'small addrow btn-outline-primary',style:'margin-top:8px',onclick:()=>{arr.push({ref:'',cap:''});draw();save()}},ic('plus-lg','me-1'),'Espaço para foto'))},
table(b,st){
 const o=st[b.id]=st[b.id]||{rows:(Array.isArray(b.init)?b.init:Array.from({length:b.init||0},()=>[])).map(r=>b.cols.map((_,i)=>r[i]||''))};
 o.rows.forEach(r=>{while(r.length<b.cols.length)r.push('')});
 const tbody=h('tbody'),tfoot=h('tfoot'),upd=[];
 const totals=()=>{tfoot.innerHTML='';if(!b.total)return;const tr=h('tr',{class:'tot'});b.cols.forEach((c,ci)=>tr.append(h('td',{},c.sum?fmtVal(c,o.rows.reduce((s,r)=>s+val(b,r,ci),0)):ci===0?'TOTAL':'')));tr.append(h('td',{class:'x'}));tfoot.append(tr)};
 const refresh=()=>{upd.forEach(f=>f());totals();recalc()};
 const draw=()=>{tbody.innerHTML='';upd.length=0;o.rows.forEach((r,ri)=>{const tr=h('tr');b.cols.forEach((c,ci)=>{
   if(c.type==='calc'){const td=h('td',{class:'calc'});const up=()=>{const v=val(b,r,ci);td.textContent=fmtVal(c,v);td.style.color=(c.op==='sub'&&v<0)?'#c0392b':(c.op==='sub'&&v>0)?'#3a7a3a':''};up();upd.push(up);tr.append(td);return}
   let inp;
   if(c.type==='select'){inp=h('select',{class:'form-select-sm '+(STAT[r[ci]]||''),onchange:e=>{r[ci]=e.target.value;e.target.className='form-select form-select-sm '+(STAT[r[ci]]||'');save();recalc()}},(c.opts&&c.opts.length?c.opts:['']).map(s=>h('option',{value:s},s||'—')));inp.value=r[ci]||''}
   else{const money=c.type==='money',numb=c.type==='number';inp=h('input',{type:c.type==='date'?'date':'text',value:r[ci]||'',class:'form-control-sm',inputmode:money||numb?'decimal':null,style:numb?'text-align:right':'',oninput:e=>{r[ci]=e.target.value;save();refresh()}});if(money)inp.onblur=()=>{if(r[ci]!==''){r[ci]=fmt(num(r[ci]));inp.value=r[ci];save();refresh()}}}
   tr.append(h('td',{style:c.w?`width:${c.w}px`:''},c.type==='money'?h('div',{class:'input-group input-group-sm'},h('span',{class:'input-group-text'},'R$'),inp):inp))});
   tr.append(h('td',{class:'x'},h('button',{class:'btn btn-sm btn-outline-danger border-0',title:'Remover linha',onclick:()=>{o.rows.splice(ri,1);draw();save()}},ic('x-lg'))));tbody.append(tr)});totals();recalc()};
 draw();
 return h('div',{},h('div',{class:'tablebox',style:'overflow-x:auto'},h('table',{},h('thead',{},h('tr',{},b.cols.map(c=>h('th',{},c.h)),h('th',{class:'x'}))),tbody,tfoot)),h('button',{class:'small addrow btn-outline-primary',onclick:()=>{o.rows.push(b.cols.map(()=>''));draw();save()}},ic('plus-lg','me-1'),'Linha'))},
summary(b){
 const n=Math.max(1,Math.min(b.cards.length,4));
 if(!b.cards.length)return h('div',{class:'alert alert-light border'},'Nenhum cartão de resumo. '+(EDIT?'Clique na engrenagem para criar.':''));
 const box=h('div',{class:'row g-3 mb-3'});const vs=b.cards.map(k=>{const v=h('div',{class:'v'});box.append(h('div',{class:'col-6 col-lg-'+(12/n)},h('div',{class:'card stat'},h('div',{class:'card-body'},h('div',{class:'ico'},ic(k.icon||'star')),h('div',{},h('small',{},k.label),v)))));return v});
 const calc=()=>b.cards.forEach((k,i)=>{vs[i].textContent=summaryValue(k)});calc();RECALC.push(calc);return box},
repeat(b,st,ctx){
 const arr=st[b.id]=st[b.id]||Array.from({length:b.n||1},()=>({}));const box=h('div');
 const draw=()=>{box.innerHTML='';arr.forEach((inst,i)=>{const title=h('input',{type:'text',value:inst._n||`${b.title} ${i+1}`,oninput:e=>{inst._n=e.target.value;save()}});
  box.append(h('div',{class:'card inst'},h('div',{class:'card-body'},h('div',{class:'ch'},title,h('button',{class:'small no-print btn-outline-danger',onclick:()=>{if(confirm('Remover esta ficha e o que está nela?')){arr.splice(i,1);draw();save()}}},ic('trash','me-1'),'Remover')),b.children.map((c,ci)=>blockWrap(ctx.sec,inst,b.children,ci,b)),EDIT?h('div',{class:'addbar'},h('button',{class:'btn btn-sm btn-outline-primary',onclick:()=>addBlock(b.children,ctx.sec,true)},ic('plus-lg','me-1'),'Adicionar bloco à ficha')):null)))});
  box.append(h('button',{class:'addrow btn-primary',onclick:()=>{arr.push({});draw();save()}},ic('plus-circle','me-2'),b.add))};
 draw();return box}
};

/* ===== páginas ===== */
const bw=(el,tb)=>h('div',{class:'bw'},tb,el);
function toolbar(arr,i,o){
 const mvb=(d,ic_,t)=>h('button',{class:'btn btn-sm btn-outline-secondary',title:t,onclick:()=>move(arr,i,d,o.after)},ic(ic_));
 return h('div',{class:'edit-tb'},o.tag?h('span',{class:'tag'},o.tag):null,
  h('button',{class:'btn btn-sm btn-outline-primary',title:'Editar',onclick:o.gear},ic('gear'),' Editar'),
  mvb(-1,'arrow-up','Subir'),mvb(1,'arrow-down','Descer'),
  h('button',{class:'btn btn-sm btn-outline-secondary',title:'Duplicar estrutura',onclick:()=>{arr.splice(i+1,0,reid(structuredClone(arr[i])));save();(o.after||renderPage)()}},ic('copy')),
  h('button',{class:'btn btn-sm btn-outline-danger',title:'Excluir',onclick:()=>{if(confirm('Excluir este item? O que foi preenchido nele será perdido.')){arr.splice(i,1);save();(o.after||renderPage)()}}},ic('trash')))}
function move(arr,i,d,after){const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];save();(after||renderPage)()}

function blockWrap(sec,st,arr,i,par){
 const b=arr[i];const el=R[b.t](b,st,{sec,par});
 if(!EDIT)return el;
 return bw(el,toolbar(arr,i,{tag:TYPES[b.t]?TYPES[b.t].name:b.t,gear:()=>configBlock(sec,arr,i,par)}));
}
function renderCard(sec,st,c,ci){
 const body=c.blocks.map((b,bi)=>blockWrap(sec,st,c.blocks,bi,null));
 const add=h('div',{class:'addbar'},h('button',{class:'btn btn-sm btn-outline-primary',onclick:()=>addBlock(c.blocks,sec)},ic('plus-lg','me-1'),'Adicionar bloco'));
 const tb=()=>toolbar(sec.cards,ci,{tag:c.bare?'Área sem moldura':'Cartão',gear:()=>configCard(sec,c)});
 if(c.bare)return h('div',{class:EDIT?'bw mb-3':''},EDIT?tb():null,body,add);
 return h('div',{class:'card section-card mb-4'},(c.title||EDIT)?h('div',{class:'card-header'},h('span',{},c.title||'(sem título)')):null,
  h('div',{class:'card-body'},EDIT?tb():null,body,add));
}
function buildPage(sec){
 const st=P.data[sec.id]=P.data[sec.id]||{};
 const kids=[h('h2',{},h('span',{class:'ic'},ic(sec.icon||'star')),sec.title,EDIT?h('button',{class:'btn btn-sm btn-outline-secondary ms-auto',onclick:()=>configSection(sec)},ic('gear','me-1'),'Seção'):null)];
 if(EDIT)kids.push(h('div',{class:'editbanner alert alert-warning align-items-center gap-2 py-2'},ic('pencil-square'),h('div',{class:'flex-grow-1'},'Modo de edição: use os botões de cada bloco para editar, mover, duplicar ou excluir.'),h('button',{class:'btn btn-sm btn-dark',onclick:()=>setEdit(false)},'Concluir edição')));
 sec.cards.forEach((c,ci)=>kids.push(renderCard(sec,st,c,ci)));
 if(EDIT)kids.push(h('div',{class:'addbar mb-4'},h('button',{class:'btn btn-outline-primary',onclick:()=>{sec.cards.push({title:'Novo cartão',blocks:[]});save();renderPage()}},ic('plus-square','me-2'),'Adicionar cartão')));
 if(sec.mural!==false)kids.push(mural(sec.id));
 return h('section',{class:'page on','data-s':sec.id},kids);
}
function renderPage(){
 const main=$('#main');RECALC=[];main.innerHTML='';
 if(!P){return renderWelcome()}
 const sec=P.sections.find(s=>s.id===P.current)||P.sections[0];
 if(!sec){main.append(h('div',{class:'alert alert-light border'},'Este projeto não tem seções. ',h('button',{class:'btn btn-sm btn-primary',onclick:addSection},'Criar seção')));return}
 P.current=sec.id;main.append(buildPage(sec));
}
function renderMenu(){
 const m=$('#menu');m.innerHTML='';if(!P)return;
 P.sections.forEach((s,i)=>m.append(h('a',{class:s.id===P.current?'on':'',onclick:()=>go(s.id)},ic(s.icon||'star'),h('span',{},s.title),h('em',{},String(i+1).padStart(2,'0')),
  h('span',{class:'mv'},h('button',{nobs:1,title:'Subir',onclick:e=>{e.stopPropagation();move(P.sections,i,-1,renderAll)}},ic('chevron-up')),h('button',{nobs:1,title:'Descer',onclick:e=>{e.stopPropagation();move(P.sections,i,1,renderAll)}},ic('chevron-down'))))));
 if(EDIT)m.append(h('a',{style:'opacity:.9',onclick:addSection},ic('plus-circle'),'Nova seção'));
}
function go(id){P.current=id;renderMenu();renderPage();scrollTo(0,0);save()}
function renderAll(){renderProjSel();renderMenu();renderPage()}
function setEdit(v){EDIT=v;$('#editSw').checked=v;document.body.classList.toggle('editing',v);renderMenu();renderPage()}
$('#editSw').onchange=e=>setEdit(e.target.checked);

/* ===== modal genérico ===== */
function modal(title,body,btns){
 $('#mdlTitle').textContent=title;const b=$('#mdlBody');b.innerHTML='';b.append(body);const f=$('#mdlFoot');f.innerHTML='';
 const inst=bootstrap.Modal.getOrCreateInstance($('#mdl'));
 btns.forEach(x=>f.append(h('button',{class:'btn '+(x.cls||'btn-outline-secondary')+(x.left?' me-auto':''),onclick:()=>{if(x.fn&&x.fn()===false)return;if(x.close!==false)inst.hide()}},x.label)));
 inst.show();return inst}
const CANCEL={label:'Cancelar'};
const fld=(l,i,t)=>h('div',{class:'mb-3'},h('label',{class:'form-label fw-semibold'},l),i,t?h('div',{class:'form-text'},t):null);
const selEl=(opts,v,fn)=>{const s=h('select',{onchange:fn?e=>fn(e.target.value):null},opts.map(([a,b])=>h('option',{value:a},b)));s.value=v;return s};
const done=()=>{save();renderAll()};
const doneP=()=>{save();renderPage()};

/* ===== seções ===== */
function addSection(){const s={id:uid(),title:'Nova seção',icon:'star',mural:true,cards:[{title:'Novo cartão',blocks:[]}]};P.sections.push(s);P.current=s.id;save();renderAll();configSection(s)}
function configSection(sec){
 const t=h('input',{type:'text',value:sec.title});let icon=sec.icon||'star';const grid=h('div',{class:'icongrid'});
 const dr=()=>{grid.innerHTML='';ICONS.forEach(n=>grid.append(h('button',{class:'btn btn-outline-secondary'+(n===icon?' on':''),nobs:0,title:n,onclick:()=>{icon=n;dr()}},ic(n))))};dr();
 const mu=h('input',{type:'checkbox',id:'mu',checked:sec.mural!==false});
 const body=h('div',{},fld('Nome da seção',t),fld('Ícone',grid),h('div',{class:'form-check'},mu,h('label',{class:'form-check-label',for:'mu'},'Mostrar o mural livre (fotos, adesivos e post-its) no fim da página')));
 modal('Editar seção',body,[
  {label:'Excluir',cls:'btn-outline-danger',left:true,fn:()=>{if(!confirm('Excluir a seção "'+sec.title+'" e tudo o que foi preenchido nela?'))return false;P.sections=P.sections.filter(s=>s!==sec);delete P.data[sec.id];delete P.mural[sec.id];P.current=(P.sections[0]||{}).id;done()}},
  {label:'Duplicar estrutura',fn:()=>{const c=reid(structuredClone(sec));c.id=uid();c.title=sec.title+' (cópia)';P.sections.splice(P.sections.indexOf(sec)+1,0,c);P.current=c.id;done()}},
  CANCEL,{label:'Salvar',cls:'btn-primary',fn:()=>{sec.title=t.value.trim()||sec.title;sec.icon=icon;sec.mural=mu.checked;done()}}]);
}
function configCard(sec,c){
 const t=h('input',{type:'text',value:c.title||''});const fr=h('input',{type:'checkbox',id:'fr',checked:!c.bare});
 modal('Editar cartão',h('div',{},fld('Título do cartão',t,'Pode ficar em branco.'),h('div',{class:'form-check'},fr,h('label',{class:'form-check-label',for:'fr'},'Mostrar dentro de um cartão com moldura'))),
  [CANCEL,{label:'Salvar',cls:'btn-primary',fn:()=>{c.title=t.value.trim();c.bare=!fr.checked;doneP()}}]);
}

/* ===== blocos: escolher tipo e configurar ===== */
function addBlock(arr,sec,inRepeat){
 const g=h('div',{class:'typegrid'});let inst;
 Object.entries(TYPES).filter(([k])=>!(inRepeat&&(k==='repeat'||k==='summary'))).forEach(([k,t])=>g.append(h('button',{class:'btn btn-outline-secondary',onclick:()=>{inst.hide();const b=t.mk();arr.push(b);save();renderPage();if(!['hint','label','text'].includes(k))configBlock(sec,arr,arr.length-1,inRepeat?findRepeat(sec,arr):null)}},ic(t.icon),h('div',{},h('b',{},t.name),h('small',{},t.desc)))));
 inst=modal('Adicionar bloco',g,[CANCEL]);
}
function findRepeat(sec,arr){for(const c of sec.cards)for(const b of c.blocks)if(b.t==='repeat'&&b.children===arr)return b;return null}
function lines(v){return v.split('\n').map(s=>s.trim()).filter(Boolean)}
function configBlock(sec,arr,i,par){
 const b=arr[i];const save_=fn=>({label:'Salvar',cls:'btn-primary',fn:()=>{const r=fn();if(r===false)return false;doneP()}});
 switch(b.t){
 case'text':{const l=h('input',{type:'text',value:b.label||''}),r=h('input',{type:'number',min:1,max:30,value:b.rows||4});
  return modal('Texto livre',h('div',{},fld('Rótulo (opcional)',l),fld('Altura (linhas)',r)),[CANCEL,save_(()=>{b.label=l.value.trim();b.rows=+r.value||4})])}
 case'hint':case'label':{const t=h('textarea',{rows:3});t.value=b.x||'';return modal(b.t==='hint'?'Aviso / dica':'Subtítulo',fld('Texto',t),[CANCEL,save_(()=>{b.x=t.value})])}
 case'info':{const t=h('textarea',{rows:6});t.value=b.fields.join('\n');return modal('Campos curtos',fld('Um campo por linha',t,'Renomear um campo mostra-o vazio; o texto antigo fica guardado com o nome antigo.'),[CANCEL,save_(()=>{const l=lines(t.value);if(!l.length)return false;b.fields=l})])}
 case'check':{const p=h('input',{type:'checkbox',id:'cp',checked:b.progress});return modal('Checklist',h('div',{},h('div',{class:'form-check'},p,h('label',{class:'form-check-label',for:'cp'},'Mostrar barra de progresso')),h('p',{class:'form-text mt-2'},'Os itens são adicionados, editados e removidos direto na página.')),[CANCEL,save_(()=>{b.progress=p.checked})])}
 case'photos':{const c=selEl([[1,'1 coluna'],[2,'2 colunas'],[3,'3 colunas'],[4,'4 colunas']],b.cols),n=h('input',{type:'number',min:1,max:40,value:b.n}),hh=h('input',{type:'number',min:100,max:700,value:b.h}),l=h('input',{type:'text',value:b.label||''});
  return modal('Fotos',h('div',{},fld('Colunas do mosaico',c),fld('Espaços iniciais',n),fld('Altura dos espaços vazios (px)',hh),fld('Texto do espaço vazio',l)),[CANCEL,save_(()=>{b.cols=+c.value;b.n=+n.value||1;b.h=+hh.value||200;b.label=l.value.trim()})])}
 case'palette':{const n=h('input',{type:'number',min:2,max:10,value:b.colors.length});return modal('Paleta de cores',fld('Quantidade de cores',n),[CANCEL,save_(()=>{const k=Math.max(2,Math.min(10,+n.value||5));while(b.colors.length<k)b.colors.push('#CCCCCC');b.colors.length=k})])}
 case'repeat':{const t=h('input',{type:'text',value:b.title}),a=h('input',{type:'text',value:b.add});return modal('Fichas repetíveis',h('div',{},fld('Nome de cada ficha',t,'Ex.: Semana, Cenário, Cliente.'),fld('Texto do botão de adicionar',a),h('p',{class:'form-text'},'Os blocos de dentro da ficha são editados na própria página, no modo de edição.')),[CANCEL,save_(()=>{b.title=t.value.trim()||'Ficha';b.add=a.value.trim()||'Nova ficha'})])}
 case'table':return configTable(sec,b,par);
 case'summary':return configSummary(sec,b);
 }
}
function configTable(sec,b,par){
 let cols=structuredClone(b.cols);const list=h('div');const tot=h('input',{type:'checkbox',id:'tt',checked:b.total});
 const numeric=c=>['number','money','calc'].includes(c.type);
 const OPS=[['sub','A − B (subtração)'],['add','A + B (soma)'],['mul','A × B (multiplicação)'],['div','A ÷ B (divisão)'],['margin','Margem % = (A − B) ÷ A']];
 const draw=()=>{list.innerHTML='';cols.forEach((c,ci)=>{
  const nm=h('input',{type:'text',value:c.h,placeholder:'Nome da coluna',oninput:e=>{c.h=e.target.value}});
  const ty=selEl([['text','Texto'],['number','Número'],['money','Dinheiro (R$)'],['date','Data'],['select','Lista de opções'],['calc','Cálculo']],c.type,v=>{c.type=v;if(v==='select'&&!c.opts)c.opts=['','Opção 1','Opção 2'];draw()});
  const btns=h('div',{class:'btn-group btn-group-sm'},h('button',{class:'btn btn-outline-secondary',title:'Mover para a esquerda',onclick:()=>{if(ci>0){[cols[ci],cols[ci-1]]=[cols[ci-1],cols[ci]];draw()}}},ic('arrow-up')),h('button',{class:'btn btn-outline-secondary',title:'Mover para a direita',onclick:()=>{if(ci<cols.length-1){[cols[ci],cols[ci+1]]=[cols[ci+1],cols[ci]];draw()}}},ic('arrow-down')),h('button',{class:'btn btn-outline-danger',title:'Remover coluna',onclick:()=>{if(cols.length>1){cols.splice(ci,1);draw()}}},ic('trash')));
  const sub=h('div',{class:'sub'});
  if(c.type==='select'){const o=h('input',{type:'text',value:(c.opts||[]).filter(Boolean).join(', '),placeholder:'Opções separadas por vírgula',oninput:e=>{c.opts=['',...e.target.value.split(',').map(s=>s.trim()).filter(Boolean)]}});o.style.gridColumn='1/-1';sub.append(o)}
  if(c.type==='calc'){const others=cols.filter(x=>x!==c&&numeric(x)).map(x=>[x.id,x.h||'(sem nome)']);if(!c.op)c.op='sub';if(!c.a&&others[0])c.a=others[0][0];if(!c.b&&others[1])c.b=others[1][0];
   sub.append(selEl(OPS,c.op,v=>{c.op=v;draw()}),selEl(others.length?others:[['','— crie colunas numéricas —']],c.a||'',v=>c.a=v),selEl(others.length?others:[['','—']],c.b||'',v=>c.b=v),selEl([['auto','Formato: automático'],['money','Formato: R$'],['num','Formato: número'],['pct','Formato: %']],c.fmt||'auto',v=>c.fmt=v));
   if(c.op==='margin')sub.append(h('div',{class:'form-text',style:'grid-column:1/-1'},'A = preço de venda, B = custo.'))}
  if(numeric(c)){const id='sm'+ci;const s=h('input',{type:'checkbox',id,checked:c.sum,onchange:e=>{c.sum=e.target.checked}});sub.append(h('div',{class:'form-check',style:'grid-column:1/-1'},s,h('label',{class:'form-check-label',for:id},'Somar esta coluna no total')))}
  list.append(h('div',{class:'colrow'},nm,ty,btns,sub.children.length?sub:null))})};
 draw();
 const body=h('div',{},h('p',{class:'form-text'},'Cada coluna pode ser texto, número, dinheiro, data, lista de opções ou um cálculo entre outras colunas.'),list,h('button',{class:'btn btn-sm btn-outline-primary mb-3',onclick:()=>{cols.push(col(uid(),'Nova coluna'));draw()}},ic('plus-lg','me-1'),'Adicionar coluna'),h('div',{class:'form-check'},tot,h('label',{class:'form-check-label',for:'tt'},'Mostrar linha de total')));
 return modal('Editar tabela',body,[CANCEL,{label:'Salvar',cls:'btn-primary',fn:()=>{
  if(cols.some(c=>!c.h.trim())){toast('Dê um nome a todas as colunas');return false}
  const old=b.cols;const map=cols.map(nc=>{const oi=old.findIndex(o=>o.id===nc.id);return nc.type==='calc'?-1:oi});
  const mig=rows=>rows.map(r=>map.map(oi=>oi>=0?(r[oi]||''):''));
  const stores=par?((P.data[sec.id]||{})[par.id]||[]):[P.data[sec.id]||{}];
  stores.forEach(s=>{if(s&&s[b.id]&&s[b.id].rows)s[b.id].rows=mig(s[b.id].rows)});
  if(Array.isArray(b.init))b.init=mig(b.init);
  b.cols=cols.map(c=>({...c,h:c.h.trim()}));b.total=tot.checked;doneP()}}]);
}
function configSummary(sec,b){
 let cards=structuredClone(b.cards);const list=h('div');const tabs=allTables();
 const numCols=tid=>{const t=tabs.find(x=>x.b.id===tid);return t?t.b.cols.filter(c=>['number','money','calc'].includes(c.type)).map(c=>[c.id,c.h]):[]};
 const tabOpts=tabs.map(x=>[x.b.id,tableLabel(x)]);
 const draw=()=>{list.innerHTML='';cards.forEach((k,ki)=>{
  const row=h('div',{class:'colrow'});
  const lb=h('input',{type:'text',value:k.label,placeholder:'Título do cartão',oninput:e=>k.label=e.target.value});
  const kd=selEl([['sum','Soma de uma coluna'],['diff','Diferença entre duas somas'],['check','% de checklists concluídos']],k.kind,v=>{k.kind=v;draw()});
  row.append(lb,kd,h('button',{class:'btn btn-sm btn-outline-danger',onclick:()=>{cards.splice(ki,1);draw()}},ic('trash')));
  const sub=h('div',{class:'sub'});
  sub.append(selEl(ICONS.map(n=>[n,n]),k.icon||'star',v=>k.icon=v));
  if(k.kind!=='check'){
   if(!k.table&&tabs[0]){k.table=tabs[0].b.id}
   const cs=numCols(k.table);if(!cs.find(c=>c[0]===k.col))k.col=(cs[0]||[''])[0];
   sub.append(selEl(tabOpts.length?tabOpts:[['','— nenhuma tabela —']],k.table||'',v=>{k.table=v;draw()}),selEl(cs.length?cs:[['','—']],k.col||'',v=>k.col=v));
   if(k.kind==='diff'){if(!k.table2&&tabs[0])k.table2=tabs[0].b.id;const cs2=numCols(k.table2);if(!cs2.find(c=>c[0]===k.col2))k.col2=(cs2[1]||cs2[0]||[''])[0];
    sub.append(h('div',{class:'form-text',style:'grid-column:1/-1'},'Resultado = soma acima − soma abaixo:'),selEl(tabOpts,k.table2||'',v=>{k.table2=v;draw()}),selEl(cs2.length?cs2:[['','—']],k.col2||'',v=>k.col2=v))}
  }else sub.append(h('div',{class:'form-text',style:'grid-column:2/-1'},'Considera todos os checklists do projeto.'));
  row.append(sub);list.append(row)})};
 draw();
 const body=h('div',{},list,h('button',{class:'btn btn-sm btn-outline-primary',onclick:()=>{cards.push({label:'Novo cartão',icon:'star',kind:'sum'});draw()}},ic('plus-lg','me-1'),'Adicionar cartão'));
 return modal('Cartões de resumo',body,[CANCEL,{label:'Salvar',cls:'btn-primary',fn:()=>{b.cards=cards;doneP()}}]);
}

/* ===== tema ===== */
function applyTheme(){if(!P)return;const t={...DEFAULT_THEME,...P.theme},r=document.documentElement.style;['accent','sand','bg','paper','ink'].forEach(k=>r.setProperty('--'+k,t[k]));r.setProperty('--muted',t.ink==='#4A4036'?'#8C7B6A':`color-mix(in srgb,${t.ink} 60%,#fff)`);
 $('#themeLink').href='../vendor/themes/'+t.bs+'.css';$$('[data-t]').forEach(i=>i.value=t[i.dataset.t]);$$('#themes button').forEach(b=>b.classList.toggle('on',b.dataset.k===t.bs))}
$$('[data-t]').forEach(i=>i.oninput=()=>{if(!P)return;P.theme[i.dataset.t]=i.value;applyTheme();save()});
for(const[k,n]of Object.entries(BS_THEMES))$('#themes').append(h('button',{'data-k':k,class:'btn btn-outline-secondary',onclick:()=>{if(!P)return;P.theme.bs=k;applyTheme();save()}},n));
for(const[n,c]of Object.entries(PRESETS))$('#presets').append(h('button',{class:'btn btn-sm btn-outline-secondary',onclick:()=>{if(!P)return;['accent','sand','bg','paper','ink'].forEach((k,i)=>P.theme[k]=c[i]);applyTheme();save()}},h('span',{style:`display:inline-block;width:12px;height:12px;border-radius:50%;background:${c[0]};margin-right:6px`}),n));
$('#btnTheme').onclick=()=>bootstrap.Offcanvas.getOrCreateInstance($('#panel')).toggle();
$('#btnReset').onclick=()=>{if(!P)return;P.theme={...DEFAULT_THEME};applyTheme();save()};
$('#btnPrint').onclick=()=>print();
$('#btnPrintAll').onclick=()=>{if(!P)return;const main=$('#main');RECALC=[];main.innerHTML='';P.sections.forEach(s=>main.append(buildPage(s)));window.addEventListener('afterprint',()=>renderPage(),{once:true});setTimeout(()=>print(),200)};

/* ===== projetos ===== */
function renderProjSel(){const s=$('#projSel');s.innerHTML='';INDEX.forEach(p=>s.append(h('option',{value:p.id},p.name)));if(P)s.value=P.id;s.onchange=()=>openProject(s.value);
 const m=$('#projMenu');m.innerHTML='';const it=(ico,t,fn,cls='')=>m.append(h('li',{},h('button',{nobs:1,class:'dropdown-item '+cls,onclick:fn},ic(ico,'me-2'),t)));
 const hr=()=>m.append(h('li',{},h('hr',{class:'dropdown-divider'})));
 it('plus-circle','Novo projeto…',newProjectModal);
 if(P){it('pencil','Renomear',renameProject);it('files','Duplicar',duplicateProject);it('bookmark-plus','Salvar como modelo…',saveAsTemplate);hr();it('download','Exportar projeto',exportProject)}
 it('upload','Importar projeto ou backup…',()=>{$('#jsonIn').value='';$('#jsonIn').click()});
 if(P){hr();it('trash','Excluir projeto',deleteProject,'text-danger')}}
async function userTemplates(){try{return(await kvGet('templates'))||[]}catch{return[]}}
async function tplPicker(){
 const ut=await userTemplates();const all=[...TEMPLATES.map(t=>({...t,user:false})),...ut.map(t=>({...t,user:true,sections:()=>structuredClone(t.sections)}))];
 let sel=all[0];const box=h('div');
 const draw=()=>{box.innerHTML='';all.forEach(t=>box.append(h('div',{class:'tplcard'+(t===sel?' on':''),onclick:()=>{sel=t;draw()}},ic(t.icon||'bookmark'),h('div',{class:'flex-grow-1'},h('b',{},t.name),h('small',{},t.desc||'')),t.user?h('button',{class:'btn btn-sm btn-outline-danger',title:'Excluir modelo',onclick:async e=>{e.stopPropagation();if(!confirm('Excluir o modelo "'+t.name+'"?'))return;await kvSet('templates',ut.filter(x=>x.id!==t.id));toast('Modelo excluído');newProjectModal()}},ic('trash')):null)))};
 draw();return{el:box,get:()=>sel}}
async function createProject(name,tpl){
 const sections=tpl.sections();P={id:uid(),name,tpl:tpl.id,theme:{...DEFAULT_THEME,...(tpl.theme||{})},sections,data:{},mural:{},current:sections[0]&&sections[0].id,updated:Date.now()};
 INDEX.push({id:P.id,name,updated:P.updated});await persist();try{await kvSet('last',P.id)}catch{}applyTheme();renderAll()}
async function newProjectModal(){
 const name=h('input',{type:'text',placeholder:'Ex.: Loja da Ana',value:''});const pk=await tplPicker();
 modal('Novo projeto',h('div',{},fld('Nome do projeto',name),h('label',{class:'form-label fw-semibold'},'Começar de qual modelo?'),pk.el),[CANCEL,{label:'Criar projeto',cls:'btn-primary',fn:()=>{const n=name.value.trim();if(!n){toast('Dê um nome ao projeto');return false}createProject(n,pk.get())}}]);
 setTimeout(()=>name.focus(),300)}
async function renderWelcome(){
 const main=$('#main');main.innerHTML='';const name=h('input',{type:'text',placeholder:'Ex.: Minha loja'});const pk=await tplPicker();
 main.append(h('div',{class:'page on'},h('h2',{},h('span',{class:'ic'},ic('tools')),'Bem-vindo ao Planner Builder'),
  h('div',{class:'card section-card mb-4'},h('div',{class:'card-header'},'Criar o primeiro projeto'),h('div',{class:'card-body'},h('p',{},'Cada projeto é um planner completo: você escolhe um modelo e depois edita seções, tabelas e campos do seu jeito. Tudo fica salvo neste navegador.'),fld('Nome do projeto',name),h('label',{class:'form-label fw-semibold'},'Modelo'),pk.el,
   h('div',{class:'d-flex gap-2 mt-3'},h('button',{class:'btn btn-primary',onclick:()=>{const n=name.value.trim();if(!n){toast('Dê um nome ao projeto');return}createProject(n,pk.get())}},ic('check2','me-1'),'Criar projeto'),h('button',{class:'btn btn-outline-secondary',onclick:()=>{$('#jsonIn').value='';$('#jsonIn').click()}},ic('upload','me-1'),'Importar projeto ou backup antigo'))))));
}
async function openProject(id){
 try{const p=await kvGet('proj:'+id);if(!p){toast('Projeto não encontrado');return}P=p;await kvSet('last',id)}catch(e){toast('Não consegui abrir o projeto')}
 P.data=P.data||{};P.mural=P.mural||{};applyTheme();renderAll()}
function renameProject(){const n=prompt('Novo nome do projeto:',P.name);if(n&&n.trim()){P.name=n.trim();persist();renderProjSel()}}
async function duplicateProject(){const n=prompt('Nome da cópia:',P.name+' (cópia)');if(!n)return;await persist();const c=await remapImages(structuredClone(P),null);c.id=uid();c.name=n.trim();c.updated=Date.now();P=c;INDEX.push({id:c.id,name:c.name,updated:c.updated});await persist();try{await kvSet('last',c.id)}catch{}applyTheme();renderAll();toast('Projeto duplicado')}
async function deleteProject(){
 if(!confirm('Excluir o projeto "'+P.name+'" e todas as suas fotos? Isso não pode ser desfeito. Dica: exporte antes, se quiser guardar uma cópia.'))return;
 const ids=[...new Set([...JSON.stringify(P).matchAll(/idb:([a-z0-9]+)/g)].map(m=>m[1]))];
 try{for(const i of ids)await imgDel(i);await idb('kv','readwrite',s=>s.delete('proj:'+P.id))}catch{}
 INDEX=INDEX.filter(x=>x.id!==P.id);try{await kvSet('index',INDEX)}catch{}
 P=null;if(INDEX.length)await openProject(INDEX[0].id);else{renderAll()}}
async function saveAsTemplate(){const n=prompt('Nome do modelo:',P.name);if(!n)return;const ut=await userTemplates();ut.push({id:'u'+uid(),name:n.trim(),desc:'Modelo salvo por você (estrutura sem dados)',icon:'bookmark',theme:P.theme,sections:structuredClone(P.sections)});try{await kvSet('templates',ut);toast('Modelo salvo. Ele aparece em "Novo projeto".')}catch{toast('Não consegui salvar o modelo')}}

/* ===== imagens: clonar/importar com novos ids ===== */
async function remapImages(obj,imgs){
 let json=JSON.stringify(obj);const ids=[...new Set([...json.matchAll(/idb:([a-z0-9]+)/g)].map(m=>m[1]))];
 for(const id of ids){let blob=null;try{blob=imgs?(imgs[id]?await(await fetch(imgs[id])).blob():null):await imgGet(id)}catch{}
  const nid=uid();if(blob){await imgPut(nid,blob);json=json.replace(new RegExp('idb:'+id+'(?![a-z0-9])','g'),'idb:'+nid)}}
 return JSON.parse(json)}
async function exportProject(){
 await persist();const imgs={};const ids=[...new Set([...JSON.stringify(P).matchAll(/idb:([a-z0-9]+)/g)].map(m=>m[1]))];
 for(const id of ids){const b=await imgGet(id);if(b)imgs[id]=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})}
 const blob=new Blob([JSON.stringify({v:2,kind:'planner-project',project:P,imgs})],{type:'application/json'});
 const slug=P.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'projeto';
 h('a',{href:URL.createObjectURL(blob),download:`planner-${slug}-${new Date().toISOString().slice(0,10)}.json`}).click();toast('Projeto exportado para a pasta de downloads')}
$('#jsonIn').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{const j=JSON.parse(await f.text());let p;
  if(j.kind==='planner-project'&&j.project){p=await remapImages(j.project,j.imgs||{});p.name=p.name+' (importado)'}
  else if(j.state&&j.state.data){ // backup do planner antigo (estúdio)
   const st=j.state;const t=TEMPLATES[0];const sections=t.sections();
   p=await remapImages({name:'Estúdio (importado)',tpl:'estudio',theme:{...DEFAULT_THEME,...(st.theme||{})},sections,data:st.data,mural:st.mural||{},current:st.current&&sections.find(s=>s.id===st.current)?st.current:sections[0].id},j.imgs||{})}
  else throw 0;
  p.id=uid();p.updated=Date.now();p.data=p.data||{};p.mural=p.mural||{};
  P=p;INDEX.push({id:p.id,name:p.name,updated:p.updated});await persist();try{await kvSet('last',p.id)}catch{}applyTheme();renderAll();toast('Importado com sucesso')
 }catch(err){toast('Arquivo inválido ou não reconhecido')}};

/* ===== início ===== */
(async()=>{
 try{INDEX=(await kvGet('index'))||[]}catch(e){toast('O navegador bloqueou o armazenamento: nada será salvo');INDEX=[]}
 let last=null;try{last=await kvGet('last')}catch{}
 if(INDEX.length)await openProject((INDEX.find(x=>x.id===last)||INDEX[0]).id);else{renderAll()}
})();
