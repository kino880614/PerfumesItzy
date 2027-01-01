// Menú "Más" de la barra principal.
import {$} from './dom.js';

export function iniciarMenu(){
  const ver=si=>{$('menu').hidden=!si;$('mb').setAttribute('aria-expanded',si)};
  $('mb').onclick=()=>ver($('menu').hidden);
  // Salir pide un segundo toque, así que no cierra el menú.
  document.addEventListener('click',e=>{if(!e.target.closest('#mb,#out'))ver(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('menu').hidden){ver(false);$('mb').focus()}});
}
