import {starryFlightInfo} from "@/lib/classMovementSpeed";
import {selfBaned} from "@/lib/baneSpellRules";
import {selfShrouded} from "@/lib/shroudSpellRules";
import {heldMonster} from "@/lib/holdMonsterRules";
import {incomingOmenPlan,resolveIncomingOmen} from "@/lib/cosmicOmenIncoming";
import {feralSenses,unseenTargetDisadvantage} from "@/lib/rangerBaseRules";
import WarlockSightInputs from "./WarlockSightInputs";
import {gunnerKnown} from "@/lib/tableCombatFeats";
import {hasAdvanceFeat} from "@/lib/abilityAdvance";
import {giantCloudInvisible} from "@/lib/giantFeatRules";
import {exhaustionAttackDisadvantage} from "@/lib/exhaustionRules";
import {monkStunAdvantage} from "@/lib/monkStunRules";
import FavoredFoePicker from "./FavoredFoePicker";
import {natureVeilActive} from "@/lib/optionalRanger";
import {fadeAwayInvisible} from "@/lib/fadeAwayRules";
import {starMapHeld} from "@/lib/starMapRules";
import {classState,classIncapacitated,classFeatures,featurePool} from "@/lib/classFeatures";
import {activePolymorph} from "@/lib/shapechanger";
import React from "react";
import {Sparkles,Target,Wine,Shield,Hourglass,X} from "lucide-react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {actionBlock,turnState} from "@/lib/turnActions";
import {activeEffects,endEffect,nextRound} from "@/lib/characterLivingCards";
import {readStarryState,STARRY_VARIANTS,STARRY_ID} from "@/lib/transformationState";
import {isStarsCharacter,starryEligibility,starryLevel,sharedWildShape,adjustWildShape,activateStarryForm,starryArcherPlan,resolveStarryArcherAttack,starrySwitchBlocked,switchStarryForm,starryDiceCount,wisdomModifier,starryRollTotal,cosmicOmenAvailable,cosmicOmenState,cosmicOmenLast,cosmicOmenPool,rollCosmicOmen,cosmicOmenBlock,applyCosmicOmen,recordCosmicOmenTableResult} from "@/lib/starryForm";

const forms=[{id:"archer",Icon:Target,summary:"Attacco radiante"},{id:"chalice",Icon:Wine,summary:"Cura aggiuntiva"},{id:"dragon",Icon:Shield,summary:"Prove e concentrazione"}];
const input="h-11 w-full rounded-none border border-gold-deep/50 bg-obsidian px-3 text-base tabular-nums";
const signed=n=>n===null?"?":n>=0?"+"+n:String(n);

