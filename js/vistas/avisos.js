// Cambios que la nube no pudo aplicar: quedan a la vista hasta que se toque Entendido.
import {$,esc} from './dom.js';

let avisos=[];
function showAvisos(){
  const A=$('avisos');A.hidden=!avisos.length;
  A.innerHTML=avisos.length?`<div class="name">No se guardó. Revísalo y vuelve a hacerlo si hace falta:</div>${avisos.map(t=>`<div class="note err" style="margin:0">${esc(t)}</div>`).join('')}<button class="sec" id="av">Entendido</button>`:'';
  if(avisos.length)$('av').onclick=()=>{avisos=[];showAvisos()};
}
export function avisar(rej){
  avisos.push(...rej.map(({o,why})=>{
    const n=o.nom||'un perfume';
    const q=o.t==='sell'?`Venta a ${o.sale.buyer}: ${n} ×${o.sale.qty}`:o.t==='del'?`Eliminar ${n}`:o.t==='inc'?`Cantidad de ${n} (${o.n>0?'+':''}${o.n})`:`Cambios en ${n}`;
    return q+' — '+why+'.';
  }));
  showAvisos();
}
export const cuantosAvisos=()=>avisos.length;
export function limpiarAvisos(){avisos=[];showAvisos()}
