// Lleva los cambios pendientes a la nube y trae los de otros equipos.
import {applyOps} from './dominio/inventario.js';
import {opsKey,readOps,writeOps} from './datos/local.js';
import {actualizar,observar} from './datos/nube.js';
import {estado,pendientes,refresh,setBase,suscribirEdicion} from './estado.js';

let dejar=null,syncing=false,online=false;
let mostrar=()=>{},rechazar=()=>{};

function showStatus(){
  if(!estado.uid)return;
  const n=pendientes().length;
  if(n)mostrar(online&&navigator.onLine?'Guardando…':'Sin conexión: '+n+(n===1?' cambio pendiente. Se subirá':' cambios pendientes. Se subirán')+' al recuperar internet.');
  else if(online&&navigator.onLine)mostrar('Datos guardados en la nube ✓');
  else mostrar(estado.loaded?'Sin conexión: mostrando la última copia de este dispositivo.':'Sin conexión. Se necesita internet para cargar tu inventario.');
}

// Aplica los cambios pendientes sobre la versión más reciente de la nube, en una transacción.
async function sync(){
  if(syncing||!dejar)return;
  const u=estado.uid,q=estado.opsId,ops=readOps(q);
  showStatus();
  if(!ops.length||!navigator.onLine)return;
  syncing=true;let dead=false,timer,ok=false;
  try{
    const tx=actualizar(u,actuales=>{
      if(dead)throw new Error('timeout');
      const rej=[];
      return {datos:applyOps(actuales,ops,rej),rej};
    });
    const {datos,rej}=await Promise.race([tx,new Promise((_,no)=>{timer=setTimeout(()=>{dead=true;no(new Error('timeout'))},20000)})]);
    const done=new Set(ops.map(o=>o.op));
    writeOps(readOps(q).filter(o=>!done.has(o.op)),q);
    ok=true;
    if(estado.opsId===q){online=true;setBase(datos);showStatus();if(rej.length)rechazar(rej)}
  }catch(e){
    if(estado.opsId===q)mostrar(e.code==='permission-denied'?'La nube rechazó el guardado. Tus cambios siguen en este dispositivo.':'No se pudo guardar en línea. Tus cambios siguen en este dispositivo y se reintentará.');
  }finally{clearTimeout(timer);syncing=false}
  if(ok||estado.opsId!==q)return sync(); // cambios hechos mientras se guardaba
}

// Empieza a seguir el inventario abierto en el estado. alPerderPermiso se llama si la nube niega el acceso.
export function conectar(alPerderPermiso){
  desconectar();
  dejar=observar(estado.uid,({enLinea,datos})=>{
    online=enLinea;
    if(online)setBase(datos);
    showStatus();
    if(online)sync();
  },e=>{
    online=false;
    if(e.code==='permission-denied'){mostrar('La nube no permite el acceso.');alPerderPermiso()}
    else mostrar('No se pudo cargar de la nube: '+e.code);
  });
}
export function desconectar(){
  if(dejar)dejar();
  dejar=null;online=false;
}
// Intenta subir lo pendiente antes de salir. Devuelve cuántos cambios quedaron sin subir.
export async function subirPendientes(){
  const q=estado.opsId;
  if(!q)return 0;
  for(const fin=Date.now()+20000;readOps(q).length&&navigator.onLine&&Date.now()<fin;){
    if(syncing){await new Promise(r=>setTimeout(r,200));continue}
    const n=readOps(q).length;await sync();
    if(readOps(q).length>=n)break; // no se pudo guardar
  }
  return readOps(q).length;
}
// alEstado(texto) muestra la situación; alRechazar(lista) informa los cambios que la nube no pudo aplicar.
export function iniciarSincronizacion({alEstado,alRechazar}){
  mostrar=alEstado;rechazar=alRechazar;
  suscribirEdicion(sync);
  addEventListener('online',sync);
  addEventListener('offline',showStatus);
  addEventListener('storage',e=>{if(estado.loaded&&e.key===opsKey(estado.opsId))refresh()}); // otra pestaña
  setInterval(()=>{if(dejar&&pendientes().length)sync()},15000);
}
