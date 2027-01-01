// Punto de entrada: conecta las vistas con el estado, la sincronización y la sesión.
import {iniciarSesion} from './acceso/sesion.js';
import {iniciarSincronizacion} from './sincronizacion.js';
import {auditoriaDlg} from './vistas/auditoria.js';
import {avisar} from './vistas/avisos.js';
import {$,setStatus} from './vistas/dom.js';
import {iniciarInventario} from './vistas/inventario.js';
import {listaDlg} from './vistas/lista.js';
import {iniciarMenu} from './vistas/menu.js';
import {editDlg} from './vistas/perfume.js';
import {respaldoDlg} from './vistas/respaldo.js';
import {sellDlg} from './vistas/venta.js';

iniciarInventario({vender:sellDlg,editar:editDlg});
iniciarMenu();
$('imp').onclick=listaDlg;
$('bak').onclick=respaldoDlg;
$('aud').onclick=auditoriaDlg;
iniciarSincronizacion({alEstado:setStatus,alRechazar:avisar});
iniciarSesion();
