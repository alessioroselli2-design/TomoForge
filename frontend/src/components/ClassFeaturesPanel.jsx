import useAttunedSpellbooks from "@/lib/useAttunedSpellbooks";
import {arcaneRecoveryBudget} from "@/lib/arcaneGrimoireRules";
import StrokeLuckPanel from "@/components/StrokeLuckPanel";
import DivineSensePanel from "@/components/DivineSensePanel";
import PaladinAuraPanel from "@/components/PaladinAuraPanel";
import BardCountercharmPanel from "@/components/BardCountercharmPanel";
import {giftEverLiving} from "@/lib/warlockInvocationFeatures";
import {wildBarbarian,wildBarbRageStart} from "@/lib/wildMagicBarbarian";
import {WildBarbEffectInputs} from "@/components/WildBarbarianPanel";
import {layLastResult} from "@/lib/paladinLayOnHands";
import LayOnHandsInputs from "@/components/LayOnHandsInputs";
import TurnUndeadPanel from "@/components/TurnUndeadPanel";
import {exhaustionEffectiveHPMax} from "@/lib/exhaustionRules";
import {battlerager,battleragerRage} from "@/lib/battlerager";
import OptionalBarbarianPanel from "@/components/OptionalBarbarianPanel";
import {pounceInfo} from "@/lib/optionalBarbarian";
import WildCompanionPanel from "@/components/WildCompanionPanel";
import OptionalDivinePowerPanel from "@/components/OptionalDivinePowerPanel";
import {giantBarbarian,giantHeldWeapons,giantElements} from "@/lib/giantBarbarian";
import {berserker} from "@/lib/berserkerRules";
import {beastBarbarian} from "@/lib/beastBarbarian";
import {deathStrikeMultiplier} from "@/lib/assassinRules";
import MoonHealingPanel from "@/components/MoonHealingPanel";
import {DivineFuryChoicePanel,ZealousPresencePanel} from "@/components/ZealotPanel";
import PanachePanel from "@/components/PanachePanel";
import BardLorePanel from "@/components/BardLorePanel";
import {rangerTerrains,rangerAwarenessRange} from "@/lib/rangerExploration";
import BattleMasterPanel from "@/components/BattleMasterPanel";
import {stillnessConditions} from "@/lib/classExtensions";
import TinkeringPanel from "@/components/TinkeringPanel";
import ClassRuleCoverage from "@/components/ClassRuleCoverage";
import DivineChannelPanel from "@/components/DivineChannelPanel";
import {MetamagicPanel,PassiveRulesPanel,InvocationPanel,WarlockPactPanel,FightingStylesPanel} from "@/components/AdvancedClassPanel";
import React from "react";
import {Button} from "@/components/ui/button";
import {Sparkles} from "lucide-react";
import {toast} from "sonner";
import {gameClassContexts,classFeatures,classState,featurePool,featureBlock,applyClassFeature,adjustClassPool,classEndActive,sustainRage,classSlotRows,removeClassItem} from "@/lib/classFeatures";
import ArtificerInfusions from "@/components/ArtificerInfusions";
import WildShapePicker,{FormStats} from "@/components/WildShapePicker";
import {activeWildForm} from "@/lib/wildShapeRules";
import {eligibleSmite,smiteDice,sneakDice,sneakCandidates} from "@/lib/combatActions";
import {actionBlock,turnState} from "@/lib/turnActions";
const field="w-full border border-gold-deep/40 rounded-none bg-input p-2 text-base";
const button="w-full bg-gold text-obsidian";
const recoveryLabel={breve:"Riposo breve o lungo",lungo:"Riposo lungo"};
const labels={bonus:"Azione bonus",action:"Azione",reaction:"Reazione"};
function Feature({f,attrs,refs,disabled,apply,context,state,catalog,dynamic,compact=false}){
 const [form,setForm]=React.useState({});
 const [open,setOpen]=React.useState(false);
 const arcaneItems=useAttunedSpellbooks(attrs,open&&f.id==="arcane"&&context.edition==="2014");
 const layLast=f.id==="lay"&&context.edition==="2014"?layLastResult(attrs):null;
 const [notice,setNotice]=React.useState("");
 const set=(key,value)=>setForm(old=>({...old,[key]:value}));
 let pool=null,error="";
 try{pool=featurePool(attrs,f);}catch(e){error=e.message;}
 let block=error||featureBlock(attrs,f,refs,catalog);
 const activeId=f.mode==="rage"?"rage":f.mode==="wild"?"wild":f.mode==="awareness"?"awareness":f.id==="fighting-spirit"?"fighting-spirit":f.activeId??null;
 const active=state.active[activeId];
 const slots=classSlotRows(attrs),available=slots.filter(r=>r.used<r.total&&(f.mode!=="awareness"||r.recovery==="lungo"||r.origin==="tf:sorcery"));
 const slotChoices=Array.from(available.reduce((m,r)=>{const key=r.level+":"+(r.recovery==="breve"?"pact":"ordinary");const old=m.get(key);if(old){old.available+=r.total-r.used;old.total+=r.total;}else m.set(key,{...r,available:r.total-r.used});return m;},new Map()).values());
 const items=state.items[f.id]||[];
 let smites=[],sneaks=[];try{if(f.mode==="smite")smites=eligibleSmite(attrs);if(f.mode==="sneak")sneaks=sneakCandidates(attrs);}catch{}
 const sharedStarry=f.id==="wild-shape"&&context.edition==="2014"&&["circolo delle stelle","circle of stars","circle of the stars"].includes(context.sub);
 const beastRage=f.mode==="rage"&&beastBarbarian(attrs,refs),berserkerRage=f.mode==="rage"&&berserker(attrs,refs);
 const giantRage=f.mode==="rage"?giantBarbarian(attrs,refs):null;
 const wildBarbRage=f.mode==="rage"?wildBarbarian(attrs,refs):null;
 let wildBarbRageError="";if(wildBarbRage&&open&&!active)try{wildBarbRageStart(attrs,{...form.wildBarb,catalog},refs);}catch(e){wildBarbRageError=e.message;}
 let pounce=null;try{if(f.mode==="rage")pounce=pounceInfo(attrs,refs,dynamic,catalog);}catch(e){block=block||e.message;}
 const needsTempChoice=f.id==="reckless"&&battlerager(attrs,refs)?.level>=6&&battleragerRage(attrs,refs)&&Number(attrs.pf_temporanei??0)>0;
 const simple=!needsTempChoice&&!pounce?.enabled&&!giantRage&&!beastRage&&!berserkerRage&&!wildBarbRage&&(f.mode==="extension"&&f.input==="none"||!f.mode||["rage","surge","once","sneak","divine-sense"].includes(f.mode)||f.mode==="martial");
 const label=f.mode==="surge"?"OTTIENI AZIONE AGGIUNTIVA":f.mode==="once"?"REGISTRA":f.mode==="rage"?"ENTRA IN IRA":f.mode==="pact"?"":f.mode==="sorcery"&&compact?"CONVERTI PUNTI / SLOT":"USA "+f.label.toUpperCase();
 const smiteDefault=()=>smites[0]?.index;
 const use=()=>{
  const input={...form,catalog,dynamic,attunedSpellbooks:arcaneItems.loaded,attack:form.attack??(f.mode==="sneak"?sneaks[0]?.index:smiteDefault()),slot:form.slot??String(available[0]?.i??""),choice:form.choice??f.choices?.[0],target:form.target??"self",direction:form.direction??"slot",level:form.level??"1"};
  if(apply(a=>applyClassFeature(a,f.id,input,refs))){
   if(f.mode==="smite"){const slot=available.find(r=>String(r.i)===String(input.slot));const hit=smites.find(r=>r.index===Number(input.attack));setNotice("Danni radiosi aggiuntivi: "+smiteDice(hit,slot?.level??1)+"d8"+(deathStrikeMultiplier(hit)===2?" · raddoppia il totale di questi danni per Colpo Mortale.":"."));}
   else if(f.mode==="lay"&&context.edition==="2014"&&form.layMode==="cure")setNotice("Afflizioni curate; riserva aggiornata.");
   else if(f.mode==="sorcery")setNotice(input.direction==="slot"?"Slot di livello "+input.level+" creato.": "Conversione in punti stregoneria completata.");
   else if(f.mode==="sneak")setNotice("Attacco Furtivo registrato: "+sneakDice(attrs,context.level,input.attack)+"d6"+(deathStrikeMultiplier(sneaks.find(r=>r.index===Number(input.attack)))===2?" · raddoppia il totale di questi danni per Colpo Mortale.":"."));
   else setNotice(f.label+": utilizzo registrato.");
   setOpen(false);setForm({});
  }
 };
 const selector=<label className="block text-sm text-gold">Slot<select className={field} value={form.slot??String(available[0]?.i??"")} onChange={e=>set("slot",e.target.value)}>{slotChoices.length?slotChoices.map(r=><option key={r.i} value={r.i}>Livello {r.level}{r.recovery==="breve"&&Array.isArray(attrs.livelli_classi)?" · Patto":""} · {r.available} disponibili</option>):<option value="">Nessuno slot disponibile</option>}</select></label>;
 const attackNeeded=context.edition==="2014"&&f.id==="ki"&&(form.choice??f.choices?.[0])==="Raffica di Colpi"&&!turnState(attrs).attackAction;
 return <div data-testid={"class-feature-"+f.id} className={compact?"space-y-1.5 border border-gold-deep/40 bg-obsidian/50 p-2.5":"space-y-2 border border-gold-deep/40 bg-obsidian/50 p-3"}>
  <div className="flex items-start justify-between gap-2"><div><h4 className="font-heading text-lg text-gold">{f.label}</h4><p className="text-xs text-muted-foreground">{[labels[f.action],pool&&pool.total!==Infinity?(f.partial?"1 al riposo breve · tutti al lungo":recoveryLabel[f.recovery]):null].filter(Boolean).join(" · ")}</p></div>{pool&&!sharedStarry&&<strong data-testid={"class-pool-"+f.id} className="shrink-0 text-xl text-gold tabular-nums">{pool.total===Infinity?"∞":pool.available+"/"+pool.total}</strong>}</div>
  {(!compact||open)&&<p className="text-sm">{f.id==="arcane"&&open?"Dopo un riposo breve, recupera slot fino al budget indicato, nessuno superiore al 5° livello.":f.details}</p>}
  {f.mode==="pact"&&<p className="font-heading text-gold">{slots.filter(r=>r.recovery==="breve").map(r=>r.total-r.used+"/"+r.total+" · liv. "+r.level).join(" · ")||"Controlla gli slot nel grimorio."}</p>}
  {activeId==="countercharm"&&active&&<BardCountercharmPanel attrs={attrs} refs={refs} disabled={disabled} apply={apply}/>}
  {activeId==="divine-sense"&&active&&<DivineSensePanel attrs={attrs} refs={refs} disabled={disabled} apply={apply}/>}
 {active&&<div className="space-y-2 border-y border-gold-deep/30 py-2"><p className="text-sm text-gold">{active.name} · {active.rounds} round rimanenti</p>{activeId==="rage"&&context.level<15&&<Button type="button" variant="outline" className="w-full" disabled={disabled||active.sustained} onClick={()=>apply(sustainRage)}> {active.sustained?"IRA MANTENUTA":context.edition==="2024"?"HO ATTACCATO / PROVOCATO TS":"HO ATTACCATO UN NEMICO"} </Button>}{activeId==="rage"&&context.edition==="2024"&&context.level<15&&!active.sustained&&<Button type="button" variant="outline" disabled={disabled||Boolean(actionBlock(attrs,"bonus"))} onClick={()=>apply(a=>sustainRage(a,true))}>MANTIENI IRA (AZIONE BONUS)</Button>}{activeId==="wild"&&(activeWildForm(attrs)?<><FormStats record={{...active.form,hp:exhaustionEffectiveHPMax(attrs,active.form.hp,true)}} hp={Math.min(active.hp,exhaustionEffectiveHPMax(attrs,active.form.hp,true))} attrs={attrs}/><MoonHealingPanel attrs={attrs} refs={refs} context={context} disabled={disabled} apply={apply}/></>:<p className="text-xs text-muted-foreground">Forma salvata in una versione precedente, senza dati del manuale. Termina la forma per selezionarne una verificata.</p>)}<Button type="button" variant="outline" disabled={disabled||(["rage","wild"].includes(activeId)&&Boolean(actionBlock(attrs,"bonus")))} onClick={()=>apply(a=>classEndActive(a,activeId))}>TERMINA {["awareness","fighting-spirit","countercharm","divine-sense"].includes(activeId)?"EFFETTO":"(AZIONE BONUS)"}</Button></div>}
  {f.mode==="arcanum"&&items.length>0&&<p className="text-sm text-gold">Arcanum scelto: {items[0]}</p>}{f.mode!=="arcanum"&&items.map((name,i)=><div key={i} className="flex items-center justify-between gap-2 text-sm"><span>{name}</span><button type="button" disabled={disabled} onClick={()=>apply(a=>removeClassItem(a,f.id,i))} className="underline text-xs">Rimuovi</button></div>)}
  {!["pact","arcanum","check-event","attack-event","spell-event","omen-event","damage-event"].includes(f.mode)&&!active&&<>
   {f.mode==="sneak"&&sneaks.length>1&&<label className="block text-sm text-gold">Colpo a cui aggiungere i danni<select className={field} value={form.attack??sneaks[0]?.index} onChange={e=>set("attack",e.target.value)}>{sneaks.map(r=><option key={r.index} value={r.index}>{r.weapon} · #{r.index+1}{r.key==="sneak-reaction"?" · altro turno":r.key==="sneak-scout"?" · Colpo Improvviso":""}{r.scoutTarget?" · "+r.scoutTarget:""}</option>)}</select></label>}
   {simple?<Button type="button" data-testid={"class-use-"+f.id} className={button} disabled={disabled||Boolean(block)} onClick={use}>{label}</Button>:!open?<Button type="button" data-testid={"class-open-"+f.id} className={button} disabled={disabled||Boolean(block)} onClick={()=>setOpen(true)}>{label}</Button>:<div className="space-y-3 border-t border-gold-deep/35 pt-3">
    {f.mode==="wild"?<WildShapePicker context={context} attrs={attrs} availableUses={pool?.available??0} disabled={disabled||Boolean(block)} onActivate={(recordId,catalog)=>{if(apply(a=>applyClassFeature(a,f.id,{recordId,catalog},refs))){setOpen(false);setForm({});}}} onCancel={()=>setOpen(false)}/>:<>
    {f.mode==="extension"&&f.input==="healing-dice"&&<><label className="block text-sm text-gold">Quanti d6 usi?<input className={field} type="number" inputMode="numeric" min="1" max={Math.min(f.diceLimit??0,pool?.available??0)} value={form.dice??""} onChange={e=>set("dice",e.target.value)}/></label>{form.target!=="ally"&&giftEverLiving(attrs,refs)?<p className="text-gold">Dono degli Imperituri: d6 di cura massimizzati.</p>:<label className="block text-sm text-gold">Somma dei d6<input className={field} type="number" inputMode="numeric" min={Number(form.dice)||1} max={6*(Number(form.dice)||1)} value={form.amount??""} onChange={e=>set("amount",e.target.value)}/></label>}<label className="block text-sm text-gold">Bersaglio<select className={field} value={form.target??"self"} onChange={e=>set("target",e.target.value)}><option value="self">Me stesso</option><option value="ally">Alleato</option></select></label>{form.target==="ally"&&<><label className="block text-sm">Creatura visibile<input className={field} maxLength="100" value={form.allyName??""} onChange={e=>set("allyName",e.target.value)}/></label><label className="block text-sm">Distanza (m)<input className={field} type="number" min="0" max={f.id==="dreams-balm"?36:18} value={form.allyDistance??""} onChange={e=>set("allyDistance",e.target.value)}/></label><label className="block"><input type="checkbox" checked={form.allyVisible===true} onChange={e=>set("allyVisible",e.target.checked)}/> Visibile</label></>}</>}
    {f.mode==="extension"&&f.input==="end-condition"&&<label className="block text-sm text-gold">Condizione<select className={field} value={form.effect??""} onChange={e=>set("effect",e.target.value)}><option value="">Scegli condizione</option>{stillnessConditions(attrs).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
    {f.mode==="extension"&&f.input==="end-spell"&&<label className="block text-sm text-gold">Incantesimo<select className={field} value={form.effect??""} onChange={e=>set("effect",e.target.value)}><option value="">Scegli incantesimo</option>{(attrs.effetti_attivi||[]).filter(r=>r.kind==="spell").map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
    {berserkerRage&&<label className="block"><input type="checkbox" checked={form.frenzy===true} onChange={e=>set("frenzy",e.target.checked)}/> Entra in Frenesia (1 livello di indebolimento alla fine dell’Ira)</label>}
    {giantRage&&<div className="space-y-1 border p-2"><label className="block text-sm">Spazio per la crescita<select className={field} value={form.giantRoom===undefined?"":form.giantRoom?"yes":"no"} onChange={e=>set("giantRoom",e.target.value===""?undefined:e.target.value==="yes")}><option value="">Scegli circostanza effettiva</option><option value="yes">Spazio sufficiente</option><option value="no">Spazio insufficiente</option></select></label>{giantRage.level>=14&&form.giantRoom&&<label className="block">Taglia in Ira<select className={field} value={form.giantSize??""} onChange={e=>set("giantSize",e.target.value)}><option value="">Scegli</option><option value="large">Grande</option><option value="huge">Enorme</option></select></label>}
    {giantRage.level>=6&&<><label className="block">Mannaia Elementale · arma impugnata<select className={field} value={form.giantWeaponId??""} onChange={e=>set("giantWeaponId",e.target.value)}><option value="">Nessuna infusione</option>{giantHeldWeapons(attrs,catalog,refs).map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>{form.giantWeaponId&&<label className="block">Elemento<select className={field} value={form.giantElement??""} onChange={e=>set("giantElement",e.target.value)}><option value="">Scegli danno</option>{giantElements.map(e=><option key={e}>{e}</option>)}</select></label>}</>}</div>}
    {pounce?.enabled&&pounce.maximum!==null&&<label className="block text-sm text-gold">Balzo Istintivo · movimento aggiuntivo (max {pounce.maximum} m)<input className={field} type="number" min="0" max={pounce.maximum} step="any" value={form.pounceDistance??""} onChange={e=>set("pounceDistance",e.target.value)}/><span className="block text-xs text-muted-foreground">Indica i metri effettivi di movimento spesi, contando il costo del terreno; lascia vuoto per non muoverti.</span></label>}
    {wildBarbRage&&<><WildBarbEffectInputs attrs={attrs} refs={refs} catalog={catalog} value={form.wildBarb??{}} onChange={v=>set("wildBarb",v)} disabled={disabled}/>{wildBarbRageError&&<p className="text-xs text-amber-200">{wildBarbRageError}</p>}</>}
    {beastRage&&<label className="block text-sm text-gold">Forma della Bestia<select className={field} value={form.beastForm??""} onChange={e=>set("beastForm",e.target.value)}><option value="">Scegli per questa Ira</option><option value="bite">Morso</option><option value="claws">Artigli</option><option value="tail">Coda</option></select></label>}
    {f.id==="reckless"&&battlerager(attrs,refs)?.level>=6&&battleragerRage(attrs,refs)&&Number(attrs.pf_temporanei??0)>0&&<label className="block text-sm">Trasporto Irruento · PF temporanei<select className={field} value={form.battleragerTempChoice??""} onChange={e=>set("battleragerTempChoice",e.target.value)}><option value="">Scegli</option><option value="keep">Conservo i PF temporanei attuali</option><option value="replace">Sostituisco con i PF di Trasporto Irruento</option></select></label>}
    {f.mode==="choice"&&<label className="block text-sm text-gold">Opzione<select className={field} value={form.choice??f.choices[0]} onChange={e=>set("choice",e.target.value)}>{f.choices.map(v=><option key={v}>{v}</option>)}</select></label>}
    {f.id==="ki"&&context.edition==="2014"&&form.choice==="Passo del Vento"&&<label className="block text-sm">Movimento<select className={field} value={form.windAction??""} onChange={e=>set("windAction",e.target.value)}><option value="">Scegli azione bonus</option><option value="dash">Scatto</option><option value="disengage">Disimpegno</option></select></label>}
    {f.mode==="lay"&&context.edition==="2014"&&<LayOnHandsInputs attrs={attrs} form={form} set={set} pool={pool} disabled={disabled}/>}
    {f.mode==="heal-d10"&&giftEverLiving(attrs,refs)&&<p className="text-gold">Dono degli Imperituri: d10 di cura massimizzato a 10.</p>}{((f.mode==="heal-d10"&&!giftEverLiving(attrs,refs))||f.mode==="lay"&&context.edition!=="2014")&&<label className="block text-sm text-gold">{f.mode==="heal-d10"?"Risultato del d10":"Punti da spendere"}<input type="number" inputMode="numeric" min="1" max={f.mode==="heal-d10"?10:pool?.available??100} className={field} value={form.amount??""} onChange={e=>set("amount",e.target.value)}/></label>}
    {f.mode==="lay"&&context.edition!=="2014"&&<label className="block text-sm text-gold">Bersaglio<select className={field} value={form.target??"self"} onChange={e=>set("target",e.target.value)}><option value="self">Me stesso (aggiorna PF)</option><option value="ally">Alleato (cura al tavolo)</option></select></label>}
    {f.mode==="hunter-mark"&&<label className="block text-sm text-gold">Bersaglio<input className={field} maxLength={100} value={form.name??""} onChange={e=>set("name",e.target.value)}/></label>}
    {f.mode==="smite"&&smites.length>1&&<label className="block text-sm text-gold">Colpo<select className={field} value={form.attack??smiteDefault()} onChange={e=>set("attack",e.target.value)}>{smites.map(r=><option key={r.index} value={r.index}>{r.weapon} · {r.outcome==="critical"?"Critico":"Colpito"}</option>)}</select></label>}
    {["smite","awareness"].includes(f.mode)&&selector}
    {f.mode==="awareness"&&<><label className="block text-sm text-gold">Terreno attuale<select className={field} value={form.terrain??""} onChange={e=>set("terrain",e.target.value)}><option value="">Altro / non noto</option>{rangerTerrains.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><p className="text-xs text-gold">Portata: {rangerAwarenessRange(attrs,form.terrain,refs)===1?"1 miglio":"6 miglia"}. Il Master comunica la presenza delle creature, non numero o posizione.</p></>}

    {attackNeeded&&<p className="text-xs text-amber-200">Registra prima l’azione Attacco nel turno.</p>}
    {f.mode==="sorcery"&&<><select aria-label="Conversione" className={field} value={form.direction??"slot"} onChange={e=>set("direction",e.target.value)}><option value="slot">Punti → slot</option><option value="points">Slot → punti</option></select>{(form.direction??"slot")==="points"?selector:<select aria-label="Livello dello slot da creare" className={field} value={form.level??"1"} onChange={e=>set("level",e.target.value)}>{[2,3,5,6,7].map((n,i)=><option key={i} value={i+1}>Livello {i+1} · {n} punti</option>)}</select>}</>}
    {f.mode==="eldritch-master"&&<label className="block text-sm text-gold">Secondi effettivi di supplica<input type="number" inputMode="numeric" min="60" max="86400" className={field} value={form.seconds??""} onChange={e=>set("seconds",e.target.value)}/></label>}
    {f.mode==="arcane"&&<>{slots.filter(r=>r.used&&r.level<=5&&r.recovery==="lungo"&&!r.origin).map(r=><label key={r.i} className="block text-sm text-gold">Liv. {r.level} · {r.used} consumati<input type="number" inputMode="numeric" min="0" max={r.used} className={field} value={form.recover?.[r.i]??"0"} onChange={e=>set("recover",{...form.recover,[r.i]:e.target.value})}/></label>)}<p className="text-xs text-muted-foreground">Budget: {arcaneRecoveryBudget(attrs,context,dynamic,arcaneItems.loaded)} livelli di slot.</p>{arcaneItems.status==="loading"&&<p className="text-xs">Verifica grimorio in sintonia…</p>}</>}
    <Button type="button" data-testid={"class-use-"+f.id} className={button} disabled={disabled||Boolean(block)||f.id==="arcane"&&arcaneItems.status==="loading"||attackNeeded||needsTempChoice&&!form.battleragerTempChoice||beastRage&&!form.beastForm||Boolean(wildBarbRageError)||giantRage&&(form.giantRoom===undefined||form.giantRoom&&giantRage.level>=14&&!form.giantSize||form.giantWeaponId&&!form.giantElement)} onClick={use}>USA PRIVILEGIO</Button><Button type="button" variant="outline" className="w-full" onClick={()=>setOpen(false)}>ANNULLA</Button></>}
   </div>}
  </>}
  {block&&!active&&f.mode!=="pact"&&<p className="text-xs text-amber-200">{block}</p>}
  {layLast&&<p data-testid="lay-last-result" className="text-xs text-muted-foreground">Ultimo utilizzo: {layLast.target} · {layLast.points} punti {layLast.mode==="cure"?"· "+layLast.cured.map(r=>r.name).join(", "):"per guarire PF"}.</p>}
  {notice&&<p role="status" className="text-sm text-gold">{notice}</p>}
  {compact&&!open&&<details className="text-xs text-muted-foreground"><summary className="cursor-pointer">Come funziona</summary><p className="mt-1">{f.details}</p></details>}
  {pool&&!sharedStarry&&pool.total!==Infinity&&<details className="text-xs text-muted-foreground"><summary>Correggi utilizzi</summary><div className="mt-2 flex gap-2"><Button type="button" size="sm" variant="outline" disabled={disabled||pool.available===0} onClick={()=>apply(a=>adjustClassPool(a,f,1))}>−1</Button><Button type="button" size="sm" variant="outline" disabled={disabled||pool.used===0} onClick={()=>apply(a=>adjustClassPool(a,f,-1))}>+1</Button></div></details>}
 </div>;
}
export default function ClassFeaturesPanel({attributes,sourceRefs,disabled,onChange,catalog,dynamic,compact=false}){
 const contexts=gameClassContexts(attributes,sourceRefs);
 if(!contexts.length)return attributes.classe?<p className="text-xs text-muted-foreground">Composizione non ancora supportata o livelli non validi: i privilegi non vengono applicati automaticamente.</p>:null;
 let state,error="";
 try{state=classState(attributes);}catch(e){error=e.message;}
 const features=classFeatures(attributes,sourceRefs);
 const apply=fn=>{if(disabled)return false;try{const patch=fn(attributes);if(Object.keys(patch).length)onChange(patch);return true;}catch(e){toast.error(e.message);return false;}};
 return <section data-testid="class-features" className={compact?"space-y-2":"space-y-3 border border-gold-deep/65 bg-card/80 p-3 sm:p-4"}>
  <h3 className="flex items-center gap-2 font-heading text-lg text-gold"><Sparkles className="w-4 h-4"/> {contexts.length===1?"Privilegi di "+contexts[0].name:"Privilegi multiclasse"}</h3>
  {!compact&&contexts.length===1&&<p className="text-xs text-muted-foreground">Livello {contexts[0].level} · Regole {contexts[0].edition} · Si sbloccano con il livello.</p>}
  {error?<p role="alert" className="text-sm text-amber-200">{error}</p>:features.length?contexts.map(context=><div key={context.id} className="space-y-2">{contexts.length>1&&<h4 className="font-heading text-gold">{context.name} · Livello {context.level}</h4>}{features.filter(f=>f.classId===context.id&&!f.id.startsWith("wild-barb-")&&!(f.id==="superiority-adept"&&features.some(x=>x.id==="superiority"))&&!(f.id==="superiority-technique"&&features.some(x=>["superiority","superiority-adept"].includes(x.id)))&&!['spell-event','omen-event','optional-divine-power','ranger-tireless-event','ranger-optional-event'].includes(f.mode)).map(f=>f.id==="channel"&&context.id==="cleric"&&context.edition==="2014"?<TurnUndeadPanel key="turn-undead" attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>:f.id==="zealous-presence"?<ZealousPresencePanel key="zealous-presence" attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>:["superiority","superiority-adept","superiority-technique"].includes(f.id)?<BattleMasterPanel key="superiority" attrs={attributes} catalog={catalog} refs={sourceRefs} dynamic={dynamic} disabled={disabled} onChange={onChange}/>:f.id==="tinker"?<TinkeringPanel key="tinker" attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={disabled} onChange={onChange}/>:f.id==="infuse"?<ArtificerInfusions key="infuse" attrs={attributes} catalog={catalog} refs={sourceRefs} dynamic={dynamic} disabled={disabled} onChange={onChange}/>:<Feature key={context.id+":"+context.edition+":"+context.level+":"+f.id} f={f} attrs={attributes} refs={sourceRefs} disabled={disabled} apply={apply} context={context} state={state} catalog={catalog} dynamic={dynamic} compact={compact}/>)}</div>):<p className="text-sm text-muted-foreground">Nessun privilegio attivo automatizzato a questo livello per queste regole. Gli incantesimi e le risorse manuali restano disponibili.</p>}
  <DivineFuryChoicePanel attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>
  <PanachePanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>
  <BardLorePanel attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>
  <OptionalBarbarianPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} catalog={catalog} disabled={disabled} onChange={onChange}/>
  <WildCompanionPanel attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>
  <OptionalDivinePowerPanel attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>
  <DivineChannelPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={disabled} onChange={onChange}/>
  <FightingStylesPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={disabled} apply={apply}/>
  <MetamagicPanel attrs={attributes} refs={sourceRefs} disabled={disabled} apply={apply}/>
  <WarlockPactPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={disabled} apply={apply}/>
  <InvocationPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={disabled} apply={apply}/>
  <StrokeLuckPanel attrs={attributes} refs={sourceRefs} disabled={disabled} apply={apply}/>
  <PaladinAuraPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={disabled} apply={apply}/>
  <PassiveRulesPanel attrs={attributes} refs={sourceRefs}/>
  <ClassRuleCoverage attrs={attributes} catalog={catalog} refs={sourceRefs}/>
 </section>;
}
