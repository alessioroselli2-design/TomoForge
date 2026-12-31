import {LuckyIncomingAttack} from "@/components/CombatAttackPanel";
import {divineFuryPlan,isDivineFuryType} from "@/lib/zealotMechanics";
import React from "react";
import {Button} from "@/components/ui/button";
import {api} from "@/lib/api";
import {toast} from "sonner";
import {activeWildForm,moonContext,validPrimalStrike} from "@/lib/wildShapeRules";
import {gameClassContexts,classIncapacitated} from "@/lib/classFeatures";
import {actionBlock,consumeTurnAction} from "@/lib/turnActions";
import {attackLedger,stunningStrikeOptions,stunningStrike,mobileTargets} from "@/lib/combatActions";
import {wildAttackPlan,wildAttackRoll,wildAttackRollMode,recordWildAttackAction} from "@/lib/wildAttackRules";
const field="w-full min-h-11 bg-input border border-border p-2 text-base";
const empty=()=>({profileId:"",targetName:"",targetCreature:true,hostileTarget:true,targetType:"other",rollMode:"normal",roll:"",second:"",ac:"",outcome:"",damageRolls:[],radiantRolls:[],furyRolls:[],furyChoice:""});
const outcomeText={miss:"Mancato",hit:"Colpito",critical:"Critico"};
export default function WildAttackPanel({attrs,refs,classCatalog,dynamic,disabled,onChange}){
 const form=activeWildForm(attrs),ctx=gameClassContexts(attrs,refs).find(c=>c.id==="druid");
 const missing=Boolean(form&&(!form.form.attackProfiles||moonContext(ctx)&&ctx.level>=6&&!validPrimalStrike(form.moonPrimal)));
 const [catalog,setCatalog]=React.useState(null),[sourceError,setSourceError]=React.useState(""),[retry,setRetry]=React.useState(0);
 const [stunIndex,setStunIndex]=React.useState(""),[stunSave,setStunSave]=React.useState("");
 const [kind,setKind]=React.useState("attack"),[rows,setRows]=React.useState([empty()]);
 React.useEffect(()=>{
  if(!missing)return;let alive=true;const controller=new AbortController();
  api.get("/library/wild-shape-options",{params:{edition:"2014"},signal:controller.signal,timeout:20000}).then(({data})=>{if(alive){setCatalog(data);setSourceError("");}}).catch(()=>{if(alive)setSourceError("Fonte degli attacchi non raggiungibile.");});
  return()=>{alive=false;controller.abort();};
 },[missing,form?.form.id,retry]);
 let plan=null,error="",allRecords=[],stuns=[],avoid=[];
 try{plan=wildAttackPlan(attrs,refs,catalog,classCatalog);allRecords=attackLedger(attrs);stuns=stunningStrikeOptions(attrs,refs);avoid=mobileTargets(attrs);}catch(e){error=e.message;}
 const profiles=plan?.profiles??[],allowedProfiles=kind==="opportunity"?profiles.filter(p=>p.mode==="melee"):profiles;
 const selectedRows=kind==="multiattack"&&plan?.multiattack?plan.multiattack.map((id,i)=>({...rows[i]??empty(),profileId:id})):rows;
 const setRow=(i,p)=>setRows(old=>{const next=[...old];next[i]={...(next[i]??empty()),...p};return next;});
 const setKindAndReset=value=>{setKind(value);setRows([empty()]);};
 const previews=selectedRows.map(row=>{
  const profile=profiles.find(p=>p.id===row.profileId);
  try{return wildAttackRoll(attrs,profile,{...row,channel:kind==="opportunity"?"reaction":"action",damageRolls:[],radiantRolls:[]},refs,plan?.primal);}catch{return null;}
 });
 const channel=kind==="opportunity"?"reaction":"action",prior=[...allRecords],furies=previews.map(r=>{
  if(!r?.profile.weapon)return null;
  const f=divineFuryPlan(attrs,{outcome:r.outcome,channel,reactionOutside:kind==="opportunity",targetCreature:r.targetCreature},prior,refs);
  if(f)prior.push({divineFury:true});return f;
 });
 const furyValid=furies.every((f,i)=>!f||isDivineFuryType(f.type||selectedRows[i].furyChoice)&&selectedRows[i].furyRolls.length===f.count&&selectedRows[i].furyRolls.every(v=>Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=6));
 const radiantValid=selectedRows.every((row,i)=>!row.radiantRolls.some(v=>v!=="")||previews[i]&&row.radiantRolls.length===previews[i].improved&&row.radiantRolls.every(v=>Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=8));
 const diceValid=selectedRows.every((row,i)=>!row.damageRolls.some(v=>v!=="")||previews[i]&&row.damageRolls.length===previews[i].diceCount&&row.damageRolls.every(v=>Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=previews[i].profile.sides));
 const blocked=disabled||Boolean(error)||classIncapacitated(attrs)||Boolean(actionBlock(attrs,kind==="opportunity"?"reaction":"action"));
 const records=allRecords.filter(r=>r.formAttack);
 const stunDC=stuns.length&&Number.isInteger(Number(attrs.sag))&&Number.isInteger(Number(attrs.livello))?10+Math.floor((Number(attrs.livello)-1)/4)+Math.floor((Number(attrs.sag)-10)/2):null;
 const apply=()=>{try{onChange(recordWildAttackAction(attrs,{kind,results:selectedRows.map((row,i)=>({...row,damageRolls:row.damageRolls.some(v=>v!=="")?row.damageRolls:[],radiantRolls:row.radiantRolls.some(v=>v!=="")?row.radiantRolls:[],furyRolls:furies[i]?row.furyRolls:undefined,furyChoice:furies[i]?(furies[i].type||row.furyChoice):undefined,...(kind==="opportunity"?{reactionTrigger:"leave"}:{})})),wildCatalog:catalog,classCatalog},refs));setRows([empty()]);}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="wild-attack-panel">
 <h4 className="font-heading text-gold">Attacchi della forma · {form?.name}</h4>
 <LuckyIncomingAttack attrs={attrs} refs={refs} dynamic={dynamic} disabled={disabled} onChange={onChange}/>
 {records.map((r,i)=><div key={i} className="border border-border p-2 text-sm"><strong className="text-gold">{r.weapon} → {r.formTarget}: {outcomeText[r.outcome]}</strong><p>d20 {r.naturalRoll} · totale {r.attackTotal}{r.resolvedWeaponDamage!==undefined?" · "+r.resolvedWeaponDamage+" "+r.weaponDamageType:r.damageFormula?" · "+r.damageFormula+" "+r.weaponDamageType:""}{r.magicalAttack?" · Magico":""}{r.targetSpeedZero?" · Velocità bersaglio 0":""}</p>{r.divineFury&&<p className="text-gold text-xs">Furia Divina: {r.divineFury.total} danni {r.divineFury.type}</p>}{r.formImprovedSmite&&<p className="text-gold text-xs">Punizione Divina Migliorata: {r.formImprovedSmite.total??r.formImprovedSmite.dice+"d8"} radioso</p>}{r.stunning&&<p className="text-gold text-xs">Colpo Stordente · {r.stunning.save==="failure"?"Stordito":"TS riuscito"}</p>}{r.formManualRider&&<p className="text-xs">Effetti aggiuntivi: verifica l’azione nel manuale.</p>}</div>)}
 {avoid.length>0&&<p className="text-xs text-gold">Non provochi attacchi di opportunità da: {avoid.join(", ")}.</p>}
 {stuns.length>0&&<details className="border border-gold-deep/30 p-2 text-sm"><summary className="text-gold cursor-pointer">Colpo Stordente · 1 Ki</summary><label className="block">Colpo reale<select className={field} value={stunIndex} onChange={e=>setStunIndex(e.target.value)}><option value="">Scegli</option>{stuns.map(r=><option key={r.index} value={r.index}>{r.weapon}{r.formTarget?" → "+r.formTarget:""}</option>)}</select></label><label className="block">Esito TS Costituzione {stunDC?"CD "+stunDC:""}<select className={field} value={stunSave} onChange={e=>setStunSave(e.target.value)}><option value="">Scegli</option><option value="success">Riuscito</option><option value="failure">Fallito</option></select></label><Button type="button" disabled={disabled||stunIndex===""||!stunSave} onClick={()=>{try{onChange(stunningStrike(attrs,stunIndex,stunSave,refs).patch);setStunIndex("");setStunSave("");}catch(e){toast.error(e.message);}}}>REGISTRA COLPO STORDENTE</Button></details>}
 {sourceError&&<p className="text-xs text-amber-200">{sourceError} <button type="button" className="underline" onClick={()=>setRetry(n=>n+1)}>Riprova</button></p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}
 {plan?.primal&&<p className="text-xs text-gold">Colpo Primordiale: gli attacchi naturali contano come magici contro resistenze e immunità.</p>}
 {profiles.length>0?<><label className="block text-xs">Azione effettuata<select aria-label="Tipo azione forma" className={field} value={kind} onChange={e=>setKindAndReset(e.target.value)}><option value="attack">Azione Attacco ({plan.capacity} attacchi max)</option>{plan.multiattack&&<option value="multiattack">Multiattacco ({plan.multiattack.length} attacchi della scheda)</option>}{profiles.some(p=>p.mode==="melee")&&<option value="opportunity">Reazione · attacco di opportunità</option>}</select></label>
 {kind==="opportunity"&&<p className="text-xs">Registra solo un attacco in mischia effettivamente provocato da una creatura ostile visibile che lascia la portata.</p>}
 {kind==="attack"&&plan.capacity>1&&<label className="block text-xs">Attacchi effettuati nell'azione<select aria-label="Numero attacchi forma" className={field} value={rows.length} onChange={e=>setRows(Array.from({length:Number(e.target.value)},()=>empty()))}>{Array.from({length:plan.capacity},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label>}
 {selectedRows.map((row,i)=>{const profile=profiles.find(p=>p.id===row.profileId),preview=previews[i],fury=furies[i],effective=wildAttackRollMode(attrs,profile,{...row,channel},refs);return <div key={i} className="space-y-2 border border-gold-deep/30 p-2 text-sm"><label className="block">Attacco {i+1}<select aria-label={"Attacco forma "+(i+1)} className={field} value={row.profileId} disabled={kind==="multiattack"} onChange={e=>setRow(i,{...empty(),profileId:e.target.value})}><option value="">Scegli un attacco</option>{allowedProfiles.map(p=><option key={p.id} value={p.id}>{p.name} · {p.attackBonus>=0?"+":""}{p.attackBonus} · {p.range} m{p.longRange?"/"+p.longRange:""}</option>)}</select></label>
 {profile&&<><label className="block text-xs">Bersaglio effettivo<input className={field} maxLength={100} value={row.targetName} onChange={e=>setRow(i,{targetName:e.target.value})}/></label>
 <label className="block text-xs">Tipo di bersaglio<select className={field} value={row.targetCreature?row.hostileTarget?"hostile":"creature":"object"} onChange={e=>setRow(i,{targetCreature:e.target.value!=="object",hostileTarget:e.target.value==="hostile",targetType:"other"})}><option value="hostile">Creatura ostile</option><option value="creature">Altra creatura</option><option value="object">Oggetto</option></select></label>
 {row.targetCreature&&<label className="block text-xs">Natura della creatura<select className={field} value={row.targetType} onChange={e=>setRow(i,{targetType:e.target.value})}><option value="other">Altra</option><option value="fiend">Immondo</option><option value="undead">Non morto</option></select></label>}
 <label className="block text-xs">Circostanze esterne del tiro<select className={field} value={row.rollMode} onChange={e=>setRow(i,{rollMode:e.target.value,second:"",outcome:"",damageRolls:[],radiantRolls:[],furyRolls:[]})}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>
 <label className="block text-xs">Primo d20<input type="number" min="1" max="20" inputMode="numeric" className={field} value={row.roll} onChange={e=>setRow(i,{roll:e.target.value,outcome:"",damageRolls:[]})}/></label>
 {effective.reckless&&<p className="text-xs text-gold">Attacco Irruento: {effective.mode==="advantage"?"vantaggio":"vantaggio e svantaggio si annullano"}</p>}{effective.mode!=="normal"&&<label className="block text-xs">Secondo d20<input type="number" min="1" max="20" inputMode="numeric" className={field} value={row.second} onChange={e=>setRow(i,{second:e.target.value,outcome:"",damageRolls:[]})}/></label>}
 <label className="block text-xs">CA effettiva (se nota)<input type="number" min="1" max="99" inputMode="numeric" className={field} value={row.ac} onChange={e=>setRow(i,{ac:e.target.value,outcome:"",damageRolls:[]})}/></label>
 {!row.ac&&<label className="block text-xs">Esito al tavolo (se non è automatico)<select className={field} value={row.outcome} onChange={e=>setRow(i,{outcome:e.target.value,damageRolls:[]})}><option value="">Scegli</option><option value="hit">Colpito</option><option value="miss">Mancato</option><option value="critical">Critico</option></select></label>}
 {preview&&<p className="text-gold" data-testid="wild-attack-preview">d20 {preview.natural} · totale {preview.total} · {outcomeText[preview.outcome]}{preview.diceCount?" · "+preview.diceCount+"d"+profile.sides+(preview.fixed?(preview.fixed>0?"+":"")+preview.fixed:"")+" "+profile.damageType:""}</p>}
 {preview?.diceCount>0&&<details><summary className="cursor-pointer text-gold">Dadi danno effettivi (facoltativi)</summary>{Array.from({length:preview.diceCount},(_,j)=><label className="block text-xs" key={j}>d{profile.sides} · {j+1}<input type="number" inputMode="numeric" min="1" max={profile.sides} className={field} value={row.damageRolls[j]??""} onChange={e=>{const dice=Array.from({length:preview.diceCount},(_,k)=>row.damageRolls[k]??"");dice[j]=e.target.value;setRow(i,{damageRolls:dice});}}/></label>)}</details>}
 {preview?.improved>0&&<details><summary className="cursor-pointer text-gold">Punizione Divina Migliorata · {preview.improved}d8 radioso</summary>{Array.from({length:preview.improved},(_,j)=><label className="block text-xs" key={j}>d8 radioso · {j+1}<input type="number" inputMode="numeric" min="1" max="8" className={field} value={row.radiantRolls[j]??""} onChange={e=>{const dice=Array.from({length:preview.improved},(_,k)=>row.radiantRolls[k]??"");dice[j]=e.target.value;setRow(i,{radiantRolls:dice});}}/></label>)}</details>}
 {fury&&<div className="border border-gold-deep/40 p-2 space-y-2"><strong className="text-gold">Furia Divina · {fury.count}d6+{fury.bonus}</strong>{!fury.type&&<label className="block text-xs">Tipo di danno permanente<select className={field} value={row.furyChoice} onChange={e=>setRow(i,{furyChoice:e.target.value})}><option value="">Scegli</option><option value="radioso">Radioso</option><option value="necrotico">Necrotico</option></select></label>}{Array.from({length:fury.count},(_,j)=><label className="block text-xs" key={j}>d6 Furia Divina · {j+1}<input type="number" inputMode="numeric" min="1" max="6" className={field} value={row.furyRolls[j]??""} onChange={e=>{const dice=Array.from({length:fury.count},(_,k)=>row.furyRolls[k]??"");dice[j]=e.target.value;setRow(i,{furyRolls:dice});}}/></label>)}</div>}
 {profile.manualRider&&<p className="text-xs text-amber-200">Il calcolo copre il danno principale; ulteriori effetti, danni o tiri salvezza sono nella descrizione della forma.</p>}</>}
 </div>;})}
 <Button type="button" className="w-full bg-gold text-obsidian" disabled={blocked||previews.some(x=>!x)||!diceValid||!furyValid||!radiantValid||(kind==="opportunity"&&selectedRows.some(r=>!r.targetCreature||!r.hostileTarget))} onClick={apply}>REGISTRA ATTACCHI DELLA FORMA</Button>
 </>:<p className="text-xs text-muted-foreground">{missing&&!catalog&&!sourceError?"Verifica dei dati degli attacchi…":"Nessun attacco di questa forma ha dati strutturati verificabili."}</p>}
 <details><summary className="text-xs cursor-pointer text-gold">Altre azioni della forma</summary><p className="text-xs">Per capacità speciali non ancora automatizzate, registra l’azione realmente effettuata al tavolo. Non si aggiungono danni o attacchi fittizi.</p><Button type="button" variant="outline" disabled={disabled||Boolean(actionBlock(attrs,"action"))||classIncapacitated(attrs)} onClick={()=>{try{onChange(consumeTurnAction(attrs,"action"));}catch(e){toast.error(e.message);}}}>REGISTRA AZIONE SPECIALE</Button></details>
 </section>;
}
