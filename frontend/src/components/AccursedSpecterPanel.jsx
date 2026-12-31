import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {hexblade} from "@/lib/hexblade";
import {specterState,specterSummon,specterDamage,specterAttack,specterDamageTypes,nextSpecterTurn} from "@/lib/accursedSpecter";
const field="w-full bg-input border p-2 min-h-11";
const blank={name:"",killedHumanoid:false,initiative:"",amount:"",type:"",nonmagicalAttack:false,target:"",distance:"",roll:"",second:"",externalMode:"normal",sunlight:false,ac:"",outcome:"",damageRoll:"",damageDealt:"",save:""};
export default function AccursedSpecterPanel({attrs,refs,dynamic,disabled,onChange}){
 const [form,setForm]=React.useState(blank);const set=(key,v)=>setForm(old=>({...old,[key]:v}));
 const c=hexblade(attrs,refs);if(!c||c.level<6)return null;
 let s;try{s=specterState(attrs);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());setForm(blank);}catch(e){toast.error(e.message);}};
 const input=(key,label,type="text")=><label className="block" key={key}>{label}<input className={field} type={type} value={form[key]} onChange={e=>set(key,e.target.value)}/></label>;
 const select=(key,label,options)=><label className="block" key={key}>{label}<select className={field} value={form[key]} onChange={e=>set(key,e.target.value)}><option value="">Scegli</option>{options.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>;
 return <section data-testid="accursed-specter" className="space-y-2 border border-gold-deep/35 p-2 text-sm"><h3 className="font-heading text-gold">Spettro Maledetto</h3>
 {!s.active?<>{s.used?<p>Utilizzo esaurito fino al riposo lungo.</p>:<>{input("name","Nome dell’umanoide ucciso")}{input("initiative","d20 di iniziativa dello spettro (tirato dal Master)","number")}<label className="block"><input type="checkbox" checked={form.killedHumanoid} onChange={e=>set("killedHumanoid",e.target.checked)}/> Umanoide effettivamente ucciso dal tuo Warlock</label><Button disabled={disabled||!form.killedHumanoid||!form.name.trim()||!form.initiative} type="button" onClick={()=>apply(()=>specterSummon(attrs,form,refs,dynamic))}>VINCOLA SPETTRO</Button></>}</>:<>
 <p className="text-gold">{s.active.name} · PF {s.active.hp}/22 + {s.active.temp} temporanei · CA 12 · iniziativa {s.active.initiative} · volo 15 m.</p><p>Risucchio di Vita +{s.active.attackBonus} a colpire, 3d6 necrotici, TS COS CD 10. Lo spettro ha turni propri; svanisce al termine del tuo prossimo riposo lungo.</p>
 {s.active.lastAttack&&<p role="status">{s.active.lastAttack.target} · {s.active.lastAttack.outcome} · {s.active.lastAttack.dealt} danni effettivi{s.active.lastAttack.maxHpReduction>0?" · PF massimi −"+s.active.lastAttack.maxHpReduction+" fino al riposo lungo del bersaglio":""}.</p>}
 <details><summary>Danni ricevuti dallo spettro</summary>{input("amount","Danni prima delle difese","number")}{select("type","Tipo",specterDamageTypes.map(t=>[t,t]))}<label><input type="checkbox" checked={form.nonmagicalAttack} onChange={e=>set("nonmagicalAttack",e.target.checked)}/> Attacco non magico</label><Button disabled={disabled} type="button" onClick={()=>apply(()=>specterDamage(attrs,form))}>APPLICA DANNO ALLO SPETTRO</Button></details>
 <Button disabled={disabled} type="button" variant="outline" onClick={()=>apply(()=>nextSpecterTurn(attrs))}>PROSSIMO TURNO DELLO SPETTRO ({s.active.turn+1})</Button>
 <details><summary>Attacco dello spettro nel suo turno</summary>{input("target","Bersaglio")}{input("distance","Distanza (m)","number")}{select("externalMode","Circostanze", [["normal","Normale"],["advantage","Vantaggio"],["disadvantage","Svantaggio"]])}<label><input type="checkbox" checked={form.sunlight} onChange={e=>set("sunlight",e.target.checked)}/> Esposto al sole (svantaggio)</label>{input("roll","d20","number")}{(form.sunlight||form.externalMode!=="normal")&&input("second","Secondo d20","number")}{input("ac","CA effettiva del bersaglio (se nota)","number")}{!form.ac&&select("outcome","Esito al tavolo",[["hit","Colpito"],["miss","Mancato"],["critical","Critico"]])}{input("damageRoll","Somma d6 (3d6, 6d6 critico)","number")}{input("damageDealt","Danni effettivi dopo le difese","number")}{select("save","TS COS CD 10",[["success","Riuscito"],["failure","Fallito"],["immune","Immune"]])}<Button disabled={disabled||Boolean(s.active.lastAttack)} type="button" onClick={()=>apply(()=>specterAttack(attrs,form))}>REGISTRA RISUCCHIO DI VITA</Button></details>
 <p className="text-xs">Movimento incorporeo: oggetti e creature come terreno difficile; 1d10 da forza se termina il turno dentro un oggetto. Registra eventuali danni sopra. Immunità e resistenze applicate ai danni dello spettro.</p></>}
 </section>;
}
