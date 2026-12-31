import React from "react";
import {Button} from "@/components/ui/button";
import {api} from "@/lib/api";
import {wildLimits,wildOptions} from "@/lib/wildShapeRules";

const field="w-full border border-gold-deep/40 rounded-none bg-input p-2 text-base";
const crLabel=n=>({0.125:"1/8",0.25:"1/4",0.5:"1/2"}[n]??String(n));
const bonusText=v=>typeof v==="string"?v:Array.isArray(v)?v.filter(x=>typeof x==="string").join(", "):v&&typeof v==="object"?Object.entries(v).map(([k,n])=>k+" "+String(n)).join(", "):"";
function ManualEntries({title,entries}){
 if(!Array.isArray(entries)||!entries.length)return null;
 return <details className="border-t border-gold-deep/30 pt-2"><summary className="text-gold">{title}</summary><div className="mt-2 space-y-2">{entries.map((entry,i)=>{
  if(typeof entry==="string")return <p key={i}>{entry}</p>;
  if(!entry||typeof entry!=="object")return null;
  const name=entry.nome??entry.name??entry.titolo,description=entry.descrizione??entry.description??entry.testo??entry.text;
  return <div key={i}>{typeof name==="string"&&<strong className="text-gold">{name}</strong>}{typeof description==="string"&&<p>{description}</p>}</div>;
 })}</div></details>;
}
export function FormStats({record,hp,attrs={}}){
 return <div className="space-y-2 text-sm">
  <div className="grid grid-cols-3 gap-1 text-center">
   <div className="border border-gold-deep/30 p-2"><span className="text-xs text-gold">GS</span><strong className="block">{record.crLabel}</strong></div>
   <div className="border border-gold-deep/30 p-2"><span className="text-xs text-gold">CA</span><strong className="block">{record.ac}</strong></div>
   <div className="border border-gold-deep/30 p-2"><span className="text-xs text-gold">PF</span><strong className="block">{hp??record.hp}/{record.hp}</strong></div>
  </div>
  <p>Velocità: {record.speed}{typeof record.size==="string"?" · Taglia: "+record.size:""}</p>
  {record.defenses&&<div className="text-xs space-y-1"><p>Resistenze: {[...record.defenses.resistance,...(record.defenses.nonmagicalPhysicalResistance?["danni fisici da attacchi non magici"]:[])].join(", ")||"—"}</p><p>Immunità ai danni: {record.defenses.immunity.join(", ")||"—"}</p>{record.defenses.vulnerability.length>0&&<p>Vulnerabilità: {record.defenses.vulnerability.join(", ")}</p>}<p>Immunità alle condizioni: {record.defenses.conditions.join(", ")||"—"}</p></div>}
  {bonusText(record.skills)&&<p className="text-xs">Abilità della forma: {bonusText(record.skills)}</p>}{bonusText(record.saves)&&<p className="text-xs">Tiri salvezza della forma: {bonusText(record.saves)}</p>}
  {typeof record.senses==="string"&&<p>Sensi: {record.senses}</p>}
  <div className="grid grid-cols-3 gap-1 text-center">{["for","des","cos","int","sag","car"].map(k=><div key={k} className="border border-gold-deep/30 p-1"><span className="text-xs text-gold">{k.toUpperCase()}</span><strong className="block">{["int","sag","car"].includes(k)?attrs[k]??"—":record.scores[k]}</strong></div>)}</div>
  {hp!==undefined&&<><ManualEntries title="Azioni della forma" entries={record.actions}/><ManualEntries title="Tratti della forma" entries={record.traits}/></>}
  <p className="text-xs text-muted-foreground">Fonte: {record.source.title}{record.source.page?" · p. "+record.source.page:""} · {record.source.edition}</p>
 </div>;
}
export default function WildShapePicker({context,attrs,disabled,onActivate,onCancel,availableUses=Infinity}){
 const [catalog,setCatalog]=React.useState(null),[error,setError]=React.useState(""),[retry,setRetry]=React.useState(0),[search,setSearch]=React.useState(""),[selected,setSelected]=React.useState("");
 React.useEffect(()=>{
  const controller=new AbortController();let alive=true;
  setCatalog(null);setError("");setSelected("");
  api.get("/library/wild-shape-options",{params:{edition:context.edition},signal:controller.signal,timeout:20000})
   .then(({data})=>{if(alive)setCatalog(data);}).catch(()=>{if(alive)setError("Biblioteca non raggiungibile. Nessuna forma o utilizzo modificati.");});
  return()=>{alive=false;controller.abort();};
 },[context.edition,retry]);
 let options=[],limit=null,ruleError="";
 if(catalog){try{limit=wildLimits(context,catalog);options=wildOptions(context,catalog);}catch(e){ruleError=e.message;}}
 const query=search.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const filtered=options.filter(r=>r.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().includes(query));
 const record=filtered.find(r=>r.id===selected),need=record?.formKind==="elemental"?2:1;
 return <div className="space-y-3">
  {!catalog&&!error&&<p role="status" className="text-sm text-gold">Caricamento delle bestie dal manuale…</p>}
  {(error||ruleError)&&<p role="alert" className="text-sm text-amber-200">{error||ruleError}</p>}
  {error&&<Button type="button" variant="outline" className="w-full" onClick={()=>setRetry(n=>n+1)}>RIPROVA</Button>}
  {limit&&<><p className="text-xs text-muted-foreground">GS massimo {crLabel(limit.maxCr)} · {limit.swim?"nuoto consentito":"niente nuoto"} · {limit.flight?"volo consentito":"niente volo"} · {options.length} forme compatibili.{limit.elemental?" Elementali: 2 utilizzi ciascuno.":""}</p>
   <p className="text-xs text-muted-foreground">Regola: {limit.source.title}{limit.source.page?" · p. "+limit.source.page:""}. Per le forme bestiali, il manuale richiede una bestia già vista durante la campagna: questo dato non è contenuto nella biblioteca.</p>
   <label className="block text-sm text-gold">Cerca una forma<input className={field} value={search} onChange={e=>{setSearch(e.target.value);setSelected("");}} placeholder="Es. lupo"/></label>
   <label className="block text-sm text-gold">Forma disponibile<select className={field} value={selected} disabled={!filtered.length} onChange={e=>setSelected(e.target.value)}><option value="">Scegli una forma</option>{filtered.map(r=><option key={r.id} value={r.id}>{r.name} · GS {r.crLabel}{r.formKind==="elemental"?" · 2 utilizzi":""}</option>)}</select></label>
   {!filtered.length&&<p className="text-sm text-muted-foreground">Nessuna forma compatibile con dati completi.</p>}
   {record&&<FormStats record={record} attrs={attrs}/>}
   <Button type="button" data-testid="class-use-wild-shape" className="w-full bg-gold text-obsidian" disabled={disabled||!record||availableUses<need} onClick={()=>onActivate(record.id,catalog)}>ASSUMI FORMA {record?.formKind==="elemental"?"(2 UTILIZZI)":""}</Button>{record&&availableUses<need&&<p className="text-sm text-amber-200">Servono {need} utilizzi disponibili.</p>}
  </>}
  <Button type="button" variant="outline" className="w-full" onClick={onCancel}>ANNULLA</Button>
 </div>;
}
