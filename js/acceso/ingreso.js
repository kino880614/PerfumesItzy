// Ventana de ingreso. Solo guía a la persona: la protección real está en el servidor.
import {signInWithEmailAndPassword,signOut,multiFactor,getMultiFactorResolver,TotpMultiFactorGenerator,sendEmailVerification} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {INVENTARIO_ID} from '../datos/firebase.js';
import {autorizada} from '../datos/nube.js';
import {esc} from '../vistas/dom.js';

const APP='Inventario de perfumes';
export const NO_AUTORIZADA='Lo siento, no puedes ingresar.';
const aviso=t=>Object.assign(new Error(t),{aviso:true});
const errMsg=e=>e.aviso?e.message:({
  'auth/invalid-credential':'Correo o contraseña incorrectos.',
  'auth/invalid-email':'Escribe un correo válido.',
  'auth/missing-password':'Escribe tu contraseña.',
  'auth/invalid-verification-code':'Código incorrecto. Escribe el que aparece ahora en la app.',
  'auth/too-many-requests':'Demasiados intentos. Espera unos minutos.',
  'auth/network-request-failed':'Sin conexión. Revisa tu internet.',
  'auth/user-disabled':NO_AUTORIZADA
}[e.code]||(console.error(e.code||e),'No se pudo completar. Inténtalo otra vez o avisa al administrador.'));
const REINTENTABLE=['auth/invalid-verification-code','auth/network-request-failed','auth/too-many-requests'];
const VENCIDO=['auth/requires-recent-login','auth/user-token-expired'];

const VOLVER='<button type="button" class="sec" name="volver">Volver</button>';
const CODIGO='<input name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000">';

// El QR se genera en este dispositivo: la clave nunca se envía a otro servicio.
const cargarQr=()=>window.qrcode?Promise.resolve():new Promise((ok,no)=>{
  const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
  s.integrity='sha512-ZDSPMa/JM1D+7kdg2x3BsruQ6T/JpJo3jWDWkCZsP+5yVyp1KfESqLI+7RqB5k24F7p2cV7i2YHh/890y6P6Sw==';s.crossOrigin='anonymous';
  s.onload=ok;s.onerror=no;document.head.append(s);
});

