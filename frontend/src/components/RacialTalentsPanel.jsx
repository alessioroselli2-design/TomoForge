import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {racialTalent,dwarvenDodge,secondChanceInfo,secondChance} from "@/lib/racialTalentRules";
import {hitDicePools} from "@/lib/hitDice";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11",chanceBlank={target:"",visible:false,hit:false,raw:"",bonus:"",ac:""};
const input=(label,value,update,type="text")=><label className="block">{label}<input className={field} type={type} value={value} onChange={e=>update(e.target.value)}/></label>;
export default function RacialTalentsPanel({attrs,refs,disabled,onChange}){
 const [pool,setPool]=React.useState(""),[die,setDie]=React.useState(""),[chance,setChance]=React.useState(chanceBlank);
 const dwarf=racialTalent(attrs,"dwarven-fortitude",refs),infernal=racialTalent(attrs,"infernal-constitution",refs),elf=racialTalent(attrs,"elven-accuracy",refs),squat=racialTalent(attrs,"squat-nimbleness",refs),half=racialTalent(attrs,"second-chance",refs);
 if(!dwarf&&!infernal&&!elf&&!squat&&!half)return null;
 let pools=[],info;try{if(dwarf)pools=hitDicePools(attrs,refs).filter(r=>r.used<r.total);info=secondChanceInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const f=(label,key,type)=>input(label,chance[key],v=>setChance(o=>({...o,[key]:v})),type),b=(label,key)=><label className="block"><input type="checkbox" checked={chance[key]} onChange={e=>setChance(o=>({...o,[key]:e.target.checked}))}/> {label}</label>;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="racial-talents"><h3 className="font-heading text-gold">Talenti razziali</h3>{infernal&&<p>Costituzione Infernale: resistenza a freddo e veleno, vantaggio ai TS contro il veleno.</p>}{elf&&<p>Precisione Elfica: ritiro di uno dei d20 con vantaggio nel pannello Attacchi.</p>}{squat&&<p>Agilità Tarchiata: velocità aumentata e vantaggio nelle prove di Atletica/Acrobazia per sfuggire a una presa.</p>}
 {dwarf&&<details><summary>Tempra Nanica · Schivare</summary><p>Quando compi l’azione Schivare in combattimento, spendi un Dado Vita di una classe disponibile.</p><label className="block">Classe<select className={field} value={pool} onChange={e=>{setPool(e.target.value);setDie("");}}><option value="">Scegli Dado Vita</option>{pools.map(r=><option key={r.id} value={r.id}>{r.name} · d{r.die} · {r.total-r.used} disponibili</option>)}</select></label>{input("Risultato del Dado Vita",die,setDie,"number")}<Button type="button" disabled={disabled||!pool||!die||Boolean(actionBlock(attrs,"action"))} onClick={()=>{if(apply(()=>dwarvenDodge(attrs,{classId:pool,roll:die},refs)))setDie("");}}>SCHIVA E RECUPERA PF</Button>{attrs.tempra_nanica_gioco&&<p>Cura calcolata: {attrs.tempra_nanica_gioco.healing} PF.</p>}</details>}
 {half&&info&&<details><summary>Seconda Possibilità · {info.pool.available}/{info.pool.total}</summary><p>Reazione dopo un colpo reale da creatura visibile. L’aggressore deve usare il nuovo tiro. Recupero a iniziativa o riposo breve/lungo.</p>{f("Aggressore","target")}{b("Visibile","visible")}{b("Mi ha effettivamente colpito","hit")}{f("Nuovo d20 dell’aggressore","raw","number")}{f("Modificatore attacco","bonus","number")}{f("CA effettiva","ac","number")}<Button type="button" disabled={disabled||!info.pool.available||Boolean(actionBlock(attrs,"reaction"))} onClick={()=>{if(apply(()=>secondChance(attrs,chance,refs)))setChance(chanceBlank);}}>USA SECONDA POSSIBILITÀ</Button>{attrs.seconda_possibilita_gioco&&<p>{attrs.seconda_possibilita_gioco.target}: totale {attrs.seconda_possibilita_gioco.total} · {attrs.seconda_possibilita_gioco.outcome==="miss"?"mancato":attrs.seconda_possibilita_gioco.outcome==="critical"?"critico":"colpito"}.</p>}</details>}
 </section>;
}