function StarryCalculator({attrs,form,dynamic,disabled,refs,onAttack,bonusBlock,catalog}){
 const dragon=form==="dragon",count=dragon?1:starryDiceCount(attrs),flight=dragon?starryFlightInfo(attrs,refs,dynamic,catalog):null;
 const [rolls,setRolls]=React.useState(()=>Array(count).fill("")),[attackInput,setAttackInput]=React.useState({target:"",distance:"",ac:"",first:"",mode:"normal",second:"",extra:"",cover:"none"});
 let plan=null;try{if(form==="archer")plan=starryArcherPlan(attrs,attackInput,refs,dynamic);}catch{}
 let t={};try{t=turnState(attrs);}catch{}
 const veil=(selfShrouded(attrs)||natureVeilActive(attrs,refs)||(fadeAwayInvisible(attrs,refs)||giantCloudInvisible(attrs,refs)))&&attackInput.seesInvisible!==true,stunned=monkStunAdvantage(attrs,attackInput.target)||Boolean(attackInput.target&&heldMonster(attrs,attackInput.target)),adv=attackInput.mode==="advantage"||veil||stunned,exhausted=exhaustionAttackDisadvantage(attrs,refs),feral=feralSenses(attrs,refs),closeRangeAdapted=gunnerKnown(attrs,refs)||hasAdvanceFeat(attrs,"crossbow-expert"),dis=exhausted||attackInput.mode==="disadvantage"||unseenTargetDisadvantage(attrs,{...attackInput,darknessDistance:attackInput.distance,targetCreature:true},refs)||attackInput.adjacentThreat===true&&!closeRangeAdapted,effectiveMode=adv&&dis?"normal":adv?"advantage":dis?"disadvantage":"normal";
 const initial=form==="archer"&&t.starryInitialArcher===true,actualCount=form==="archer"&&plan?plan.dice:count;
 const updateAttack=(k,v)=>setAttackInput(old=>({...old,[k]:v}));
 const luckyFeature=classFeatures(attrs,refs).find(r=>r.id==="lucky"),luckyRemaining=luckyFeature?featurePool(attrs,luckyFeature).available:0;
 let event=null;try{if(form==="archer"&&plan)event=resolveStarryArcherAttack(attrs,{...attackInput,rolls:rolls.slice(0,actualCount)},refs,dynamic);}catch{}
 const liveScore=dynamic?.status==="ready"?dynamic.scores?.sag:undefined;
 const verified=!dynamic?.hasActive||dynamic.status==="ready";
 const mod=verified?wisdomModifier(attrs,liveScore):null;
 let result=null;
 try{if(dragon||verified)result=event?.turno_gioco?.lastStarryArcher?.damage??starryRollTotal(attrs,form,rolls,liveScore);}catch{}
 const attack=String(attrs.bonus_attacco_incantesimi??"").trim();
 return <div className="space-y-3 border border-gold-deep/35 bg-obsidian/50 p-3">
  {form==="archer"&&<><p className="text-sm font-heading text-gold">Attacco a distanza · azione bonus</p><p className="text-sm">18 m · danno radiante {count}d8 {signed(mod)}{attack&&<> · attacco magico in scheda {attack}</>}</p><p className="text-xs text-muted-foreground">Compila il bersaglio e il tiro per calcolare e registrare il risultato; nessun PF avversario viene modificato automaticamente.</p></>}
  {form==="chalice"&&<><p className="text-sm font-heading text-gold">Cura aggiuntiva · su incantesimo di cura con slot</p><p className="text-sm">{count}d8 {signed(mod)} PF · te stesso o una creatura entro 9 m.</p><p className="text-xs text-muted-foreground">Per Cura Ferite e Parola Guaritrice il grimorio gestisce anche il Calice. Per altri effetti usa il calcolatore.</p></>}
  {dragon&&<><p className="text-sm font-heading text-gold">Risultato minimo del d20: 10</p><p className="text-sm">Prove di Intelligenza, Saggezza e TS di Costituzione per la concentrazione.</p>{flight&&<p className="text-sm text-gold" data-testid="starry-dragon-flight">Volo effettivo {flight.effective===null?"—":flight.effective.toLocaleString("it-IT")+" m"}, anche stazionario.</p>}</>}
  {form==="archer"&&<div className="space-y-2" data-testid="starry-actual-attack">
   <p className="text-xs text-gold">{initial?"Attacco iniziale incluso nell’azione bonus di trasformazione (facoltativo).":bonusBlock?"Azione bonus non disponibile in questo turno.":"Attacco con azione bonus del turno."}</p>
   {selfBaned(attrs)&&<label className="block">Anatema · d4 reale da sottrarre<input className={input} type="number" min="1" max="4" value={attackInput.baneDie??""} onChange={e=>updateAttack("baneDie",e.target.value)}/></label>}
   {[["target","Bersaglio","text"],["distance","Distanza (m)","number"],["ac","CA senza copertura","number"],["first","Primo d20","number"],["extra","Altri modificatori al tiro","number"]].map(([k,label,type])=><label key={k} className="block text-xs text-gold">{label}<input data-testid={`starry-attack-${k}`} className={input} type={type} value={attackInput[k]} onChange={e=>{updateAttack(k,e.target.value);if(k==="target")updateAttack("favoredFoe",null);}} disabled={disabled}/></label>)}
   {stunned&&<p className="text-xs text-gold">Bersaglio stordito: vantaggio automatico.</p>}{exhausted&&<p className="text-xs text-gold">Indebolimento: svantaggio automatico.</p>}<label className="block text-xs text-gold">Copertura<select data-testid="starry-attack-cover" className={input} value={attackInput.cover} onChange={e=>updateAttack("cover",e.target.value)}><option value="none">Nessuna</option><option value="half">Metà</option><option value="three-quarters">Tre quarti</option><option value="full">Totale (non bersagliabile)</option></select></label>
   <label className="block text-xs text-gold">Tiro<select className={input} value={attackInput.mode} onChange={e=>updateAttack("mode",e.target.value)}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>{(selfShrouded(attrs)||natureVeilActive(attrs,refs)||(fadeAwayInvisible(attrs,refs)||giantCloudInvisible(attrs,refs)))&&<label className="block text-xs"><input type="checkbox" checked={attackInput.seesInvisible===true} onChange={e=>updateAttack("seesInvisible",e.target.checked)}/> Questa creatura mi vede nonostante l’invisibilità</label>}{effectiveMode!=="normal"&&<label className="block text-xs text-gold">Secondo d20<input className={input} type="number" value={attackInput.second} onChange={e=>updateAttack("second",e.target.value)}/></label>}
   <label className="block text-xs"><input type="checkbox" checked={attackInput.unseenTarget===true} onChange={e=>{updateAttack("unseenTarget",e.target.checked);updateAttack("second","");}}/> Non riesco a vedere la creatura bersaglio</label>{attackInput.unseenTarget&&feral&&<p data-testid="starry-feral-note" className="text-gold text-xs">Sensi Ferini: nessuno svantaggio dovuto alla mancata vista.</p>}<WarlockSightInputs attrs={attrs} refs={refs} value={{...attackInput,darknessDistance:attackInput.distance}} unseen={attackInput.unseenTarget===true} useExistingDistance disabled={disabled} onChange={v=>{setAttackInput(old=>({...old,darknessOnly:v.darknessOnly,darknessNonmagical:v.darknessNonmagical,borrowedSight:v.borrowedSight,second:""}));setRolls([]);}}/>
   <label className="block text-xs"><input type="checkbox" checked={attackInput.adjacentThreat===true} onChange={e=>{updateAttack("adjacentThreat",e.target.checked);updateAttack("second","");}}/> Nemico ostile non incapacitato che mi vede entro 1,5 m{closeRangeAdapted?" (talento: ignorato)":""}</label>
   {(luckyRemaining>0||attackInput.lucky)&&<div className="space-y-1 border border-gold-deep/30 p-2"><label className="block"><input type="checkbox" checked={Boolean(attackInput.lucky)} disabled={disabled||!luckyRemaining&&!attackInput.lucky} onChange={e=>{updateAttack("lucky",e.target.checked?{extra:"",choice:"extra"}:null);setRolls([]);}}/> Fortunato · un punto per questo attacco</label>{attackInput.lucky&&<><label className="block"><input type="checkbox" checked={attackInput.lucky.opposingLuck===true} onChange={e=>{updateAttack("lucky",{...attackInput.lucky,opposingLuck:e.target.checked,extra:"",choice:e.target.checked?"original":"extra"});setRolls([]);}}/> Il bersaglio ha speso un punto fortuna sullo stesso tiro</label>{attackInput.lucky.opposingLuck?<p className="text-gold">I punti si annullano: vale il tiro originale.</p>:<><label className="block">d20 Fortunato<input className={input} type="number" min="1" max="20" value={attackInput.lucky.extra??""} onChange={e=>{updateAttack("lucky",{...attackInput.lucky,extra:e.target.value});setRolls([]);}}/></label><label className="block">Dado scelto<select className={input} value={attackInput.lucky.choice??"extra"} onChange={e=>{updateAttack("lucky",{...attackInput.lucky,choice:e.target.value});setRolls([]);}}><option value="extra">Fortunato</option><option value="first">Primo d20</option>{effectiveMode!=="normal"&&<option value="second">Secondo d20</option>}<option value="original">Esito originale</option></select></label></>}</>}</div>}
   {plan&&<FavoredFoePicker attrs={attrs} refs={refs} outcome={plan.outcome} external={false} value={attackInput.favoredFoe??null} onChange={v=>updateAttack("favoredFoe",v)} targetName={plan.target} disabled={disabled}/>}
   {plan&&<p data-testid="starry-attack-outcome" className="text-sm text-gold">{plan.total} contro CA {plan.armor}: {({hit:"colpito",miss:"mancato",critical:"critico"})[plan.outcome]} · {plan.dice}d8.{plan.omenModifier!==undefined&&<> · Presagio Cosmico {signed(plan.omenModifier)}</>}</p>}
  </div>}
  {!dragon&&!verified&&<p className="text-sm text-amber-200">Attendi il calcolo dell’equipaggiamento per usare il modificatore effettivo.</p>}
  <div className="flex items-end gap-2">
   {Array.from({length:actualCount},(_,i)=><label className="flex-1 text-xs text-gold" key={i}>{dragon?"Tiro d20":`Tiro d8${count>1?" · "+(i+1):""}`}<input data-testid={`starry-roll-${i}`} className={input+" mt-1"} type="number" inputMode="numeric" min="1" max={dragon?20:8} disabled={disabled||(!dragon&&!verified)} placeholder={dragon?"1–20":"1–8"} value={rolls[i]??""} onChange={e=>setRolls(old=>{const values=Array.from({length:Math.max(actualCount,old.length)},(_,j)=>old[j]??"");values[i]=e.target.value;return values;})}/></label>)}
   <div className="min-w-[82px] text-right"><span className="block text-xs text-muted-foreground">{dragon?"D20 utile":form==="archer"?"Danni":"Cura"}</span><strong data-testid="starry-roll-total" className="font-heading text-2xl tabular-nums text-gold">{result??"—"}</strong></div>
  </div>
  {form==="archer"&&<><Button type="button" data-testid="starry-attack-submit" variant="outline" disabled={disabled||!event} onClick={()=>{onAttack(event);setAttackInput({target:"",distance:"",ac:"",first:"",mode:"normal",second:"",extra:"",cover:"none"});setRolls(Array(count).fill(""));}}>REGISTRA ATTACCO DELL’ARCIERE</Button>{t.lastStarryArcher&&<p data-testid="starry-last-attack" className="text-gold text-sm">{t.lastStarryArcher.target} · {({hit:"Colpito",miss:"Mancato",critical:"Critico"})[t.lastStarryArcher.outcome]} · {t.lastStarryArcher.damage} danni radiosi.{t.lastFavoredFoe?.extra>0&&t.lastFavoredFoe.target===t.lastStarryArcher.target&&<> · Avversario Prescelto +{t.lastFavoredFoe.extra}</>}</p>}</>}
 </div>;
}

