import {knownInvocations,invocationLimit,invocationOptions,learnInvocation,invocationLabel} from "@/lib/warlockInvocations";
import React from "react";
import {Button} from "@/components/ui/button";
import {knownMetamagic,metamagicLimit,learnMetamagic,metamagicDefinitions,passiveClassRules,damageTypes,damageReactionOptions,resolveDamageEvent} from "@/lib/advancedClassRules";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export function MetamagicPanel({attrs,refs,disabled,apply}){
 const [id,setId]=React.useState("");
 let known=[],limit=metamagicLimit(attrs,refs),error="";
 try{known=knownMetamagic(attrs,refs);}catch(e){error=e.message;}
 if(!limit)return null;
 return <section className="border border-gold-deep/40 p-2 space-y-2" data-testid="metamagic-panel"><h4 className="font-heading text-gold">Metamagia · {known.length}/{limit}</h4>{known.length>0&&<p className="text-sm">{metamagicDefinitions.filter(d=>known.includes(d.id)).map(d=>d.name).join(" · ")}</p>}
 {known.length<limit&&<><select className={field} aria-label="Opzione di Metamagia" value={id} disabled={disabled||Boolean(error)} onChange={e=>setId(e.target.value)}><option value="">Scegli una nuova Metamagia</option>{metamagicDefinitions.filter(d=>!known.includes(d.id)).map(d=><option value={d.id} key={d.id}>{d.name}</option>)}</select><Button type="button" className="w-full" disabled={disabled||!id||Boolean(error)} onClick={()=>{if(apply(a=>learnMetamagic(a,id,refs)))setId("");}}>IMPARA</Button></>}
 {error&&<p role="alert">{error}</p>}<p className="text-xs text-muted-foreground">Seleziona la Metamagia direttamente quando lanci l’incantesimo dal grimorio.</p></section>;
}
export function PassiveRulesPanel({attrs,refs}){
 const rows=passiveClassRules(attrs,refs);if(!rows.length)return null;
 return <details className="border border-gold-deep/35 p-2" data-testid="passive-class-rules"><summary className="font-heading text-gold">Benefici di classe</summary><div className="space-y-1 mt-2">{rows.map((r,i)=><div className="flex flex-col border-b border-border py-1 text-sm" key={r.id+":"+i}><strong>{r.name}</strong><span className="text-muted-foreground">{r.value}</span></div>)}</div></details>;
}
export function DamageRulesPanel({attrs,refs,disabled,amount,dynamic,onChange}){
 const [kind,setKind]=React.useState("other"),[type,setType]=React.useState(""),[reaction,setReaction]=React.useState(""),[notice,setNotice]=React.useState(""),[nonmagicalAttack,setNonmagicalAttack]=React.useState(false),[trap,setTrap]=React.useState(false);
 let choices=[],preview=null,error="";
 try{choices=damageReactionOptions(attrs,kind,refs);preview=resolveDamageEvent(attrs,{amount,kind,type,reaction,nonmagicalAttack,trap},refs,dynamic);}catch(e){error=e.message;}
 return <details className="border border-gold-deep/35 p-2 text-sm" data-testid="damage-rules-panel"><summary className="text-gold cursor-pointer">Danni con regole di classe</summary><div className="space-y-2 mt-2">
 <p className="text-xs text-muted-foreground">Inserisci i danni prima delle riduzioni nel campo PF qui sopra.</p>
 <label className="block">Evento<select data-testid="damage-kind" className={field} value={kind} onChange={e=>{setKind(e.target.value);setReaction("");}}><option value="other">Altri danni</option><option value="visible-hit">Attacco che ti colpisce · aggressore visibile</option><option value="dex-success">TS Destrezza riuscito · normalmente metà danni</option><option value="dex-failure">TS Destrezza fallito · normalmente metà se riuscito</option><option value="fall">Caduta</option></select></label>
 <label className="block">Tipo di danno<select data-testid="damage-type" className={field} value={type} onChange={e=>setType(e.target.value)}><option value="">Non specificato</option>{damageTypes.map(t=><option key={t}>{t}</option>)}</select></label>
 {["Contundente","Perforante","Tagliente"].includes(type)&&<label className="block"><input type="checkbox" checked={nonmagicalAttack} onChange={e=>setNonmagicalAttack(e.target.checked)}/> Danno da attacco non magico</label>}
 <label className="block"><input type="checkbox" checked={trap} onChange={e=>setTrap(e.target.checked)}/> Danno da trappola</label>
 {choices.length>0&&<label className="block">Reazione<select data-testid="damage-reaction" className={field} value={reaction} onChange={e=>setReaction(e.target.value)}><option value="">Non usare la reazione</option>{choices.map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select></label>}
 {preview&&<p data-testid="resolved-damage" className="text-gold">{preview.damage} danni effettivi{preview.effects.length?" · "+preview.effects.join(" · "):""}</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}<Button type="button" className="w-full bg-red-900 text-white" data-testid="apply-resolved-damage" disabled={disabled||!preview} onClick={()=>{if(!preview)return;onChange(preview.patch);setNotice("Registrati "+preview.damage+" danni.");setReaction("");}}>APPLICA DANNI</Button>{notice&&<p role="status">{notice}</p>}</div></details>;
}

export function InvocationPanel({attrs,refs,catalog,disabled,apply}){
 const limit=invocationLimit(attrs,refs),[key,setKey]=React.useState("");
 let known=[],options=[],error="";try{known=knownInvocations(attrs,refs);options=invocationOptions(attrs,catalog,refs);}catch(e){error=e.message;}
 if(!limit)return null;
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="invocation-panel"><h4 className="font-heading text-gold">Suppliche Occulte · {known.length}/{limit}</h4>
 {known.length>0&&<p className="text-sm">{known.map(invocationLabel).join(" · ")}</p>}
 {known.length<limit&&<><select aria-label="Supplica Occulta" className={field} value={key} disabled={disabled||Boolean(error)} onChange={e=>setKey(e.target.value)}><option value="">Scegli supplica verificata</option>{options.filter(r=>!known.includes(r.key)).map(r=><option key={r.key} value={r.key}>{r.name}</option>)}</select><Button type="button" disabled={disabled||!key} className="w-full" onClick={()=>{if(apply(a=>learnInvocation(a,catalog,key,refs)))setKey("");}}>IMPARA SUPPLICA</Button></>}
 {error&&<p role="alert">{error}</p>}<p className="text-xs text-muted-foreground">Le suppliche di lancio senza slot si usano dal grimorio. Le altre modificano l’incantesimo o riportano il beneficio attivo.</p></section>;
}
