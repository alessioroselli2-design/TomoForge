import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {ancestral,ancestralMark,ancestralState,ancestralProtection,spiritShieldDice,spiritShield} from "@/lib/ancestralBarbarian";
import {classFeatures,featurePool} from "@/lib/classFeatures";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const blank={target:"",distance:"",visible:false,otherCreature:false,damage:"",dice:{},fromAttack:false,attacker:""};
const input=(label,value,update,type="text")=><label className="block">{label}<input className={field} type={type} value={value} onChange={e=>update(e.target.value)}/></label>;
const check=(label,value,update)=><label className="block"><input type="checkbox" checked={value} onChange={e=>update(e.target.checked)}/> {label}</label>;
export default function AncestralPanel({attrs,refs,disabled,onChange}){
 const [form,setForm]=React.useState(blank),[ally,setAlly]=React.useState(""),[raw,setRaw]=React.useState(""),[attack,setAttack]=React.useState(false),[result,setResult]=React.useState(null);
 const c=ancestral(attrs,refs);if(!c)return null;
 let state,mark,count,pool;try{state=ancestralState(attrs);mark=ancestralMark(attrs,refs);count=spiritShieldDice(attrs,refs);const feature=classFeatures(attrs,refs).find(r=>r.id==="consult-spirits");pool=feature?featurePool(attrs,feature):null;}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const f=(label,key,type)=>input(label,form[key],v=>setForm(o=>({...o,[key]:v})),type),b=(label,key)=>check(label,form[key],v=>setForm(o=>({...o,[key]:v})));
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="ancestral-barbarian"><h3 className="font-heading text-gold">Guardiano Ancestrale</h3>
 <details><summary>Protettori Ancestrali</summary><p>{mark?mark.target+" è designato fino all’inizio del tuo prossimo turno. Ha svantaggio agli attacchi contro altri; se colpisce altri, resistono al danno del suo attacco.":"Durante l’Ira, la prima creatura colpita nel tuo turno viene designata automaticamente."}</p>{mark&&<>{input("Altra creatura colpita",ally,setAlly)}{check("Attacco effettivo della creatura designata contro un’altra creatura",attack,setAttack)}{input("Danno effettivo dell’attacco",raw,setRaw,"number")}<Button type="button" disabled={disabled||!attack||!ally.trim()||raw===""} onClick={()=>{try{setResult(ancestralProtection(attrs,{attacker:mark.target,allyTarget:ally,attack,damage:raw},refs));}catch(e){toast.error(e.message);}}}>CALCOLA RESISTENZA</Button>{result&&result.attacker===mark.target&&<p>{result.allyTarget}: {result.damage} danni dopo resistenza.</p>}</>}</details>
 {count>0&&<details><summary>Spiriti Protettori · {count}d6</summary><p>Reazione durante l’Ira, riduce danno effettivo a un’altra creatura visibile entro 9 m.{c.level>=14?" Antenati Vendicativi: se il danno proviene da un attacco, l’attaccante subisce danni da forza pari al danno evitato.":""}</p>
 {f("Creatura protetta","target")}{f("Distanza (m)","distance","number")}{b("Visibile","visible")}{b("Creatura diversa da me","otherCreature")}{f("Danno subito","damage","number")}
 {Array.from({length:count},(_,i)=><React.Fragment key={i}>{input("d6 effettivo · "+(i+1),form.dice[i]??"",v=>setForm(o=>({...o,dice:{...o.dice,[i]:v}})),"number")}</React.Fragment>)}{b("Danno causato da un attacco","fromAttack")}{form.fromAttack&&c.level>=14&&f("Nome attaccante","attacker")}
 <Button type="button" disabled={disabled||!attrs.privilegi_classe_gioco?.active?.rage||Boolean(actionBlock(attrs,"reaction"))} onClick={()=>{if(apply(()=>spiritShield(attrs,{...form,dice:Array.from({length:count},(_,i)=>form.dice[i])},refs)))setForm(blank);}}>USA SPIRITI PROTETTORI</Button>
 {state.lastShield&&<p>{state.lastShield.target}: {state.lastShield.prevented} danni evitati, {state.lastShield.remaining} residui.{state.lastShield.force!==undefined?" "+state.lastShield.attacker+": "+state.lastShield.force+" danni da forza.":""}</p>}</details>}
 {pool&&<p>Consultare gli Spiriti · {pool.available}/{pool.total}. Presagio e Chiaroveggenza disponibili nel grimorio senza slot né materiali.</p>}
 </section>;
}
