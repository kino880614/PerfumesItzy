// Utilidades de pantalla que comparten las vistas.
export const $=id=>document.getElementById(id);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const today=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
export const money=n=>n?` · $${esc(n)}`:'';
export const setStatus=t=>{$('msg').textContent=t};

// Ventana única de la app.
export function open(html){$('dlg').innerHTML=html;$('dlg').showModal()}
export function closeDlg(){$('dlg').oncancel=null;$('dlg').close()}
