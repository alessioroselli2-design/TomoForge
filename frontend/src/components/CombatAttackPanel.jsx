import {criticalThreshold} from "@/lib/advancedClassRules";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {gameClassContexts,classIncapacitated,classState,sustainRage} from "@/lib/classFeatures";
import {ownedWeapons,isWeaponMelee,isWeaponRanged} from "@/lib/classPlayCatalog";
import {attackRemaining,attackLedger,recordClassAttack,attackCapacity,bonusAttackOptions,stunningStrikeOptions,stunningStrike,pairedWeapons} from "@/lib/combatActions";
import {actionBlock,recordAttackAction,turnState} from "@/lib/turnActions";
const field="w-full min-h-11 border border-gold-deep/40 rounded-none bg-input p-2 text-base";
const outcomes={miss:"Mancato",hit:"Colpito",critical:"Critico"};
export default function CombatAttackPanel({attributes,sourceRefs,catalog,disabled,onChange}){
 const contexts=gameClassContexts(attributes,sourceRefs),context=contexts.find(r=>["rogue","paladin","monk"].includes(r.id))??contexts[0],hasRogue=contexts.some(r=>r.id==="rogue"),hasPaladin=contexts.some(r=>r.id==="paladin");
 const crit=criticalThreshold(attributes,sourceRefs),champion=crit<20,warPriest=contexts.some(c=>c.id==="cleric"&&c.sub==="dominio della guerra"),samurai=contexts.some(c=>c.id==="fighter"&&c.sub==="samurai"&&c.level>=3);
 const [attackType,setAttackType]=React.useState("action"),[stunIndex,setStunIndex]=React.useState(""),[stunSave,setStunSave]=React.useState(""),[outsideReaction,setOutsideReaction]=React.useState(true);
 const [natural,setNatural]=React.useState("");
 const [open,setOpen]=React.useState(false),[weaponId,setWeapon]=React.useState(""),[mode,setMode]=React.useState("melee"),[roll,setRoll]=React.useState("normal"),[outcome,setOutcome]=React.useState(""),[nearby,setNearby]=React.useState("no"),[target,setTarget]=React.useState("other");
 let dual=false;try{dual=pairedWeapons(attributes,context,catalog).length===2||attackLedger(attributes).length>0||Boolean(turnState(attributes).bonusAttack);}catch{/* invalid saved equipment is reported by the equipment panel */}
 // Detailed facts are necessary only for conditional class privileges. For
 // other classes, Attack is one action (including any Extra Attacks at the
 // table); no invented hit, damage, weapon properties or eligibility.
 if(context?.edition!=="2014"||!["rogue","paladin","monk"].includes(context.id)&&!champion&&!warPriest&&!samurai&&!dual){
  let turn,block="";try{turn=turnState(attributes);block=actionBlock(attributes,"action");}catch(err){block=err.message;}
  const unavailable=disabled||classIncapacitated(attributes)||Boolean(block);
  const attack=()=>{if(unavailable)return;try{onChange({...recordAttackAction(attributes),...(classState(attributes).active.rage?sustainRage(attributes):{})});}catch(err){toast.error(err.message);}};
  return <div data-testid="combat-attack-panel" className="space-y-1">
   <Button type="button" data-testid="play-attack" disabled={unavailable} onClick={attack} className="w-full min-h-11 bg-gold text-obsidian">ATTACCA</Button>
   {turn?.attackAction&&<p role="status" className="text-xs text-gold">Attacco registrato</p>}{attackCapacity(attributes,context,catalog)>1&&<p className="text-xs text-muted-foreground">{attackCapacity(attributes,context,catalog)} attacchi per azione Attacco</p>}
  </div>;
 }
 let remaining=0,attacks=[],error="",bonusOptions=[],stunOptions=[],reactionUsed=true,returnedMissile=null;
 try{reactionUsed=turnState(attributes).reaction;returnedMissile=turnState(attributes).returnedMissile;remaining=attackRemaining(attributes,context,catalog);attacks=attackLedger(attributes);bonusOptions=bonusAttackOptions(attributes,context,catalog);stunOptions=stunningStrikeOptions(attributes,sourceRefs);}catch(e){error=e.message;}
 const selectedBonus=bonusOptions.find(o=>o.key===attackType),weapons=ownedWeapons(attributes,catalog,context).filter(w=>!selectedBonus?.weaponIds||selectedBonus.weaponIds.includes(w.id)),chosen=weapons.find(w=>w.id===weaponId);
 const melee=weaponId==="unarmed"||isWeaponMelee(chosen),ranged=isWeaponRanged(chosen)||chosen?.thrown;
 const setChoice=id=>{setWeapon(id);const w=weapons.find(w=>w.id===id);setMode(id==="unarmed"||isWeaponMelee(w)?"melee":"ranged");};
 const use=()=>{try{onChange(recordClassAttack(attributes,context,catalog,{weaponId,mode,roll,outcome,naturalRoll:natural,nearbyEnemy:nearby==="yes",target,channel:attackType==="action"?"action":attackType==="reaction"?"reaction":"bonus",reactionOutside:outsideReaction,bonusFeature:attackType}));setOpen(false);setOutcome("");setNatural("");setAttackType("action");}catch(e){toast.error(e.message);}};
 return <div className="space-y-2 border-t border-gold-deep/35 pt-3" data-testid="combat-attack-panel">
  <h4 className="font-heading text-gold">Attacchi del turno</h4>
  {returnedMissile&&<div className="flex items-center justify-between gap-2 text-sm border border-border p-2"><span>Proiettile rilanciato</span><strong className="text-gold">{outcomes[returnedMissile.outcome]}</strong></div>}
  {attacks.map((r,i)=><div className="flex items-center justify-between gap-2 text-sm border border-border p-2" key={i}><span>{r.weapon} · {r.mode==="melee"?"Mischia":"Distanza"}</span><strong className={r.outcome==="miss"?"text-muted-foreground":"text-gold"}>{outcomes[r.outcome]}{r.smite?" · Punizione":""}{r.stunning?(r.stunning.save==="failure"?" · Stordito":" · TS riuscito"):""}</strong></div>)}
  {stunOptions.length>0&&<div className="space-y-2 border border-gold-deep/30 p-2"><h4 className="text-sm text-gold">Colpo Stordente · 1 Ki</h4><label className="block text-sm">Colpo<select className={field} value={stunIndex} onChange={e=>setStunIndex(e.target.value)}><option value="">Scegli il colpo</option>{stunOptions.map(r=><option key={r.index} value={r.index}>{r.weapon} · #{r.index+1}</option>)}</select></label><p className="text-xs">TS Costituzione del bersaglio · CD {10+Math.floor((Number(attributes.livello)-1)/4)+Math.floor((Number(attributes.sag)-10)/2)}</p><select className={field} aria-label="Esito del tiro salvezza del bersaglio" value={stunSave} onChange={e=>setStunSave(e.target.value)}><option value="">Esito del TS</option><option value="success">Riuscito</option><option value="failure">Fallito</option></select><Button type="button" className="w-full" disabled={disabled||stunIndex===""||!stunSave} onClick={()=>{try{const r=stunningStrike(attributes,stunIndex,stunSave,sourceRefs);onChange(r.patch);setStunIndex("");setStunSave("");}catch(e){toast.error(e.message);}}}>APPLICA COLPO STORDENTE</Button></div>}
  {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
  {!catalog?<p className="text-sm text-muted-foreground">Attendi il caricamento delle armi verificate.</p>:<>
   {!open?<><Button type="button" data-testid="play-attack" className="w-full min-h-11 bg-gold text-obsidian" disabled={disabled||Boolean(error)||classIncapacitated(attributes)||!remaining} onClick={()=>{setAttackType("action");setOpen(true);}}>ATTACCA ({remaining})</Button>{!reactionUsed&&<Button type="button" variant="outline" className="w-full" disabled={disabled||Boolean(error)||classIncapacitated(attributes)} onClick={()=>{setAttackType("reaction");setOpen(true);}}>ATTACCO DI OPPORTUNITÀ</Button>}{bonusOptions.map(opt=><Button key={opt.key} type="button" variant="outline" className="w-full" disabled={disabled||Boolean(error)||classIncapacitated(attributes)} onClick={()=>{setAttackType(opt.key);if(opt.weaponIds?.length===1)setChoice(opt.weaponIds[0]);else if(opt.weaponIds&&!opt.weaponIds.includes(weaponId))setChoice("");setOpen(true);}}>{opt.label.toUpperCase()} · {opt.remaining>1?opt.remaining+" ATTACCHI BONUS":"ATTACCO BONUS"}</Button>)}</>:<div className="space-y-3">
    {attackType==="reaction"&&<label className="block text-sm text-gold">Quando una creatura visibile esce dalla tua portata<select className={field} value={outsideReaction?"external":"own"} onChange={e=>setOutsideReaction(e.target.value==="external")}><option value="external">Durante il turno di un’altra creatura</option><option value="own">Durante il mio turno</option></select></label>}
    <label className="block text-sm text-gold">Arma<select className={field} value={weaponId} onChange={e=>setChoice(e.target.value)}><option value="">Scegli dall’equipaggiamento</option>{(!selectedBonus?.weaponIds||selectedBonus.weaponIds.includes("unarmed"))&&<option value="unarmed">Colpo senz’armi</option>}{weapons.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
    {!weapons.length&&<p className="text-xs text-muted-foreground">Nessuna arma dell’equipaggiamento riconosciuta nel manuale.</p>}
    {chosen&&<p className="text-xs text-muted-foreground">{chosen.properties} · {chosen.source.title}{chosen.source.page?" p. "+chosen.source.page:""}</p>}
    {melee&&ranged&&<label className="block text-sm text-gold">Modalità<select className={field} value={mode} onChange={e=>setMode(e.target.value)}><option value="melee">Mischia</option><option value="ranged">Lancio</option></select></label>}
    {champion&&<label className="block text-sm text-gold">Risultato naturale del d20 (critico da {crit})<input className={field} type="number" min="1" max="20" value={natural} onChange={e=>setNatural(e.target.value)}/></label>}
    <label className="block text-sm text-gold">Esito del tiro<select className={field} value={outcome} onChange={e=>setOutcome(e.target.value)}><option value="">Scegli esito</option><option value="hit">Colpito</option><option value="miss">Mancato</option><option value="critical">Critico</option></select></label>
    {(hasRogue||samurai)&&<><label className="block text-sm text-gold">Tipo di tiro (fattori esterni)<select className={field} value={roll} onChange={e=>setRoll(e.target.value)}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>{roll==="normal"&&<label className="block text-sm text-gold">Un altro nemico del bersaglio entro 1,5 m<select className={field} value={nearby} onChange={e=>setNearby(e.target.value)}><option value="no">Nessuno o incapacitato</option><option value="yes">Presente e in grado di agire</option></select></label>}</>}
    {hasPaladin&&<label className="block text-sm text-gold">Tipo di bersaglio<select className={field} value={target} onChange={e=>setTarget(e.target.value)}><option value="other">Altra creatura</option><option value="undead">Non morto</option><option value="fiend">Immondo</option></select></label>}
    <Button type="button" className="w-full bg-gold text-obsidian" disabled={disabled||!weaponId||!outcome||(attackType==="action"?!remaining:attackType==="reaction"?reactionUsed||mode!=="melee":!bonusOptions.some(o=>o.key===attackType&&(!o.weaponIds||o.weaponIds.includes(weaponId))))||Boolean(error)||classIncapacitated(attributes)} onClick={use}>REGISTRA ESITO</Button><Button type="button" variant="outline" className="w-full" onClick={()=>setOpen(false)}>ANNULLA</Button>
   </div>}
  </>}
 </div>;
}
