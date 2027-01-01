// Ventana para registrar una venta.
import {avail,newId} from '../dominio/inventario.js';
import {change,estado} from '../estado.js';
import {$,esc,open,today} from './dom.js';
import {claseCat,frasco} from './frasco.js';

export function sellDlg(i){
  open(`<div class="cab ${claseCat(i.cat)}">${frasco(i.name)}<div><div class="sec-h">Vender ${esc(i.name)}</div><div class="tag">${esc(i.cat)}, ${esc(i.block||'Sin bloque')}</div></div></div>
  <label>Comprador</label><input id="fb" list="dlBuyers" placeholder="Nombre">
  <label for="fq">Cantidad (quedan ${avail(i)})</label><div class="paso"><button type="button" class="sec" id="qm" aria-label="Quitar una">−</button><input id="fq" type="number" inputmode="numeric" min="1" step="1" max="${avail(i)}" value="1"><button type="button" class="sec" id="qp" aria-label="Agregar una">+</button></div>
  <div class="row"><div><label>Precio (opcional)</label><input id="fp" type="number" min="0" step="any"></div><div><label>Fecha</label><input id="fd" type="date" value="${today()}"></div></div>
  <div id="fe" class="note err" role="alert"></div>
  <div class="row" style="margin-top:14px"><button class="sec" id="cx">Cancelar</button><button class="pri" id="ok">Guardar</button></div>`);
  $('cx').onclick=()=>$('dlg').close();
  const mover=d=>{$('fq').value=Math.min(Math.max((parseInt($('fq').value)||0)+d,1),avail(i))};
  $('qm').onclick=()=>mover(-1);$('qp').onclick=()=>mover(1);
  $('ok').onclick=()=>{
    const buyer=$('fb').value.trim(),qty=Number($('fq').value),price=$('fp').value;
    const cur=estado.items.find(x=>x.id===i.id),max=cur?avail(cur):0; // pudo cambiar desde otro dispositivo
    const fail=(f,t)=>{$('fe').textContent=t;$(f).focus()};
    if(!buyer)return fail('fb','Escribe el nombre del comprador.');
    if(max<1)return fail('fq','Este perfume ya no tiene unidades disponibles.');
    if(!Number.isInteger(qty)||qty<1||qty>max)return fail('fq','La cantidad debe ser un número entero entre 1 y '+max+'.');
    if(!$('fp').validity.valid)return fail('fp','El precio no es válido.');
    if(!$('fd').value)return fail('fd','Elige la fecha de la venta.');
    change({t:'sell',id:i.id,nom:i.name,sale:{sid:newId(),buyer,qty,price,date:$('fd').value}});$('dlg').close();
  };
}
