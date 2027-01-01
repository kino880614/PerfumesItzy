// Reglas del inventario. Funciones puras: no usan la pantalla, el navegador ni Firebase.
export const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
export const sold=i=>(i.sales||[]).reduce((a,s)=>a+(+s.qty||0),0);
export const avail=i=>(+i.qty||0)-sold(i);
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const nuevoPerfume=({name,cat,qty,block})=>({id:slug(name+'-'+(block||'x'))+'-'+newId(),name,cat,qty,block,sales:[]});

// Para comparar: sin distinguir mayúsculas, acentos, tipo de apóstrofo, guiones ni espacios de más.
export const plain=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’‘´`]/g,"'").replace(/[\s\-–—]+/g,' ').trim();
export const CATS={dama:'Dama',damas:'Dama',mujer:'Dama',caballero:'Caballero',caballeros:'Caballero',hombre:'Caballero',unisex:'Unisex'};
export const categoria=i=>CATS[plain(i.cat)]||'Otra';
export const sameKey=(name,cat)=>plain(name)+'|'+plain(CATS[plain(cat)]||cat);

// Copia limpia de los datos; a las ventas antiguas sin identificador les asigna uno estable.
export function norm(list){
  return JSON.parse(JSON.stringify(list||[])).map(i=>{
    const seen={};
    return {...i,sales:(i.sales||[]).map(v=>{
      if(v.sid)return v;
      const k=['v',v.buyer,v.qty,v.price,v.date].join('|');seen[k]=(seen[k]||0)+1;
      return {...v,sid:k+'|'+seen[k]};
    })};
  });
}
// Repetir un cambio ya aplicado no lo duplica, así que es seguro reintentar.
// Los cambios que ya no se pueden aplicar (por lo que hizo otro equipo) se agregan a "rej" con el motivo.
export function applyOps(list,ops,rej=[]){
  let r=norm(list);
  const no=(o,why)=>rej.push({o,why});
  for(const o of ops){
    if(o.t==='replace'){r=norm(o.items);continue}
    if(o.t==='add'){if(!r.some(x=>x.id===o.item.id))r.push(...norm([o.item]));continue}
    const i=r.find(x=>x.id===o.id);
    if(o.t==='del'){
      if(i&&o.v!==undefined&&i.sales.length>o.v)no(o,'tiene ventas nuevas de otro equipo');
      else r=r.filter(x=>x.id!==o.id);
      continue;
    }
    if(o.t==='inc'){ // suma unidades; "ing" recuerda las últimas cargas aplicadas para no sumar dos veces al reintentar
      if(!i){ // otro dispositivo lo eliminó
        if(o.item)r.push(...norm([{...o.item,id:o.id,qty:o.n,sales:[],ing:[o.k]}]));
        else no(o,'otro equipo eliminó el perfume');
      }else if(!(i.ing||[]).includes(o.k)){
        if(o.n<0&&(+i.qty||0)+o.n<Math.max(sold(i),1)){no(o,'quedaría menos de lo vendido');continue}
        i.qty=(+i.qty||0)+o.n;i.ing=[...(i.ing||[]),o.k].slice(-30);
      }
      continue;
    }
    if(!i){if(o.t!=='unsell')no(o,'otro equipo eliminó el perfume');continue}
    if(o.t==='set')Object.assign(i,o.f);
    else if(o.t==='sell'){
      if(i.sales.some(v=>v.sid===o.sale.sid))continue;
      if(o.sale.qty>avail(i))no(o,'solo quedaban '+Math.max(avail(i),0)+' disponibles');
      else i.sales.push(o.sale);
    }
    else if(o.t==='unsell')i.sales=i.sales.filter(v=>v.sid!==o.sid);
  }
  return r;
}
