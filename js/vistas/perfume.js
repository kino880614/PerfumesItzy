// Ventana para agregar o editar un perfume.
import {avail,newId,nuevoPerfume,plain,sameKey,sold} from '../dominio/inventario.js';
import {change,estado} from '../estado.js';
import {$,esc,open} from './dom.js';
import {categoriaActual} from './inventario.js';

export function editDlg(i){
  const n=!i; i=i||{name:'',cat:categoriaActual(),qty:1,block:''};
  open(`<div class="sec-h">${n?'Nuevo perfume':'Editar perfume'}</div>
  <label>Nombre</label><input id="fn" value="${esc(i.name)}">
  <div class="row"><div><label>Categoría</label><select id="fc">${['Dama','Caballero','Unisex'].map(c=>`<option ${c===i.cat?'selected':''}>${c}</option>`).join('')}</select></div>
  <div><label>${n?'Cantidad':'Cantidad total'}</label><input id="fq" type="number" min="${sold(i)||1}" step="1" value="${+i.qty}"></div></div>
  ${n?'':`<div class="note">Vendidas: ${sold(i)} · Disponibles: ${avail(i)}</div>`}
  <label>Bloque de pedido</label><input id="fk" list="dlBlocks" value="${esc(i.block)}" placeholder="Ej. Bloque 2">
  <div id="fe" class="note err" role="alert"></div>
  <div class="row" style="margin-top:14px">${n?'':'<button class="sec" id="rm">Eliminar</button>'}<button class="sec" id="cx">Cancelar</button><button class="pri" id="ok">Guardar</button></div>`);
  $('cx').onclick=()=>$('dlg').close();
  if(!n)$('rm').onclick=()=>{if($('rm').dataset.c){change({t:'del',id:i.id,nom:i.name,v:(i.sales||[]).length});$('dlg').close()}else{$('rm').dataset.c=1;$('rm').textContent='¿Seguro? Toca otra vez'}};
  $('ok').onclick=()=>{
    const fail=(f,t)=>{$('fe').textContent=t;$(f).focus()};
    const name=$('fn').value.trim(),qty=Number($('fq').value),cat=$('fc').value,bl=$('fk').value.trim();
    if(!name)return fail('fn','Escribe el nombre del perfume.');
    const cur=estado.items.find(x=>x.id===i.id)||i,dif=qty-(+i.qty||0); // cur pudo cambiar desde otro dispositivo
    if(n||dif){
      if($('fq').value===''||!Number.isInteger(qty)||qty<1)return fail('fq','La cantidad debe ser un número entero de 1 o más.');
      if(!n&&dif<0&&(+cur.qty||0)+dif<sold(cur))return fail('fq','Ya hay '+sold(cur)+' vendidas: la cantidad total no puede ser menor.');
    }
    if(n){
      const same=estado.items.find(x=>sameKey(x.name,x.cat)===sameKey(name,cat)&&plain(x.block)===plain(bl));
      if(same){
        const k=same.id+'|'+qty;
        if($('ok').dataset.c!==k){
          $('ok').dataset.c=k;$('ok').textContent='Sumar '+qty;
          return fail('ok',`${same.name} ya existe en ${same.block||'Sin bloque'} con ${+same.qty||0}. Toca “Sumar ${qty}” para dejarlo en ${(+same.qty||0)+qty}, o cambia el nombre o el bloque.`);
        }
        change({t:'inc',id:same.id,nom:same.name,n:qty,k:newId(),item:{name:same.name,cat:same.cat,block:same.block}});
      }else change({t:'add',item:nuevoPerfume({name,cat,qty,block:bl})});
    }else{
      // Solo se envía lo que cambió, para no pisar lo que otro dispositivo haya editado. La cantidad va como
      // diferencia: si dos equipos la cambian a la vez, se suman los dos cambios.
      const o={name,cat,block:bl},f={},ops=[];
      for(const k in o)if(o[k]!==(i[k]||''))f[k]=o[k];
      if(Object.keys(f).length)ops.push({t:'set',id:i.id,nom:i.name,f});
      if(dif)ops.push({t:'inc',id:i.id,nom:i.name,n:dif,k:newId()});
      if(ops.length)change(...ops);
    }
    $('dlg').close();
  };
}
