// Pantalla principal: tarjetas de perfumes, compradores, categorías y búsqueda.
import {avail,categoria,sold} from '../dominio/inventario.js';
import {change,estado,suscribir} from '../estado.js';
import {$,esc,money} from './dom.js';
import {claseCat,frasco} from './frasco.js';

const GRUPOS=['Dama','Caballero','Unisex','Otra']; // orden en pantalla; "Otra" solo aparece si hay datos sin categoría conocida
let grupo='all',tab='inv';
const abiertas=new Set(); // perfumes con sus ventas desplegadas
export const categoriaActual=()=>grupo==='all'||grupo==='Otra'?'Dama':grupo;

const buscado=()=>$('q').value.trim().toLowerCase();
const coincide=(i,q)=>!q||i.name.toLowerCase().includes(q)||(i.block||'').toLowerCase().includes(q);
function visible(){
  const q=buscado();
  return estado.items.filter(i=>(grupo==='all'||categoria(i)===grupo)&&(coincide(i,q)||(i.sales||[]).some(s=>s.buyer.toLowerCase().includes(q))))
    .sort((a,b)=>GRUPOS.indexOf(categoria(a))-GRUPOS.indexOf(categoria(b))||a.name.localeCompare(b.name)||(a.block||'').localeCompare(b.block||'',undefined,{numeric:true}));
}
export function render(){
  const blocks=[...new Set(estado.items.map(i=>i.block).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  const hayOtra=estado.items.some(i=>categoria(i)==='Otra');
  if(grupo==='Otra'&&!hayOtra)grupo='all';
  $('grupos').innerHTML=['all',...GRUPOS.filter(g=>g!=='Otra'||hayOtra)].map(g=>`<button class="chip ${g===grupo?'on':''}" data-g="${g}">${g==='all'?'Todos':g}</button>`).join('');
  $('dlBlocks').innerHTML=blocks.map(b=>`<option value="${esc(b)}">`).join('');
  const buyers=[...new Set(estado.items.flatMap(i=>(i.sales||[]).map(s=>s.buyer)))];
  $('dlBuyers').innerHTML=buyers.map(b=>`<option value="${esc(b)}">`).join('');
  const vis=visible();
  const tot=vis.reduce((a,i)=>a+(+i.qty||0),0), ven=vis.reduce((a,i)=>a+sold(i),0);
  $('sTot').textContent=tot;$('sVen').textContent=ven;$('sDis').textContent=tot-ven;
  const L=$('list');
  L.classList.toggle('compradores',tab==='buy');
  $('add').disabled=$('imp').disabled=$('bak').disabled=!estado.loaded;
  if(!estado.loaded){L.innerHTML='<div class="empty">Cargando…</div>';return}
  if(!estado.items.length){L.innerHTML='<div class="empty">Aún no tienes perfumes. Toca el botón + o “Pegar lista” para empezar.</div>';return}
  if(!vis.length){L.innerHTML='<div class="empty">No hay perfumes que mostrar.</div>';return}
  if(tab==='inv'){
    const q=buscado();
    const tarjeta=i=>{
      const a=avail(i),v=i.sales||[],n=v.reduce((t,s)=>t+(+s.qty||0),0);
      const ver=abiertas.has(i.id)||(q&&v.some(s=>s.buyer.toLowerCase().includes(q))); // se buscó a un comprador: se muestra su venta
      return `<article class="perfume ${claseCat(i.cat)}">
      <div class="vitrina">${frasco(i.name)}<button data-edit="${esc(i.id)}" aria-label="Editar ${esc(i.name)}" title="Editar"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/></svg></button></div>
      <div><h3>${esc(i.name)}</h3><div class="tag">${esc(i.block||'Sin bloque')}</div><div class="qty"><b>${a}</b> de ${+i.qty||0} disponibles</div></div>
      ${v.length?`<details data-id="${esc(i.id)}" ${ver?'open':''}><summary>${n===1?'1 vendido':n+' vendidos'}</summary>${v.map(s=>`<div class="sale"><span>${esc(s.buyer)} ×${+s.qty}${money(s.price)}<br><span class="tag">${esc(s.date||'')}</span></span><button data-del="${esc(i.id)}" data-sid="${esc(s.sid)}" title="Quitar venta" aria-label="Quitar venta a ${esc(s.buyer)}">✕</button></div>`).join('')}</details>`:''}
      ${a<1?'<div class="agotado">Agotado</div>':`<button class="pri" data-sell="${esc(i.id)}">Vender</button>`}</article>`};
    L.innerHTML=GRUPOS.map(g=>{
      const de=vis.filter(i=>categoria(i)===g);
      return de.length?`<h2 class="grupo">${g}<span>${de.reduce((a,i)=>a+avail(i),0)} de ${de.reduce((a,i)=>a+(+i.qty||0),0)} disponibles</span></h2>${de.map(tarjeta).join('')}`:'';
    }).join('');
  }else{
    const m={};
    // Si la búsqueda coincide con el perfume o su bloque se muestran todos sus compradores; si no, solo los que coinciden.
    const q=buscado();
    vis.forEach(i=>(i.sales||[]).filter(s=>coincide(i,q)||s.buyer.toLowerCase().includes(q)).forEach(s=>{(m[s.buyer]=m[s.buyer]||[]).push({n:i.name,b:i.block,...s})}));
    const names=Object.keys(m).sort((a,b)=>a.localeCompare(b));
    L.innerHTML=names.length?names.map(n=>`<div class="card"><div class="top"><div class="name">${esc(n)}</div><span class="badge">${m[n].reduce((a,s)=>a+(+s.qty||0),0)} pzas</span></div>
      ${m[n].map(s=>`<div class="sale"><span>${esc(s.n)} ×${+s.qty}${money(s.price)}<br><span class="tag">${esc(s.b||'')} · ${esc(s.date||'')}</span></span></div>`).join('')}</div>`).join('')
      :'<div class="empty">Aún no hay ventas registradas.</div>';
  }
}

// vender(perfume) y editar(perfume o null) abren las ventanas correspondientes.
export function iniciarInventario({vender,editar}){
  document.addEventListener('click',e=>{
    const d=e.target.closest('summary')?.parentElement;
    if(d){d.open?abiertas.delete(d.dataset.id):abiertas.add(d.dataset.id);return} // aún no cambia: se invierte después del clic
    const t=e.target.closest('button');if(!t)return;
    if(t.dataset.g){grupo=t.dataset.g;render()}
    else if(t.dataset.t){tab=t.dataset.t;document.querySelectorAll('.tab').forEach(x=>{x.classList.toggle('on',x===t);x===t?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current')});render()}
    else if(t.dataset.sell)vender(estado.items.find(i=>i.id===t.dataset.sell));
    else if(t.dataset.edit)editar(estado.items.find(i=>i.id===t.dataset.edit));
    else if(t.dataset.del){
      if(t.dataset.c)change({t:'unsell',id:t.dataset.del,sid:t.dataset.sid});
      else{t.dataset.c=1;t.textContent='¿Quitar?';setTimeout(()=>{delete t.dataset.c;t.textContent='✕'},4000)}
    }
  });
  $('add').onclick=()=>editar(null);
  $('q').oninput=render;
  suscribir(render);
  render();
}