let abierto=false;
// Muestra el ingreso hasta que haya una sesión con código. Si ya está a la vista, no hace nada.
export function abrirAcceso(auth,msg,error){
  if(abierto)return;
  abierto=true;
  // Ventana propia, independiente de la que usa el inventario.
  const dlg=document.createElement('dialog');
  let ocupado=false;
  const cerrar=()=>{abierto=false;dlg.close();dlg.remove()};
  // Vuelve al primer paso sin dejar abierta una sesión a la que le faltó el código.
  const volver=async()=>{if(ocupado)return;if(auth.currentUser)await signOut(auth);pedirClave()};
  dlg.addEventListener('cancel',e=>e.preventDefault());
  dlg.addEventListener('close',()=>{if(abierto)dlg.showModal()}); // algunos navegadores cierran al repetir Esc
  document.body.append(dlg);

  // Muestra un paso; acciones = {nombre del botón: función}. Enter usa el botón "ok".
  function paso(titulo,nota,cuerpo,botones,acciones){
    dlg.innerHTML=`<form novalidate><div class="sec-h">${titulo}</div><div class="note">${nota}</div>${cuerpo}<div class="note err" role="alert"></div>
      <div class="row" style="margin-top:14px">${botones}</div></form>`;
    const f=dlg.firstElementChild,er=f.querySelector('.err');
    const correr=async fn=>{
      if(ocupado)return;
      const bs=[...f.querySelectorAll('button')];
      ocupado=true;er.textContent='';bs.forEach(b=>b.disabled=true);
      try{await fn(f.elements)}catch(e){er.textContent=errMsg(e)}
      finally{ocupado=false;bs.forEach(b=>b.disabled=false)}
    };
    f.onsubmit=e=>{e.preventDefault();correr(acciones.ok)};
    for(const n in acciones)if(n!=='ok')f.elements[n].onclick=()=>correr(acciones[n]);
    if(f.elements.volver)f.elements.volver.onclick=volver;
    if(!dlg.open)dlg.showModal();
    f.querySelector('input')?.focus();
  }
  const leerCodigo=el=>{
    const c=el.codigo.value.replace(/\D/g,'');
    if(c.length!==6)throw aviso('El código tiene 6 dígitos.');
    return c;
  };

  function pedirClave(msg,error){
    paso('Iniciar sesión',esc(msg||'Entra con tu correo y contraseña.'),
      `<label>Correo<input name="correo" type="email" autocomplete="username"></label>
       <label>Contraseña<input name="clave" type="password" autocomplete="current-password"></label>`,
      '<button class="pri" name="ok">Entrar</button>',
      {ok:async el=>{
        let cred;
        try{cred=await signInWithEmailAndPassword(auth,el.correo.value.trim(),el.clave.value)}
        catch(e){
          if(e.code!=='auth/multi-factor-auth-required')throw e;
          return pedirCodigo(getMultiFactorResolver(auth,e));
        }
        await registrar(cred.user);
      }});
    if(error)dlg.querySelector('.err').textContent=error;
  }

  function pedirCodigo(resolver){
    const hint=resolver.hints.find(h=>h.factorId===TotpMultiFactorGenerator.FACTOR_ID);
    if(!hint)throw aviso(NO_AUTORIZADA);
    paso('Código de verificación','Escribe tu código de 6 dígitos.',
      `<label>Código${CODIGO}</label>`,VOLVER+'<button class="pri" name="ok">Verificar</button>',
      {ok:async el=>{
        const c=leerCodigo(el);
        try{await resolver.resolveSignIn(TotpMultiFactorGenerator.assertionForSignIn(hint.uid,c))}
        catch(e){
          el.codigo.value='';
          if(REINTENTABLE.includes(e.code))throw e;
          return pedirClave('El ingreso venció. Escribe otra vez tu contraseña.');
        }
        cerrar();
      }});
  }

  // Sesión abierta solo con contraseña: falta confirmar el correo (Firebase lo exige) o registrar la app.
  async function registrar(u){
    const permiso=await autorizada(INVENTARIO_ID,u.uid,false);
    if(permiso!==true){
      await signOut(auth);
      return pedirClave('',permiso===false?NO_AUTORIZADA:'Sin conexión. Revisa tu internet.');
    }
    await u.reload();
    if(multiFactor(u).enrolledFactors.length){await signOut(auth);return pedirClave('Entra otra vez para escribir tu código.')}
    if(!u.emailVerified)return confirmarCorreo(u);
    let secret;
    try{secret=await TotpMultiFactorGenerator.generateSecret(await multiFactor(u).getSession())}
    catch(e){
      if(!VENCIDO.includes(e.code))throw e;
      await signOut(auth);
      return pedirClave('Por seguridad, escribe otra vez tu contraseña para registrar tu app de códigos.');
    }
    let qr='';
    try{
      await cargarQr();
      const q=window.qrcode(0,'M');q.addData(secret.generateQrCodeUrl(u.email,APP));q.make();
      qr=`<div style="background:#fff;border-radius:10px;padding:8px;width:212px;max-width:100%;margin:8px auto">${q.createSvgTag({cellSize:4,margin:8,scalable:true})}</div>`;
    }catch(e){} // sin QR queda la clave manual
    paso('Registra tu app de códigos',`Abre la app que te indicó el administrador, agrega una cuenta y ${qr?'escanea este código':'escribe la clave a mano'}.`,
      `${qr}<div class="note">${qr?'Si no puedes escanearlo, escribe esta clave':'Clave'}:<br><b style="word-break:break-all;user-select:all">${esc(secret.secretKey.match(/.{1,4}/g).join(' '))}</b><br>No la compartas: quien la tenga puede generar tus códigos.</div>
       <label>Código de 6 dígitos que muestra la app${CODIGO}</label>`,
      VOLVER+'<button class="pri" name="ok">Activar</button>',
      {ok:async el=>{
        const c=leerCodigo(el);
        try{await multiFactor(u).enroll(TotpMultiFactorGenerator.assertionForEnrollment(secret,c),'App de códigos')}
        catch(e){
          el.codigo.value='';
          if(!VENCIDO.includes(e.code))throw e;
          await signOut(auth);
          return pedirClave('El registro venció. Entra otra vez para repetirlo.');
        }
        await signOut(auth);
        pedirClave('Listo, tu app quedó registrada. Entra otra vez con tu contraseña y un código nuevo.');
      }});
  }

  function confirmarCorreo(u){
    paso('Confirma tu correo',`Antes de continuar debes confirmar ${esc(u.email)}. Toca Enviar correo, abre el enlace que recibas y vuelve aquí. Revisa también el correo no deseado.`,'',
      VOLVER+'<button type="button" class="sec" name="enviar">Enviar correo</button><button class="pri" name="ok">Ya confirmé</button>',
      {enviar:async el=>{await sendEmailVerification(u);el.enviar.textContent='Correo enviado'},
       ok:async()=>{
        await u.reload();
        if(!u.emailVerified)throw aviso('El correo aún no está confirmado.');
        await u.getIdToken(true);
        await registrar(u);
      }});
  }

  pedirClave(msg,error);
}