function IncomingOmenInputs({attrs,refs,dynamic,disabled,onChange}){
 const [value,setValue]=React.useState({natural:"",before:"",actualAC:"",criticalThreshold:"20",second:"",externalMode:"normal"});
 const plan=incomingOmenPlan(attrs,refs,dynamic);if(!plan)return null;
 const set=(k,v)=>setValue(old=>({...old,[k]:v}));
 let preview=null,error="";try{if(value.natural!==""&&value.before!=="")preview=resolveIncomingOmen(attrs,{...value,name:plan.name},refs,dynamic);}catch(e){error=e.message;}
 return <details data-testid="cosmic-omen-incoming" className="space-y-2 border border-gold-deep/30 p-2 text-sm"><summary className="text-gold">L’attacco di {plan.name} è rivolto a te · CA {plan.ac}</summary>
 <p className="text-xs">Indica i dadi effettivi dell’attaccante, senza il Presagio già dichiarato. Il calcolo non modifica i PF: soltanto un colpo reale può causare danni.</p>
 {plan.dodge&&<><p className="text-gold text-xs">Schivata attiva contro la creatura visibile. Il Presagio modifica il tiro selezionato.</p><label className="block text-xs">Altre circostanze effettive<select className={input} disabled={disabled} value={value.externalMode} onChange={e=>set("externalMode",e.target.value)}><option value="normal">Nessun altro vantaggio</option><option value="advantage">Altro vantaggio (annullato)</option><option value="disadvantage">Altro svantaggio</option></select></label></>}
 <div className="grid grid-cols-2 gap-2"><label className="block text-xs">{plan.dodge?"Primo d20 effettivo":"d20 effettivo"}<input className={input} disabled={disabled} type="number" min="1" max="20" value={value.natural} onChange={e=>set("natural",e.target.value)}/></label><label className="block text-xs">{plan.dodge?"Totale del primo d20 prima del Presagio":"Totale reale prima del Presagio"}<input className={input} disabled={disabled} type="number" min="-50" max="210" value={value.before} onChange={e=>set("before",e.target.value)}/></label></div>
 {plan.dodge&&value.externalMode!=="advantage"&&<label className="block text-xs">Secondo d20 effettivo<input className={input} disabled={disabled} type="number" min="1" max="20" value={value.second} onChange={e=>set("second",e.target.value)}/></label>}
 <label className="block text-xs">CA effettiva se diversa al tavolo (facoltativa)<input className={input} disabled={disabled} type="number" min="1" max="99" placeholder={String(plan.ac)} value={value.actualAC} onChange={e=>set("actualAC",e.target.value)}/></label>
 <label className="block text-xs">Critico naturale effettivo dell’attaccante<select className={input} disabled={disabled} value={value.criticalThreshold} onChange={e=>set("criticalThreshold",e.target.value)}><option value="20">20 (normale)</option><option value="19">19–20 (privilegio confermato)</option><option value="18">18–20 (privilegio confermato)</option></select></label>
 {preview&&<p data-testid="cosmic-omen-incoming-result" className="text-gold">{preview.before} → {preview.total} contro CA {preview.ac}: {preview.outcome==="miss"?"mancato":preview.outcome==="critical"?"critico":"colpito"}.</p>}{error&&<p role="alert" className="text-amber-200">{error}</p>}
 <Button type="button" className="w-full" disabled={disabled||!preview} onClick={()=>onChange(preview.patch)}>REGISTRA ESITO DELL’ATTACCO</Button></details>;
}

