import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {deathContext,deathTouchInfo,deathTouchCandidates,deathTouchAttack} from "@/lib/deathCleric";
import {attackLedger} from "@/lib/combatActions";
const field="w-full bg-input border p-2 min-h-11";
export default function DeathClericPanel({attrs,refs,disabled,onChange}){
 const [index,setIndex]=React.useState(""),[defense,setDefense]=React.useState("normal");
 const c=deathContext(attrs,refs);if(!c)return null;
 let info,rows,last;try{info=deathTouchInfo(attrs,refs);rows=deathTouchCandidates(attrs,refs);last=attackLedger(attrs).find(r=>r.deathTouch)?.deathTouch;}catch(e){return <p role="alert">{e.message}</p>;}
 return <div className="space-y-2" data-testid="death-cleric">{info&&<details><summary>Tocco della Morte</summary><p>Incanalare Divinità dopo un colpo in mischia: {info.damage} danni necrotici{info.ignoreResistance?" (ignora resistenza, non immunità)":""}.</p><label className="block">Colpo registrato<select className={field} value={index} onChange={e=>setIndex(e.target.value)}><option value="">Scegli</option>{rows.map(r=><option key={r.index} value={r.index}>{r.weapon} · #{r.index+1}</option>)}</select></label><label className="block">Difesa necrotica della creatura<select className={field} value={defense} onChange={e=>setDefense(e.target.value)}><option value="normal">Normale</option><option value="resistant">Resistenza</option><option value="immune">Immunità</option><option value="vulnerable">Vulnerabilità</option></select></label><Button type="button" disabled={disabled||!info.pool.available||!rows.some(r=>String(r.index)===index)} onClick={()=>{try{onChange(deathTouchAttack(attrs,{index,defense},refs));setIndex("");}catch(e){toast.error(e.message);}}}>USA TOCCO DELLA MORTE · {info.pool.available}</Button>{last&&<p>{last.damage} danni necrotici.</p>}</details>}{c.level>=6&&<p>Distruzione Inevitabile: nei calcoli degli incantesimi necrotici da Chierico e di Incanalare Divinità la resistenza non dimezza il danno.</p>}{attrs.mietitore_gioco&&<p>Ultimo Mietitore: {attrs.mietitore_gioco.spell} · {attrs.mietitore_gioco.targets.map(t=>t.target+" "+(t.damage===null?t.outcome:t.damage+" danni")).join(" · ")}.</p>}</div>;
}
