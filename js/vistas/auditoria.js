// Ventana con los últimos accesos (solo administrador).
import {ultimosAccesos} from '../datos/nube.js';
import {$,esc,open} from './dom.js';

export async function auditoriaDlg(){
  open(`<div class="sec-h">Auditoría de accesos</div><div id="al" class="note">Cargando…</div><button class="sec" id="cx" style="width:100%;margin-top:8px">Cerrar</button>`);
  $('cx').onclick=()=>$('dlg').close();
  try{
    const s=await ultimosAccesos();
    $('al').innerHTML=s.length?'<div style="max-height:60vh;overflow:auto">'+s.map(x=>{
      const f=x.fecha?x.fecha.toDate().toLocaleString('es-MX'):'';
      const m=x.lat!=null?`<a href="https://www.google.com/maps?q=${+x.lat},${+x.lng}" target="_blank" rel="noopener">${(+x.lat).toFixed(4)}, ${(+x.lng).toFixed(4)}</a> (±${+x.prec} m)`:'sin ubicación';
      return `<div class="sale" style="display:block"><b>${esc(x.deviceName)}</b> · ${esc(x.email)}<br><span class="tag">${esc(f)} · ${m}<br>${esc(x.platform)} · ${esc(x.screen)} · ID ${esc(String(x.deviceId).slice(0,8))}</span></div>`}).join('')+'</div>':'Sin registros.';
  }catch(e){$('al').textContent='No se pudo cargar: '+e.code}
}