function CosmicOmenPanel({attrs,refs,catalog,dynamic,disabled,onChange}){
 const [roll,setRoll]=React.useState(""),[event,setEvent]=React.useState("attack"),[target,setTarget]=React.useState("self"),[distance,setDistance]=React.useState(""),[notice,setNotice]=React.useState(""),[name,setName]=React.useState(""),[beforeRoll,setBeforeRoll]=React.useState(false),[tableTotal,setTableTotal]=React.useState("");
 if(!cosmicOmenAvailable(attrs,refs,catalog))return null;
 let omen,pool,last,block="";
 try{omen=cosmicOmenState(attrs);last=cosmicOmenLast(attrs);pool=cosmicOmenPool(attrs,refs);block=cosmicOmenBlock(attrs,refs,catalog);}catch(e){block=e.message;}
 const apply=()=>{try{
  if(!omen){onChange(rollCosmicOmen(attrs,roll,refs,catalog));setNotice("");}
  else{const result=applyCosmicOmen(attrs,{roll,event,target,distance,name,beforeRoll},refs,catalog);onChange(result.patch);setNotice("Modificatore al tiro: "+signed(result.modifier));}
  setRoll("");setBeforeRoll(false);setName("");setTableTotal("");
 }catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/45 p-3" data-testid="cosmic-omen">
  <div className="flex items-center justify-between"><h4 className="font-heading text-gold">Presagio Cosmico</h4>{pool&&<strong className="text-gold">{pool.available}/{pool.total}</strong>}</div>
  {!omen?<p className="text-sm text-muted-foreground">Dopo il riposo lungo, registra il d6 del presagio.</p>:<>
   <p className="text-sm text-gold">{omen.direction>0?"Favorevole · aggiungi 1d6":"Sfavorevole · sottrai 1d6"}</p>
   <label className="block text-xs text-gold">Tiro da modificare<select className={input} value={event} onChange={e=>setEvent(e.target.value)}><option value="attack">Attacco</option><option value="check">Prova di caratteristica</option><option value="save">Tiro salvezza</option></select></label>
   <label className="block text-xs text-gold">Bersaglio<select className={input} value={target} onChange={e=>setTarget(e.target.value)}><option value="self">Me stesso</option><option value="visible">Creatura visibile</option></select></label>
   {target==="visible"&&<><label className="block text-xs text-gold">Creatura effettiva visibile<input className={input} value={name} onChange={e=>setName(e.target.value)}/></label><label className="block text-xs text-gold">Distanza in metri<input className={input} type="number" min="0" max="9" step="0.5" inputMode="decimal" value={distance} onChange={e=>setDistance(e.target.value)}/></label></>}
   <label className="block text-xs"><input type="checkbox" checked={beforeRoll} onChange={e=>setBeforeRoll(e.target.checked)}/> La creatura deve ancora effettuare il tiro.</label>
  </>}
  <label className="block text-xs text-gold">Risultato d6<input className={input} type="number" inputMode="numeric" min="1" max="6" value={roll} onChange={e=>setRoll(e.target.value)}/></label>
  <Button type="button" className="w-full" disabled={disabled||Boolean(omen&&block)||!omen&&(!starMapHeld(attrs)||classIncapacitated(attrs)||activePolymorph(attrs))||!/^([1-6])$/.test(roll)||Boolean(omen&&(!beforeRoll||target==="visible"&&(!name.trim()||distance===""||Number(distance)<0||Number(distance)>9)))} onClick={apply}>{omen?"APPLICA PRIMA DEL TIRO":"REGISTRA PRESAGIO"}</Button>
  {(omen||!starMapHeld(attrs)||classIncapacitated(attrs)||activePolymorph(attrs))&&block&&<p className="text-xs text-amber-200">{block}</p>}{notice&&<p role="status" className="text-sm text-gold">{notice}</p>}{last&&<div data-testid="cosmic-omen-last" className="space-y-2 border border-gold-deep/30 p-2"><p className="text-sm text-gold">{last.name} · {({attack:"attacco",check:"prova",save:"tiro salvezza"})[last.event]} · {signed(last.modifier)} al tiro reale, prima del tiro.</p>{last.applied?<><p className="text-sm">Totale effettivo registrato: {last.applied.total} ({last.applied.via==="sheet"?"scheda":"tavolo"}).</p>{last.applied.incoming&&<p className="text-sm text-gold">Attacco contro di te: {last.applied.incoming.outcome==="miss"?"mancato · non registrare danni":last.applied.incoming.outcome==="critical"?"critico":"colpito"} · CA {last.applied.incoming.ac}.</p>}</>:<>{last.target==="self"&&!last.expired&&last.round===turnState(attrs).round&&turnState(attrs).reaction&&<p className="text-xs">{last.event==="attack"?"Il prossimo attacco registrato nella scheda in questo turno applica il modificatore automaticamente se verificato (primo raggio di Deflagrazione Occulta). Per altri attacchi o correzioni combinate registra il tiro al tavolo.":"La prossima prova o tiro salvezza corrispondente registrata nella scheda in questo turno applica il modificatore automaticamente. In alternativa registra il tiro già risolto al tavolo."}</p>}{last.target==="visible"&&last.event==="save"&&!last.expired&&last.round===turnState(attrs).round&&turnState(attrs).reaction&&<p className="text-xs">Se la creatura effettua il tiro contro un tuo incantesimo istantaneo verificato a bersaglio singolo o un effetto persistente verificato, collegalo dal Grimorio per calcolare automaticamente esito e danni. Altrimenti registra il tiro al tavolo qui.</p>}{last.target==="visible"&&last.event==="attack"&&<IncomingOmenInputs attrs={attrs} refs={refs} dynamic={dynamic} disabled={disabled} onChange={onChange}/>}<label className="block text-xs">Totale reale del tiro prima del Presagio<input className={input} type="number" value={tableTotal} onChange={e=>setTableTotal(e.target.value)}/></label>{tableTotal.trim()!==""&&Number.isInteger(Number(tableTotal))&&Number(tableTotal)>=-50&&Number(tableTotal)<=210&&<p className="text-sm">Totale con Presagio: {Number(tableTotal)+last.modifier}</p>}<Button type="button" className="w-full" disabled={disabled||tableTotal.trim()===""||!Number.isInteger(Number(tableTotal))||Number(tableTotal)<-50||Number(tableTotal)>210} onClick={()=>{try{onChange(recordCosmicOmenTableResult(attrs,tableTotal));setTableTotal("");}catch(e){toast.error(e.message);}}}>REGISTRA TIRO AL TAVOLO</Button></>}</div>}
 </section>;
}

export default function StarryFormPanel({attributes,sourceRefs,disabled,onChange,dynamic,catalog}){
 const [selecting,setSelecting]=React.useState(false),[selected,setSelected]=React.useState("archer");
 let row=null,error="",pool=null;
 const eligible=starryEligibility(attributes,sourceRefs);
 const stored=attributes.trasformazione_attiva!==undefined&&attributes.trasformazione_attiva!==null;
 if(!isStarsCharacter(attributes)&&!stored)return null;
 try{row=readStarryState(attributes);activeEffects(attributes);}catch(e){error=e.message;}
 if(eligible.ok){try{pool=sharedWildShape(attributes);}catch(e){error=error||e.message;}}
 const apply=fn=>{if(disabled)return;try{const patch=fn(attributes);if(Object.keys(patch).length)onChange(patch);return true;}catch(e){toast.error(e.message);return false;}};
 let bonusBlock="";
 try{bonusBlock=classState(attributes).active.wild?"Termina prima la Forma Selvatica.":actionBlock(attributes,"bonus");}catch(e){bonusBlock=e.message;}
 const blocked=disabled||Boolean(error)||!eligible.ok;
 const label=row?STARRY_VARIANTS[row.variant]:null;
 const choose=variant=>{if(row){if(apply(a=>switchStarryForm(a,variant,sourceRefs)))setSelecting(false);}else setSelected(variant);};
 const activate=()=>{if(apply(a=>activateStarryForm(a,selected,sourceRefs)))setSelecting(false);};
 const canChoose=!row||starryLevel(attributes)>=10;
 let switchBlocked=false;try{switchBlocked=starrySwitchBlocked(attributes);}catch{switchBlocked=true;}
 return <section data-testid="starry-form-panel" className="overflow-hidden border border-gold-deep/65 bg-[linear-gradient(145deg,#131f35,#10101b_65%,#241910)] text-foreground">
  <div className="flex items-start gap-3 p-4">
   <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold-deep/70 bg-indigo-950/70 text-gold"><Sparkles className="h-6 w-6"/></div>
   <div className="min-w-0 flex-1"><h3 className="font-heading text-xl text-gold">Forma Siderale</h3><p className="text-xs text-muted-foreground">Circolo delle Stelle · Regole 2014</p>{row&&<p data-testid="starry-active" className="mt-1 text-sm text-gold">{label} attivo</p>}</div>
   {pool&&<div className="shrink-0 text-right"><p className="text-xs text-muted-foreground">Forma Selvatica</p><strong data-testid="starry-uses" className="font-heading text-xl text-gold tabular-nums">{pool.unlimited?"∞":`${pool.available}/${pool.total}`}</strong></div>}
  </div>
  <div className="space-y-3 px-4 pb-4">
   {!eligible.ok&&<p className="text-sm text-amber-200">{eligible.reason}</p>}
   {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
   {row?<>
    <div className="flex flex-wrap items-center justify-between gap-2 border-y border-gold-deep/35 py-3"><span className="text-sm"><Hourglass className="inline h-4 w-4 text-gold mr-1"/><strong data-testid="starry-remaining">{row.remaining_rounds}</strong> round rimanenti</span><Button type="button" size="sm" variant="outline" data-testid="starry-end" disabled={disabled} onClick={()=>{if(apply(a=>endEffect(a,STARRY_ID)))setSelecting(false);}}><X className="h-4 w-4 mr-1"/> TERMINA</Button></div>
    {eligible.ok&&<StarryCalculator key={`${row.variant}:${starryDiceCount(attributes)}:${attributes.turno_gioco?.round??1}`} attrs={attributes} form={row.variant} dynamic={dynamic} catalog={catalog} disabled={disabled||blocked} refs={sourceRefs} bonusBlock={bonusBlock} onAttack={p=>apply(()=>p)}/>}
    {eligible.ok&&starryLevel(attributes)>=14&&<p className="text-sm text-gold">Resistenza a danni contundenti, perforanti e taglienti. Registra i danni originali: la scheda applica la resistenza.</p>}
    <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" data-testid="starry-next-round" disabled={disabled||Boolean(error)} onClick={()=>apply(nextRound)}>AVANZA DI UN ROUND</Button>{canChoose&&eligible.ok&&<Button type="button" variant="outline" data-testid="starry-change" disabled={blocked||switchBlocked} onClick={()=>setSelecting(s=>!s)}>CAMBIA COSTELLAZIONE</Button>}</div>
    <p className="text-xs text-muted-foreground">Luce intensa 3 m, altri 3 m di luce fioca. Il round avanza anche gli altri effetti a tempo. La forma non occupa la concentrazione.</p>
   </>:<>
    {eligible.ok&&!error&&<><p className="text-sm">10 minuti · azione bonus · {pool?.unlimited?"utilizzi illimitati":"1 utilizzo di Forma Selvatica"}</p>
     {!selecting&&<Button type="button" data-testid="starry-open" disabled={blocked||Boolean(bonusBlock)||!pool||pool.available<=0} onClick={()=>setSelecting(true)} className="w-full bg-gold text-obsidian hover:bg-gold-deep">ATTIVA FORMA</Button>}

     {bonusBlock&&<p className="text-sm text-amber-200">{bonusBlock}</p>}
     {pool&&pool.available<=0&&<p className="text-sm text-amber-200">Nessun utilizzo disponibile. Recuperali con il riposo previsto.</p>}</>}
   </>}
   {pool?.merged&&<div className="border border-gold-deep/40 p-2 text-sm"><p>Contatori condivisi: {pool.available}/{pool.total}. Gli utilizzi consumati saranno conservati al prossimo salvataggio.</p><Button type="button" size="sm" variant="outline" disabled={blocked} onClick={()=>apply(a=>adjustWildShape(a))}>UNIFICA CONTATORI</Button></div>}
   {pool&&!pool.unlimited&&<details className="text-sm"><summary className="cursor-pointer text-muted-foreground">Correggi utilizzi condivisi</summary><div className="mt-2 flex items-center justify-between gap-2"><Button type="button" variant="outline" disabled={blocked||pool.available===0} onClick={()=>apply(a=>adjustWildShape(a,1))}>− Utilizzo</Button><strong>{pool.available}/{pool.total}</strong><Button type="button" variant="outline" disabled={blocked||pool.used===0} onClick={()=>apply(a=>adjustWildShape(a,-1))}>+ Utilizzo</Button></div></details>}
   {selecting&&eligible.ok&&!error&&<div className="space-y-2">
    {row&&<p className="text-sm text-muted-foreground">All’inizio del tuo turno, scegli la nuova costellazione. Non consuma un utilizzo.</p>}
    <div className="grid grid-cols-3 gap-1.5 sm:gap-3">{forms.map(({id,Icon,summary})=><button type="button" key={id} disabled={blocked||(row&&(row.variant===id||switchBlocked))} aria-pressed={!row&&selected===id} data-testid={`starry-select-${id}`} onClick={()=>choose(id)} className={`min-w-0 min-h-24 border px-1 py-3 text-center text-gold transition-colors disabled:opacity-50 ${(!row&&selected===id)||(row&&row.variant===id)?"border-gold bg-indigo-900/65":"border-gold-deep/45 bg-obsidian/60"}`}><Icon className="mx-auto mb-2 h-6 w-6"/><span className="block font-heading text-sm">{STARRY_VARIANTS[id]}</span><span className="block text-[10px] text-muted-foreground leading-tight mt-1">{summary}</span></button>)}</div>
    {!row&&<Button type="button" data-testid="starry-activate" className="w-full bg-gold text-obsidian" disabled={blocked||Boolean(bonusBlock)||!pool||pool.available<=0} onClick={activate}>ASSUMI FORMA · {STARRY_VARIANTS[selected].toUpperCase()}</Button>}
    <Button type="button" variant="outline" className="w-full" onClick={()=>setSelecting(false)}>ANNULLA</Button>
   </div>}
   {eligible.ok&&<CosmicOmenPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>}
  </div>
 </section>;
}

