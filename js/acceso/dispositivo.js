// Nombre y ubicación del dispositivo, obligatorios para entrar y registrados en la auditoría.
import {accesoRegistrado,guardarNombreDispositivo,idDispositivo,marcarAcceso,nombreDispositivo} from '../datos/local.js';
import {registrarAcceso} from '../datos/nube.js';
import {$,open} from '../vistas/dom.js';

const askName=()=>new Promise(res=>{
  open(`<div class="sec-h">Registrar este dispositivo</div><div class="note">Para auditoría, la app guarda el nombre y tipo de dispositivo, tu correo, la fecha y tu ubicación cada vez que entras. La ubicación es obligatoria para usar la app.</div>
  <label>Nombre del dispositivo</label><input id="dn" placeholder="Ej. Celular de Ana">
  <div class="row" style="margin-top:14px"><button class="pri" id="ok">Continuar</button></div>`);
  $('dlg').oncancel=e=>e.preventDefault();
  $('ok').onclick=()=>{const v=$('dn').value.trim();if(!v){$('dn').focus();return}$('dlg').oncancel=null;$('dlg').close();res(v)};
});
const getPos=()=>new Promise(r=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>r({lat:p.coords.latitude,lng:p.coords.longitude,prec:Math.round(p.coords.accuracy)}),()=>r(null),{timeout:10000,maximumAge:60000}):r(null));
// activa() indica si sigue abierta la sesión que inició la verificación.
export async function verificarDispositivo(u,activa){
  let name=nombreDispositivo();
  if(!name){name=await askName();if(!activa())return;guardarNombreDispositivo(name)}
  for(;;){
    const pos=await getPos();
    if(!activa())return;
    if(pos){
      if(!accesoRegistrado(u.uid)){
        // Sin internet addDoc no termina; se espera un máximo para no bloquear la entrada.
        const reg=registrarAcceso({uid:u.uid,email:u.email,deviceId:idDispositivo(),deviceName:name,platform:navigator.platform||'',ua:navigator.userAgent,screen:screen.width+'x'+screen.height,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,lat:pos.lat,lng:pos.lng,prec:pos.prec}).then(()=>marcarAcceso(u.uid)).catch(()=>{});
        await Promise.race([reg,new Promise(r=>setTimeout(r,5000))]);
      }
      return;
    }
    await new Promise(res=>{
      open(`<div class="sec-h">Ubicación requerida</div><div class="note">Para usar la app debes permitir el acceso a tu ubicación. Actívala en los permisos del navegador o del sitio y toca Reintentar.</div>
      <div class="row" style="margin-top:14px"><button class="pri" id="rt">Reintentar</button></div>`);
      $('dlg').oncancel=e=>e.preventDefault();
      $('rt').onclick=()=>{$('dlg').oncancel=null;$('dlg').close();res()};
    });
  }
}
