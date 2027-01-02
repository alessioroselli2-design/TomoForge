import {dodgeActive} from "@/lib/dodgeRules";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {gloomStalker,gloomFirstTurn,beginGloomCombat,shadowSight,shadowDodge,gloomState} from "@/lib/gloomStalker";
import {ironMindOptions,learnIronMind} from "@/lib/checkRules";
const field="w-full bg-input border p-2 min-h-11";
const blank={baseDarkvision:"",darkness:false,reliesOnDarkvision:false,target:"",roll:"",second:"",modifier:"",externalMode:"normal"};
export default function GloomStalkerPanel({attrs,refs,dynamic,disabled,onChange}){
 const [form,setForm]=React.useState(blank),[sight,setSight]=React.useState(null),[mind,setMind]=React.useState("");
 const set=(k,v)=>setForm(old=>({...old,[k]:v}));
 const c=gloomStalker(attrs,refs);if(!c)return null;
 let s,mindOptions;try{s=gloomState(attrs);mindOptions=ironMindOptions(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());}catch(e){toast.error(e.message);}};
 const input=(key,label,type="text")=><label className="block">{label}<input className={field} type={type} value={form[key]} onChange={e=>set(key,e.target.value)}/></label>;
 const check=(key,label)=><label className="block"><input type="checkbox" checked={form[key]} onChange={e=>set(key,e.target.checked)}/> {label}</label>;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="gloom-stalker"><h3 className="font-heading text-gold">Cacciatore delle Tenebre</h3>
 <p>Imboscata Terrificante: Saggezza all’iniziativa, nel primo turno +3 m e un attacco aggiuntivo per azione Attacco.</p>
 {gloomFirstTurn(attrs,refs)?<p className="text-gold">Primo turno del combattimento attivo.</p>:<Button type="button" disabled={disabled} onClick={()=>apply(()=>beginGloomCombat(attrs,refs))}>REGISTRA PRIMO TURNO DEL COMBATTIMENTO</Button>}
 <details><summary>Vista dell’Ombra</summary>{input("baseDarkvision","Scurovisione già posseduta (metri, 0 se nessuna)","number")}{check("darkness","Sei nell’oscurità")}{check("reliesOnDarkvision","La creatura si affida alla scurovisione per vederti")}<Button type="button" disabled={disabled||form.baseDarkvision===""} onClick={()=>{try{setSight(shadowSight(attrs,form,refs));}catch(e){toast.error(e.message);}}}>VERIFICA VISTA DELL’OMBRA</Button>{sight&&<p>Scurovisione {sight.darkvision} m. {sight.invisible?"Invisibile a questa creatura.":"Nessuna invisibilità da questa capacità."}</p>}</details>
 {c.level>=7&&<p>Mente di Ferro: competenza nei TS Saggezza, o alternativa Intelligenza/Carisma se già competente.</p>}
 {mindOptions.length>0&&<div><label className="block">Nuova competenza<select className={field} value={mind} onChange={e=>setMind(e.target.value)}><option value="">Scegli</option>{mindOptions.map(k=><option key={k} value={k}>{k==="int"?"Intelligenza":"Carisma"}</option>)}</select></label><Button disabled={disabled||!mind} type="button" onClick={()=>apply(()=>learnIronMind(attrs,mind,refs))}>APPRENDI COMPETENZA</Button></div>}
 {c.level>=11&&<p>Raffica del Cacciatore: dopo un mancato con arma, un attacco aggiuntivo per turno dall’azione Attacco.</p>}
 {c.level>=15&&<details><summary>Schivata dell’Ombra</summary>{input("target","Creatura che ti attacca")}{input("roll","Primo d20 effettivo","number")}{(!dodgeActive(attrs,refs,dynamic)||form.attackerVisible!==true||form.externalMode!=="advantage")&&input("second","Secondo d20 effettivo","number")}{input("modifier","Bonus al tiro per colpire avversario","number")}{dodgeActive(attrs,refs,dynamic)&&<label className="block">Vedo l’attaccante durante Schivare<select className={field} value={form.attackerVisible===undefined?"":form.attackerVisible?"yes":"no"} onChange={e=>set("attackerVisible",e.target.value===""?undefined:e.target.value==="yes")}><option value="">Scegli</option><option value="yes">Sì</option><option value="no">No</option></select></label>}<label className="block">Circostanze iniziali<select className={field} value={form.externalMode} onChange={e=>set("externalMode",e.target.value)}><option value="normal">Normale</option><option value="disadvantage">Svantaggio</option><option value="advantage">Vantaggio{dodgeActive(attrs,refs,dynamic)&&form.attackerVisible===true?" (annullato da Schivare)":" (non applicabile)"}</option></select></label><Button disabled={disabled||dodgeActive(attrs,refs,dynamic)&&form.attackerVisible===undefined||form.externalMode==="advantage"&&!(dodgeActive(attrs,refs,dynamic)&&form.attackerVisible===true)||!form.target.trim()||form.roll===""||form.second===""&&!(dodgeActive(attrs,refs,dynamic)&&form.attackerVisible===true&&form.externalMode==="advantage")||form.modifier===""} type="button" onClick={()=>apply(()=>shadowDodge(attrs,form,refs,dynamic))}>USA SCHIVATA</Button>{s.lastDodge&&<p>{s.lastDodge.target} · {s.lastDodge.total} · {s.lastDodge.outcome}</p>}<p className="text-xs">Dichiara la reazione prima di conoscere l’esito, poi registra i d20 reali.</p></details>}
 </section>;
}
