// Repositorio en la nube: lo único que lee y escribe en Firestore.
import {doc,getDocFromServer,onSnapshot,runTransaction,collection,addDoc,serverTimestamp,query,orderBy,limit,getDocs} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {fs} from './firebase.js';

const inventario=id=>doc(fs,'inventarios',id);
const lista=s=>s.exists()?s.data().datos:[];

// Avisa cada vez que cambia el inventario. Devuelve la función para dejar de escuchar.
export const observar=(id,alCambiar,alFallar)=>onSnapshot(inventario(id),{includeMetadataChanges:true},
  s=>alCambiar({enLinea:!s.metadata.fromCache,datos:lista(s)}),alFallar);

// Pregunta al servidor si la cuenta está autorizada: true, false o null si no se pudo saber (sin conexión).
// Con la sesión completa se prueba el inventario; antes de eso, un permiso que solo tienen las cuentas autorizadas.
export async function autorizada(id,cuenta,completa){
  if(!navigator.onLine)return null;
  const espera=new Promise(r=>setTimeout(()=>r(null),8000));
  const consulta=getDocFromServer(completa?inventario(id):doc(fs,'permiso',cuenta)).then(()=>true,e=>e.code==='permission-denied'?false:null);
  return Promise.race([consulta,espera]);
}

// Guarda en una transacción el resultado de aplicar(datos actuales), que devuelve {datos,...}.
export const actualizar=(id,aplicar)=>runTransaction(fs,async t=>{
  const r=aplicar(lista(await t.get(inventario(id))));
  t.set(inventario(id),{datos:r.datos});
  return r;
});

export const registrarAcceso=datos=>addDoc(collection(fs,'accesos'),{...datos,fecha:serverTimestamp()});
export const ultimosAccesos=async()=>(await getDocs(query(collection(fs,'accesos'),orderBy('fecha','desc'),limit(50)))).docs.map(d=>d.data());
