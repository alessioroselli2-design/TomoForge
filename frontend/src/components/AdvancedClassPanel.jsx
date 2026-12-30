import {pactDefinitions,pactOptions,warlockPact,tomeCantrips,chooseWarlockPact,warlockPactLevel,talismanWearer,setTalismanWearer,resolveExternalTalisman} from "@/lib/warlockPacts";
import {knownInvocations,invocationLimit,invocationOptions,learnInvocation,invocationLabel} from "@/lib/warlockInvocations";
import React from "react";
import {shieldMasterShoveAvailable,shieldMasterShove} from "@/lib/combatFeats";
import {turnState} from "@/lib/turnActions";
import {toast} from "sonner";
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
export function DamageRulesPanel({attrs,refs,disabled,amount,dynamic,catalog,onChange,onClose}){
 const [kind,setKind]=React.useState("other"),[type,setType]=React.useState(""),[reaction,setReaction]=React.useState(""),[nonmagicalAttack,setNonmagicalAttack]=React.useState(false),[trap,setTrap]=React.useState(false);
 const [deflectRoll,setDeflectRoll]=React.useState(""),[catchable,setCatchable]=React.useState(false),[returnMissile,setReturnMissile]=React.useState(false),[returnOutcome,setReturnOutcome]=React.useState("");
 const [attackTotal,setAttackTotal]=React.useState(""),[critical,setCritical]=React.useState(false);
 const [attempt,setAttempt]=React.useState(false),[relentlessRoll,setRelentlessRoll]=React.useState(""),[relentlessSecond,setRelentlessSecond]=React.useState("");
 let choices=[],preview=null,offer=null,error="";
 try{
  choices=damageReactionOptions(attrs,kind,refs,dynamic,catalog);
  const event={amount,kind,type,reaction,nonmagicalAttack,trap,deflectRoll,missileCatchable:catchable,attackTotal,critical};
  offer=resolveDamageEvent(attrs,event,refs,dynamic,catalog);
  preview=resolveDamageEvent(attrs,{...event,returnMissile:returnMissile&&offer.caught,returnOutcome,relentlessRoll:attempt&&offer.relentless?relentlessRoll:"",relentlessSecond},refs,dynamic,catalog);
 }catch(e){error=e.message;}
 const resetReaction=()=>{setReaction("");setAttackTotal("");setCritical(false);setDeflectRoll("");setCatchable(false);setReturnMissile(false);setReturnOutcome("");setAttempt(false);setRelentlessRoll("");setRelentlessSecond("");};
 const ki=classFeatures(attrs,refs).find(f=>f.id==="ki");
 let kiAvailable=0;try{if(ki)kiAvailable=featurePool(attrs,ki).available;}catch{}
 const typeRequired=damageTypeRequired(attrs,refs,dynamic);
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="damage-rules-panel"><h4 className="font-heading text-gold">Registra danni</h4>
 <p className="text-xs text-muted-foreground">Danno prima delle riduzioni: {amount}.</p>
 <label className="block">Evento<select data-testid="damage-kind" className={field} value={kind} onChange={e=>{setKind(e.target.value);if(e.target.value==="fall")setType("Contundente");resetReaction();}}><option value="other">Altri danni</option><option value="visible-hit">Attacco che ti colpisce · aggressore visibile</option><option value="melee-hit">Attacco in mischia · aggressore visibile</option><option value="melee-hit-unseen">Attacco in mischia · aggressore non visibile</option><option value="ranged-weapon-hit">Attacco con arma a distanza · aggressore visibile</option><option value="ranged-weapon-hit-unseen">Attacco con arma a distanza · aggressore non visibile</option><option value="dex-success">TS Destrezza riuscito · normalmente metà danni</option><option value="dex-failure">TS Destrezza fallito · normalmente metà se riuscito</option><option value="fall">Caduta</option></select></label>
 <label className="block">Tipo di danno<select data-testid="damage-type" className={field} value={type} onChange={e=>{setType(e.target.value);setNonmagicalAttack(false);}}><option value="">{typeRequired?"Scegli tipo di danno":"Non specificato"}</option>{damageTypes.map(t=><option key={t}>{t}</option>)}</select></label>
 {["Contundente","Perforante","Tagliente"].includes(type)&&<label className="block"><input type="checkbox" checked={nonmagicalAttack} onChange={e=>setNonmagicalAttack(e.target.checked)}/> Danno da attacco non magico</label>}
 <label className="block"><input type="checkbox" checked={trap} onChange={e=>setTrap(e.target.checked)}/> Danno da trappola</label>
 {choices.length>0&&<label className="block">Reazione<select data-testid="damage-reaction" className={field} value={reaction} onChange={e=>{resetReaction();setReaction(e.target.value);}}><option value="">Non usare la reazione</option>{choices.map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select></label>}
 {reaction==="defensive-duelist"&&<><label className="block"><input type="checkbox" checked={critical} onChange={e=>setCritical(e.target.checked)}/> Colpo critico</label>{!critical&&<label className="block">Totale del tiro per colpire<input className={field} type="number" inputMode="numeric" min="1" max="99" value={attackTotal} onChange={e=>setAttackTotal(e.target.value)}/></label>}</>}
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

export function ShieldMasterPanel({attrs,dynamic,disabled,onChange}){
 const [distance,setDistance]=React.useState(""),[size,setSize]=React.useState(""),[outcome,setOutcome]=React.useState("");
 let available=false,status="";try{available=shieldMasterShoveAvailable(attrs,dynamic);status=turnState(attrs).shieldShove;}catch{}
 if(!available&&!status)return null;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm"><h4 className="font-heading text-gold">Maestro degli Scudi</h4>{status?<p role="status">{status==="push"?"Bersaglio spinto di 1,5 m":status==="prone"?"Bersaglio prono":"Spinta fallita"}</p>:<details><summary className="cursor-pointer">Spingi con lo scudo · azione bonus</summary><div className="space-y-2 pt-2"><label className="block">Distanza del bersaglio<select className={field} value={distance} onChange={e=>setDistance(e.target.value)}><option value="">Scegli distanza</option><option value="1.5">Entro 1,5 m</option><option value="far">Oltre 1,5 m</option></select></label><label className="block">Taglia rispetto alla tua<select className={field} value={size} onChange={e=>setSize(e.target.value)}><option value="">Scegli taglia</option><option value="-1">Più piccola</option><option value="0">Uguale</option><option value="1">Una taglia più grande</option><option value="2">Due o più taglie più grande</option></select></label><label className="block">Esito della prova contrapposta<select className={field} value={outcome} onChange={e=>setOutcome(e.target.value)}><option value="">Scegli esito</option><option value="push">Spinto di 1,5 m</option><option value="prone">Reso prono</option><option value="failure">Fallita</option></select></label><Button type="button" className="w-full" disabled={disabled||distance!=="1.5"||!size||size==="2"||!outcome} onClick={()=>{try{onChange(shieldMasterShove(attrs,dynamic,{distance,sizeDifference:size,outcome}));setDistance("");setSize("");setOutcome("");}catch(e){toast.error(e.message);}}}>REGISTRA SPINTA</Button></div></details>}</section>;
}

export function WarlockPactPanel({attrs,refs,catalog,disabled,apply}){
 const [id,setId]=React.useState(""),[total,setTotal]=React.useState(""),[dc,setDc]=React.useState(""),[die,setDie]=React.useState(""),[result,setResult]=React.useState("");
 if(warlockPactLevel(attrs,refs)<3)return null;
 let pact=null,options=[],error="",wearer=null,remaining=0;try{pact=warlockPact(attrs,refs);options=pactOptions(attrs,catalog,refs);wearer=talismanWearer(attrs,refs);if(wearer){const f=classFeatures(attrs,refs).find(r=>r.id==="talisman");if(f)remaining=featurePool(attrs,f).available;}}catch(e){error=e.message;}
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm"><h4 className="font-heading text-gold">Dono del Patto</h4>{pact?<><p>{pactDefinitions.find(d=>d.id===pact)?.name}</p>{pact==="tome"&&<p>Trucchetti del Tomo · {tomeCantrips(attrs,refs).length}/3 · sceglili dal grimorio</p>}{pact==="chain"&&<p>Trova Famiglio · rituale disponibile nel grimorio</p>}{pact==="talisman"&&<div className="space-y-2"><p>Utilizzi rimanenti: {remaining}</p><label className="block">Portatore<select className={field} disabled={disabled} value={wearer??""} onChange={e=>{apply(a=>setTalismanWearer(a,e.target.value,refs));setResult("");}}><option value="self">Il mio personaggio</option><option value="other">Un altro personaggio</option><option value="away">Non indossato</option></select></label>{wearer==="self"&&<p className="text-xs">Il d4 è disponibile nelle prove di caratteristica fallite.</p>}{wearer==="other"&&remaining>0&&<details><summary className="cursor-pointer">Registra la prova del portatore</summary><div className="space-y-2 pt-2"><label className="block">Totale della prova<input type="number" inputMode="numeric" value={total} onChange={e=>setTotal(e.target.value)} className={field}/></label><label className="block">CD<input type="number" inputMode="numeric" min="1" max="99" value={dc} onChange={e=>setDc(e.target.value)} className={field}/></label><label className="block">Risultato del d4<input type="number" inputMode="numeric" min="1" max="4" value={die} onChange={e=>setDie(e.target.value)} className={field}/></label><Button type="button" className="w-full" disabled={disabled||!total||!dc||!die} onClick={()=>{if(apply(a=>{const r=resolveExternalTalisman(a,{total,dc,die},refs);setResult(r.total+(r.success?" · riuscita":" · fallita"));return r.patch;})){setTotal("");setDc("");setDie("");}}}>REGISTRA D4</Button></div></details>}{result&&<p role="status">{result}</p>}</div>}</>:<><select className={field} aria-label="Dono del Patto" value={id} onChange={e=>setId(e.target.value)}><option value="">Scegli Dono del Patto</option>{options.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select><Button type="button" className="w-full" disabled={disabled||!options.some(d=>d.id===id)||Boolean(error)} onClick={()=>apply(a=>chooseWarlockPact(a,catalog,id,refs))}>SCEGLI PATTO</Button></>}{error&&<p role="alert">{error}</p>}</section>;
}
