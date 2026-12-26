// Ventana para pegar una lista de perfumes.
import {newId,nuevoPerfume} from '../dominio/inventario.js';
import {planList} from '../dominio/listas.js';
import {change,estado} from '../estado.js';
import {$,esc,open} from './dom.js';

export function listaDlg(){
  open(`<div class="sec-h">Pegar lista de perfumes</div><div class="note">Una línea por perfume: cantidad, nombre y categoría, separados por coma o guion. Ejemplos:<br>3, Light Blue, Dama<br>2-CK One-Unisex<br>Si el perfume ya existe con el mismo nombre y categoría, se suman las unidades.</div>
  <label>Bloque de pedido (para perfumes nuevos)</label><input id="ib" list="dlBlocks" placeholder="Ej. Bloque 1">
  <div id="iw" hidden><label>Perfumes que ya existen en otro bloque</label><select id="ia"><option value="">Sumar al bloque donde ya están</option><option value="1">Crear en el bloque que escribí</option></select></div>
  <label>Lista</label><textarea id="it" rows="7"></textarea>
  <div id="ip" class="note" style="max-height:25vh;overflow:auto" aria-live="polite"></div>
  <div class="row" style="margin-top:14px"><button class="sec" id="cx">Cancelar</button><button class="pri" id="ok">Agregar</button></div>`);
  const preview=()=>{
    const {rows,bad}=planList($('it').value,$('ib').value.trim(),$('ia').value,estado.items);
    $('iw').hidden=!rows.some(g=>g.otro);
    $('ip').innerHTML=(rows.length?`<div><b>Total: ${rows.reduce((a,g)=>a+g.n,0)} piezas de ${rows.length} perfumes</b></div>`:'')
      +bad.map(x=>`<div style="color:var(--warn)">Corrige: ${esc(x.l)} (${esc(x.err)})</div>`).join('')
      +rows.map(g=>g.to?`<div>Suma ${g.n}: ${esc(g.to.name)} · ${esc(g.to.cat)} (${esc(g.to.block||'Sin bloque')}), de ${+g.to.qty||0} a ${(+g.to.qty||0)+g.n}</div>`
        :`<div>Nuevo: ${esc(g.name)} · ${esc(g.cat)}, ${g.n}</div>`).join('');
  };
  $('it').oninput=$('ib').oninput=$('ia').onchange=preview;
  $('cx').onclick=()=>$('dlg').close();
  $('ok').onclick=()=>{
    const b=$('ib').value.trim(),{rows,bad}=planList($('it').value,b,$('ia').value,estado.items);
    if(!rows.length){preview();$('it').focus();return}
    change(...rows.map(g=>g.to
      ?{t:'inc',id:g.to.id,nom:g.to.name,n:g.n,k:newId(),item:{name:g.to.name,cat:g.to.cat,block:g.to.block}}
      :{t:'add',item:nuevoPerfume({name:g.name,cat:g.cat,qty:g.n,block:b})}));
    if(bad.length){$('it').value=bad.map(x=>x.l).join('\n');preview();$('it').focus()} // deja solo las líneas por corregir
    else $('dlg').close();
  };
}
