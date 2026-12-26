// Controla quién entra: el inventario solo se carga con una sesión completa. El servidor también lo exige.
import {onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {ADMIN_UID,INVENTARIO_ID,auth} from '../datos/firebase.js';
import {borrarCopias,entroConCodigo,leerCopia,marcarCodigo} from '../datos/local.js';
import {autorizada} from '../datos/nube.js';
import {abrir,cerrar,estado,setBase} from '../estado.js';
import {conectar,desconectar,subirPendientes} from '../sincronizacion.js';
import {cuantosAvisos,limpiarAvisos} from '../vistas/avisos.js';
import {$,closeDlg,open,setStatus} from '../vistas/dom.js';
import {verificarDispositivo} from './dispositivo.js';

let sesion=0,rechazada=false;
const pedirAcceso=async msg=>{
  const r=rechazada;rechazada=false;
  try{const m=await import('./ingreso.js');m.abrirAcceso(auth,msg,r?m.NO_AUTORIZADA:'')}
  catch(e){setStatus('No se pudo abrir el inicio de sesión. Revisa tu internet y vuelve a cargar la página.')}
};

// Cierra la sesión de una cuenta sin permiso; el ingreso se abre de nuevo con el mensaje.
async function rechazarSiNoAutorizada(u,activa){
  if(await autorizada(INVENTARIO_ID,u.uid,true)!==false||!activa())return false;
  rechazada=true;await signOut(auth);
  return true;
}

async function entrar(u,activa){
  if(await rechazarSiNoAutorizada(u,activa)||!activa())return;
  $('out').hidden=false;$('aud').hidden=u.uid!==ADMIN_UID;
  setStatus('Verificando ubicación…');
  await verificarDispositivo(u,activa);
  if(!activa())return;
  abrir(INVENTARIO_ID,u.uid);
  setStatus('Cargando…');
  const copia=leerCopia(INVENTARIO_ID);
  if(copia)try{setBase(copia)}catch(e){}
  conectar(()=>{if(activa())rechazarSiNoAutorizada(u,activa)});
}

async function alCambiarSesion(u){
  const n=++sesion,activa=()=>n===sesion;
  desconectar();closeDlg();limpiarAvisos();cerrar();
  $('out').hidden=true;$('aud').hidden=true;
  if(!u){borrarCopias();setStatus('Inicia sesión para ver el inventario.');return pedirAcceso()}
  setStatus('Verificando sesión…');
  let mfa;
  try{mfa=!!(await u.getIdTokenResult()).signInSecondFactor;if(mfa)marcarCodigo(u.uid)}
  // Sin internet se muestra la copia local solo si este dispositivo ya había entrado con código.
  catch(e){mfa=e.code==='auth/network-request-failed'&&entroConCodigo(u.uid)}
  if(!activa())return;
  if(mfa)return entrar(u,activa);
  setStatus('Inicia sesión para ver el inventario.');
  pedirAcceso('Entra con tu contraseña y tu código para ver el inventario.');
}

// Pide confirmar y, si hay cambios sin subir, intenta guardarlos antes de cerrar la sesión.
const outText=t=>{delete $('out').dataset.c;$('out').textContent=t||'Salir'};
async function salir(){
  const b=$('out');
  if(!b.dataset.c){b.dataset.c=1;b.textContent='¿Salir?';setTimeout(()=>{if(b.dataset.c)outText()},4000);return}
  const q=estado.opsId,antes=cuantosAvisos();
  let n;
  b.disabled=true;outText('Guardando…');
  try{n=await subirPendientes()}finally{b.disabled=false;outText()}
  if(estado.opsId!==q||cuantosAvisos()>antes)return; // hay algo que revisar antes de salir
  if(!n)return signOut(auth);
  if($('dlg').open)$('dlg').close();
  open(`<div class="sec-h">Hay ${n===1?'1 cambio':n+' cambios'} sin subir</div><div class="note">No se pudieron guardar en la nube. Si sales, se quedan en este equipo y se subirán cuando vuelvas a entrar aquí con tu misma cuenta. Los demás no los verán hasta entonces.</div>
  <div class="row" style="margin-top:14px"><button class="sec" id="sx">Salir así</button><button class="pri" id="cx">Quedarme</button></div>`);
  $('cx').onclick=()=>$('dlg').close();
  $('sx').onclick=()=>signOut(auth);
}

export function iniciarSesion(){
  $('out').onclick=salir;
  onAuthStateChanged(auth,alCambiarSesion);
}
