import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {clericDomain} from "@/lib/clericDomainRules";
import {artisanMetalOptions,artisanBlessing} from "@/lib/clericForge";
const field="w-full bg-input border p-2 min-h-11";
const defaultItem={name:"",value:"",metal:false,nonmagical:false,completed:false};
export default function ForgeArtisanPanel({attrs,refs,disabled,onChange}){
 const [item,setItem]=React.useState(defaultItem),[materials,setMaterials]=React.useState([]);
 const c=clericDomain(attrs,refs);if(c?.domain!=="forge"||c.level<2)return null;
 let options;try{options=artisanMetalOptions(attrs);}catch(e){return <p role="alert">{e.message}</p>;}
 return <details className="space-y-2"><summary>Benedizione dell’Artigiano</summary><p>Rituale di un’ora. Crea un oggetto non magico contenente metallo di valore fino a 100 mo; consuma metallo di valore equivalente dall’inventario.</p>
 <label className="block">Oggetto creato<input className={field} value={item.name} onChange={e=>setItem(v=>({...v,name:e.target.value}))}/></label>
 <label className="block">Valore (mo)<input className={field} type="number" step=".01" min=".01" max="100" value={item.value} onChange={e=>setItem(v=>({...v,value:e.target.value}))}/></label>
 {[[ "metal","Contiene metallo"],["nonmagical","Non magico"],["completed","Rituale effettivamente completato (1 ora)"]].map(([k,label])=><label key={k} className="block"><input type="checkbox" checked={item[k]} onChange={e=>setItem(v=>({...v,[k]:e.target.checked}))}/> {label}</label>)}
 {materials.map((m,i)=><div className="border p-2" key={i}><label className="block">Metallo dall’inventario<select className={field} value={m.index} onChange={e=>{const selected=options.find(r=>String(r.index)===e.target.value);setMaterials(xs=>xs.map((r,j)=>i===j?{index:e.target.value,value:selected?.value??"",metal:selected?.knownMetal??false}:r));}}><option value="">Scegli</option>{options.filter(r=>!materials.some((x,j)=>i!==j&&String(x.index)===String(r.index))).map(r=><option key={r.index} value={r.index}>{r.name}</option>)}</select></label><label className="block">Valore metallico effettivo (mo)<input className={field} type="number" min=".01" step=".01" value={m.value} onChange={e=>setMaterials(xs=>xs.map((r,j)=>i===j?{...r,value:e.target.value}:r))}/></label><label className="block"><input type="checkbox" checked={m.metal} onChange={e=>setMaterials(xs=>xs.map((r,j)=>i===j?{...r,metal:e.target.checked}:r))}/> Materiale metallico non magico consumato interamente</label><Button type="button" onClick={()=>setMaterials(xs=>xs.filter((_,j)=>i!==j))}>RIMUOVI</Button></div>)}
 <Button type="button" disabled={materials.length>=options.length} onClick={()=>setMaterials(xs=>[...xs,{index:"",value:"",metal:false}])}>AGGIUNGI METALLO</Button>
 <Button type="button" disabled={disabled||!materials.length||!item.completed} onClick={()=>{try{onChange(artisanBlessing(attrs,{...item,materials},refs));setItem(defaultItem);setMaterials([]);}catch(e){toast.error(e.message);}}}>REGISTRA OGGETTO CREATO</Button>
 {attrs.artigiano_forgia_gioco&&<p>Ultimo oggetto: {attrs.artigiano_forgia_gioco.item}, {attrs.artigiano_forgia_gioco.value} mo.</p>}</details>;
}
