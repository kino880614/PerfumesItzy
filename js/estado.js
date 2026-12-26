// Estado único de la app. "base" es la última versión conocida de la nube y cada edición es un cambio
// pendiente que se conserva en el dispositivo hasta que la nube lo confirma. items = base + pendientes.
// Las vistas y la sincronización se suscriben aquí; el estado no las conoce (patrón Observador).
import {applyOps,newId,norm} from './dominio/inventario.js';
import {guardarCopia,readOps,writeOps} from './datos/local.js';

export const estado={items:[],loaded:false,base:null,
  uid:null,    // documento del inventario abierto
  opsId:null}; // inventario + cuenta: los pendientes de una persona no los sube otra que entre en el mismo equipo

const alRefrescar=[],alEditar=[];
export const suscribir=fn=>alRefrescar.push(fn);         // cambió lo que se ve
export const suscribirEdicion=fn=>alEditar.push(fn);     // hay cambios nuevos por subir

export const pendientes=()=>readOps(estado.opsId);
export function refresh(){
  estado.items=estado.loaded?applyOps(estado.base,pendientes()):[];
  alRefrescar.forEach(f=>f());
}
export function abrir(uid,cuenta){
  estado.uid=uid;estado.opsId=uid+'-'+cuenta;
  const viejos=readOps(uid); // pendientes de la versión anterior, que no se separaban por cuenta
  if(viejos.length){writeOps([...viejos,...pendientes()],estado.opsId);writeOps([],uid)}
}
export function cerrar(){
  Object.assign(estado,{uid:null,opsId:null,base:null,loaded:false});
  refresh();
}
export function setBase(datos){
  estado.base=norm(datos);estado.loaded=true;
  guardarCopia(estado.uid,estado.base);
  refresh();
}
// Registra cambios hechos por el usuario.
export function change(...ops){
  if(!estado.loaded)return;
  writeOps([...pendientes(),...ops.map(o=>({...o,op:newId()}))],estado.opsId);
  refresh();alEditar.forEach(f=>f());
}
