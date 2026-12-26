// Pantalla principal: tarjetas de perfumes, compradores, bloques y búsqueda.
import {avail,sold} from '../dominio/inventario.js';
import {change,estado,suscribir} from '../estado.js';
import {$,esc,money} from './dom.js';

let block='all',tab='inv';
export const bloqueActual=()=>block==='all'?'':block;

function visible(){
  const q=$('q').value.trim().toLowerCase();
  return estado.items.filter(i=>(block==='all'||i.block===block)&&(!q||i.name.toLowerCase().includes(q)||(i.sales||[]).some(s=>s.buyer.toLowerCase().includes(q))))
    .sort((a,b)=>(a.block||'').localeCompare(b.block||'',undefined,{numeric:true})||a.name.localeCompare(b.name));
}
export function render(){
  const blocks=[...new Set(estado.items.map(i=>i.block).filter(Boolean))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  $('blocks').innerHTML=['all',...blocks].map(b=>`<button class="chip ${b===block?'on':''}" data-b="${esc(b)}">${b==='all'?'Todos los bloques':esc(b)}</button>`).join('');
  $('dlBlocks').innerHTML=blocks.map(b=>`<option value="${esc(b)}">`).join('');
  const buyers=[...new Set(estado.items.flatMap(i=>(i.sales||[]).map(s=>s.buyer)))];
  $('dlBuyers').innerHTML=buyers.map(b=>`<option value="${esc(b)}">`).join('');
  const vis=visible();
  const tot=vis.reduce((a,i)=>a+(+i.qty||0),0), ven=vis.reduce((a,i)=>a+sold(i),0);
  $('sTot').textContent=tot;$('sVen').textContent=ven;$('sDis').textContent=tot-ven;
  const L=$('list');
  $('add').disabled=$('imp').disabled=$('bak').disabled=!estado.loaded;
  if(!estado.loaded){L.innerHTML='<div class="empty">Cargando…</div>';return}
  if(!estado.items.length){L.innerHTML='<div class="empty">Aún no tienes perfumes. Toca “+ Perfume” o “Pegar lista” para empezar.</div>';return}
  if(!vis.length){L.innerHTML='<div class="empty">No hay perfumes que mostrar.</div>';return}
  if(tab==='inv'){
    L.innerHTML=vis.map(i=>{const a=avail(i);return `<div class="card">
      <div class="top"><div><div class="name">${esc(i.name)}</div><div class="tag">${esc(i.cat)}</div></div><span class="badge">${esc(i.block||'Sin bloque')}</span></div>
      <div class="qty ${a>0?'ok':'zero'}"><b>${a}</b> disponibles de ${+i.qty||0}</div>
      ${(i.sales||[]).map(s=>`<div class="sale"><span>${esc(s.buyer)} ×${+s.qty}${money(s.price)}<br><span class="tag">${esc(s.date||'')}</span></span><button data-del="${esc(i.id)}" data-sid="${esc(s.sid)}" title="Quitar venta">✕</button></div>`).join('')}
      <div class="row"><button class="pri" data-sell="${esc(i.id)}" ${a<1?'disabled':''}>Vender</button><button class="sec" data-edit="${esc(i.id)}">Editar</button></div></div>`}).join('');
  }else{
    const m={};
    // Si la búsqueda coincide con el perfume se muestran todos sus compradores; si no, solo los que coinciden.
    const q=$('q').value.trim().toLowerCase();
    vis.forEach(i=>(i.sales||[]).filter(s=>!q||i.name.toLowerCase().includes(q)||s.buyer.toLowerCase().includes(q)).forEach(s=>{(m[s.buyer]=m[s.buyer]||[]).push({n:i.name,b:i.block,...s})}));
    const names=Object.keys(m).sort((a,b)=>a.localeCompare(b));
    L.innerHTML=names.length?names.map(n=>`<div class="card"><div class="top"><div class="name">${esc(n)}</div><span class="badge">${m[n].reduce((a,s)=>a+(+s.qty||0),0)} pzas</span></div>
      ${m[n].map(s=>`<div class="sale"><span>${esc(s.n)} ×${+s.qty}${money(s.price)}<br><span class="tag">${esc(s.b||'')} · ${esc(s.date||'')}</span></span></div>`).join('')}</div>`).join('')
      :'<div class="empty">Aún no hay ventas registradas.</div>';
  }
}

// vender(perfume) y editar(perfume o null) abren las ventanas correspondientes.
export function iniciarInventario({vender,editar}){
  document.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.dataset.b!==undefined){block=t.dataset.b;render()}
    else if(t.dataset.t){tab=t.dataset.t;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===t));render()}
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
