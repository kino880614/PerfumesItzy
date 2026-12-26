// Repositorio local: lo único que lee y escribe en el almacenamiento del navegador.
const KEY='perfumes-inventario-v1';
const MFA_OK=KEY+'-mfa';
const memOps={}; // respaldo en memoria si localStorage no está disponible
const baseKey=id=>KEY+'-base-'+id;

// Cambios pendientes de subir.
export const opsKey=q=>KEY+'-ops-'+q;
export function readOps(q){
  if(memOps[q])return memOps[q];
  try{const r=JSON.parse(localStorage.getItem(opsKey(q))||'[]');return Array.isArray(r)?r:[]}catch(e){return []}
}
export function writeOps(ops,q){
  try{if(ops.length)localStorage.setItem(opsKey(q),JSON.stringify(ops));else localStorage.removeItem(opsKey(q));delete memOps[q]}
  catch(e){memOps[q]=ops}
}

// Copia del inventario para trabajar sin internet.
export function guardarCopia(id,datos){try{localStorage.setItem(baseKey(id),JSON.stringify(datos))}catch(e){}}
export function leerCopia(id){
  try{
    let c=localStorage.getItem(baseKey(id));
    if(!c&&localStorage.getItem(KEY+'-uid')===id)c=localStorage.getItem(KEY); // copia de la versión anterior
    return c?JSON.parse(c):null;
  }catch(e){return null}
}
// Al salir se borra la copia, pero no los cambios que falten por subir.
export function borrarCopias(){
  try{Object.keys(localStorage).filter(k=>k===KEY||k===KEY+'-uid'||k===MFA_OK||k.startsWith(KEY+'-base-')).forEach(k=>localStorage.removeItem(k))}catch(e){}
}

// Cuenta que ya entró con código en este dispositivo.
export const marcarCodigo=uid=>localStorage.setItem(MFA_OK,uid);
export const entroConCodigo=uid=>localStorage.getItem(MFA_OK)===uid;

// Identificación del dispositivo para la auditoría.
export function idDispositivo(){
  let d=localStorage.getItem(KEY+'-dev');
  if(!d){d=crypto.randomUUID?crypto.randomUUID():Date.now()+Math.random().toString(36).slice(2);localStorage.setItem(KEY+'-dev',d)}
  return d;
}
export const nombreDispositivo=()=>localStorage.getItem(KEY+'-devname');
export const guardarNombreDispositivo=n=>localStorage.setItem(KEY+'-devname',n);
export const accesoRegistrado=uid=>sessionStorage.getItem(KEY+'-lg')===uid;
export const marcarAcceso=uid=>sessionStorage.setItem(KEY+'-lg',uid);
