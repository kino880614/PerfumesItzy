// Interpreta las listas pegadas (texto o CSV). Funciones puras.
import {CATS,plain,sameKey} from './inventario.js';

// "3, Light Blue, Dama" · "3 - Light Blue - Dama" · "3-Light Blue-Dama". Si no se entiende devuelve {err}.
export function parseLine(l){
  const m=l.match(/^\s*(\d+)\s*(?:pzas?\.?|piezas?)?\s*[,\-–—]\s*(.*\S)\s*$/i);
  if(!m||+m[1]<1)return {err:'debe empezar con la cantidad, seguida de coma o guion'};
  if(/[,\-–—]\s*(damas?|mujer|caballeros?|hombre|unisex)\s*\d+\s*[,\-–—]/i.test(m[2]))return {err:'parecen dos perfumes en un renglón, sepáralos'};
  const c=m[2].match(/^(.*\S)\s*[,\-–—]\s*([^,\-–—]+)$/),cat=c&&CATS[plain(c[2])];
  if(!cat)return {err:'falta la categoría al final: Dama, Caballero o Unisex'};
  const name=c[1].replace(/^[\s,\-–—]+|[\s,\-–—]+$/g,'').replace(/\s+/g,' ');
  return name?{name,cat,n:+m[1]}:{err:'falta el nombre'};
}
// Agrupa la lista y decide qué se suma a un perfume existente y qué se crea.
// aparte: si el perfume solo existe en otro bloque, se crea en el bloque escrito en vez de sumarse a aquel.
export function planList(text,b,aparte,items){
  const groups=new Map(),bad=[];
  text.replace(/[\u200b\ufeff]/g,'').split('\n').forEach(l=>{
    if(!l.trim()||/^\s*cantidad\s*[,;\-]\s*perfume/i.test(l))return; // renglón vacío o encabezado
    const p=parseLine(l);if(p.err){bad.push({l:l.trim(),err:p.err});return}
    const k=sameKey(p.name,p.cat),g=groups.get(k);
    if(g)g.n+=p.n;else groups.set(k,p);
  });
  const rows=[...groups].map(([k,g])=>{
    const same=items.filter(i=>sameKey(i.name,i.cat)===k);
    const mismo=same.find(i=>plain(i.block)===plain(b)),otro=!!b&&!mismo&&same.length>0;
    return {...g,otro,to:mismo||(otro&&aparte?undefined:same[0])}; // si hay varios, primero el del mismo bloque
  });
  return {rows,bad};
}
