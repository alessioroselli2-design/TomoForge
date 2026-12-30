import {knownInvocations,invocationLimit,invocationOptions,learnInvocation,invocationLabel} from "@/lib/warlockInvocations";
import React from "react";
import {classFeatures,featurePool} from "@/lib/classFeatures";
import {Button} from "@/components/ui/button";
import {knownMetamagic,metamagicLimit,learnMetamagic,metamagicDefinitions,passiveClassRules,damageTypes,damageReactionOptions,resolveDamageEvent,damageTypeRequired} from "@/lib/advancedClassRules";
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
export function DamageRulesPanel({attrs,refs,disabled,amount,dynamic,onChange,onClose}){
 const [kind,setKind]=React.useState("other"),[type,setType]=React.useState(""),[reaction,setReaction]=React.useState(""),[nonmagicalAttack,setNonmagicalAttack]=React.useState(false),[trap,setTrap]=React.useState(false);
 const [deflectRoll,setDeflectRoll]=React.useState(""),[catchable,setCatchable]=React.useState(false),[returnMissile,setReturnMissile]=React.useState(false),[returnOutcome,setReturnOutcome]=React.useState("");
 const [attempt,setAttempt]=React.useState(false),[relentlessRoll,setRelentlessRoll]=React.useState(""),[relentlessSecond,setRelentlessSecond]=React.useState("");
 let choices=[],preview=null,offer=null,error="";
 try{
  choices=damageReactionOptions(attrs,kind,refs);
  const event={amount,kind,type,reaction,nonmagicalAttack,trap,deflectRoll,missileCatchable:catchable};
  offer=resolveDamageEvent(attrs,event,refs,dynamic);
  preview=resolveDamageEvent(attrs,{...event,returnMissile:returnMissile&&offer.caught,returnOutcome,relentlessRoll:attempt&&offer.relentless?relentlessRoll:"",relentlessSecond},refs,dynamic);
 }catch(e){error=e.message;}
 const resetReaction=()=>{setReaction("");setDeflectRoll("");setCatchable(false);setReturnMissile(false);setReturnOutcome("");setAttempt(false);setRelentlessRoll("");setRelentlessSecond("");};
 const ki=classFeatures(attrs,refs).find(f=>f.id==="ki");
 let kiAvailable=0;try{if(ki)kiAvailable=featurePool(attrs,ki).available;}catch{}
 const typeRequired=damageTypeRequired(attrs,refs,dynamic);
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="damage-rules-panel"><h4 className="font-heading text-gold">Registra danni</h4>
 <p className="text-xs text-muted-foreground">Danno prima delle riduzioni: {amount}.</p>
 <label className="block">Evento<select data-testid="damage-kind" className={field} value={kind} onChange={e=>{setKind(e.target.value);if(e.target.value==="fall")setType("Contundente");resetReaction();}}><option value="other">Altri danni</option><option value="visible-hit">Attacco che ti colpisce · aggressore visibile</option><option value="ranged-weapon-hit">Attacco con arma a distanza · aggressore visibile</option><option value="ranged-weapon-hit-unseen">Attacco con arma a distanza · aggressore non visibile</option><option value="dex-success">TS Destrezza riuscito · normalmente metà danni</option><option value="dex-failure">TS Destrezza fallito · normalmente metà se riuscito</option><option value="fall">Caduta</option></select></label>
 <label className="block">Tipo di danno<select data-testid="damage-type" className={field} value={type} onChange={e=>{setType(e.target.value);setNonmagicalAttack(false);}}><option value="">{typeRequired?"Scegli tipo di danno":"Non specificato"}</option>{damageTypes.map(t=><option key={t}>{t}</option>)}</select></label>
 {["Contundente","Perforante","Tagliente"].includes(type)&&<label className="block"><input type="checkbox" checked={nonmagicalAttack} onChange={e=>setNonmagicalAttack(e.target.checked)}/> Danno da attacco non magico</label>}
 <label className="block"><input type="checkbox" checked={trap} onChange={e=>setTrap(e.target.checked)}/> Danno da trappola</label>
 {choices.length>0&&<label className="block">Reazione<select data-testid="damage-reaction" className={field} value={reaction} onChange={e=>{resetReaction();setReaction(e.target.value);}}><option value="">Non usare la reazione</option>{choices.map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select></label>}
 {reaction==="deflect"&&<><label className="block">Risultato del d10<input className={field} type="number" inputMode="numeric" min="1" max="10" value={deflectRoll} onChange={e=>setDeflectRoll(e.target.value)}/></label><label className="block"><input type="checkbox" checked={catchable} onChange={e=>{setCatchable(e.target.checked);setReturnMissile(false);}}/> Proiettile afferrabile e una mano libera</label>
 {offer?.caught&&kiAvailable>0&&<label className="block"><input type="checkbox" checked={returnMissile} onChange={e=>setReturnMissile(e.target.checked)}/> Rilancia il proiettile (1 Ki)</label>}
 {offer?.caught&&returnMissile&&<label className="block">Esito del rilancio<select className={field} value={returnOutcome} onChange={e=>setReturnOutcome(e.target.value)}><option value="">Scegli esito</option><option value="hit">Colpito</option><option value="miss">Mancato</option><option value="critical">Critico</option></select></label>}</>}
 {offer?.relentless&&<div className="space-y-2 border border-gold-deep/40 p-2"><label className="block text-gold"><input type="checkbox" checked={attempt} onChange={e=>{setAttempt(e.target.checked);setRelentlessRoll("");setRelentlessSecond("");}}/> Ira Implacabile · TS COS CD {offer.relentless.dc}</label>{attempt&&<><label className="block">d20<input className={field} type="number" inputMode="numeric" min="1" max="20" value={relentlessRoll} onChange={e=>setRelentlessRoll(e.target.value)}/></label>{offer.relentless.mode!=="normal"&&<label className="block">Secondo d20<input className={field} type="number" min="1" max="20" inputMode="numeric" value={relentlessSecond} onChange={e=>setRelentlessSecond(e.target.value)}/></label>}</>}</div>}
 {preview&&<p data-testid="resolved-damage" className="text-gold">{preview.damage} danni effettivi{preview.effects.length?" · "+preview.effects.join(" · "):""}</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}
 <Button type="button" className="w-full bg-red-900 text-white" data-testid="apply-resolved-damage" disabled={disabled||!preview||typeRequired&&!type||attempt&&offer?.relentless&&!relentlessRoll} onClick={()=>{if(!preview)return;onChange(preview.patch);onClose?.();}}>APPLICA DANNI</Button><Button type="button" variant="outline" className="w-full" onClick={onClose}>ANNULLA</Button></section>;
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
