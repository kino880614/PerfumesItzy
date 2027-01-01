// Dibujo del frasco: la forma sale del nombre y el color, de la categoría (ver .dama, .caballero y .unisex en los estilos).
import {categoria,plain} from '../dominio/inventario.js';

// [frasco, tapa, etiqueta]
const FORMAS=[
  ['M34 34h32v-6H34zM22 44q0-8 8-8h40q8 0 8 8v62q0 8-8 8H30q-8 0-8-8z','M36 8h28v20H36z','M32 66h36v24H32z'],
  ['M40 34h20v8H40zM50 42c26 0 34 20 34 38s-12 34-34 34-34-16-34-34 8-38 34-38z','M42 12q8-10 16 0v22H42z','M34 72h32v16H34z'],
  ['M42 30h16v10H42zM30 52q0-12 12-12h16q12 0 12 12v56q0 6-6 6H36q-6 0-6-6z','M40 6h20v24H40z','M36 66h28v26H36z']
];
export const claseCat=cat=>categoria({cat}).toLowerCase();
export function frasco(name){
  const [v,t,e]=FORMAS[[...plain(name)].reduce((a,c)=>(a*31+c.codePointAt(0))%9973,0)%FORMAS.length];
  return `<svg class="frasco" viewBox="0 0 100 120" aria-hidden="true"><path class="v" d="${v}"/><path class="t" d="${t}"/><path class="e" d="${e}"/></svg>`;
}
