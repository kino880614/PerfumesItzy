// Ventana para copiar o restaurar un respaldo.
import {change,estado} from '../estado.js';
import {$,esc,open} from './dom.js';

export function respaldoDlg(){
  open(`<div class="sec-h">Respaldo</div><div class="note">Copia este texto y guárdalo (por ejemplo en tus notas). Para recuperar tus datos o pasarlos a otro celular, pega el texto aquí y toca Restaurar.</div>
  <textarea id="bt" rows="8">${esc(JSON.stringify(estado.items))}</textarea>
  <div class="row" style="margin-top:14px"><button class="sec" id="cp">Copiar</button><button class="pri" id="rs">Restaurar</button></div>
  <button class="sec" id="cx" style="width:100%;margin-top:8px">Cerrar</button>`);
  $('cx').onclick=()=>$('dlg').close();
  $('cp').onclick=()=>{$('bt').select();try{navigator.clipboard.writeText($('bt').value);$('cp').textContent='Copiado'}catch(e){document.execCommand&&document.execCommand('copy')}};
  $('rs').onclick=()=>{
    if(!$('rs').dataset.c){$('rs').dataset.c=1;$('rs').textContent='¿Seguro? Reemplaza todo';return}
    try{const r=JSON.parse($('bt').value);if(!Array.isArray(r)||r.some(x=>!x||!x.id||!x.name))throw 0;change({t:'replace',items:r});$('dlg').close()}
    catch(e){$('rs').textContent='Texto no válido'}
  };
}
