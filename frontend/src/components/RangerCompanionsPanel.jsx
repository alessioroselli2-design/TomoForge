import {grappleTalent} from "@/lib/grappleMountFeats";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {beastMaster,drakewarden,rangerCompanionState,eligibleBeastCompanions,selectBeastMode,bindClassicBeast,summonPrimalBeast,summonDrake,chooseDrakeLanguage,companionProfile,companionPool,commandCompanion,companionAttack,moveCompanion,companionCheck,companionVitals,recoverCompanionDice,revivePrimalBeast,infuseDrakeStrike,drakeBreath,rideDrake,releaseCompanionGrapple,drakeReflexAvailable,companionBloodDrain} from "@/lib/rangerCompanions";
import {availableSpellSlots} from "@/lib/characterLivingCards";
import {skillAbilities} from "@/lib/proficiencyRules";
import {RangerSaveFields} from "./RangerHitPicker";
const field="w-full bg-obsidian border border-border rounded p-2 text-sm";
const elements=["acido","freddo","fulmine","fuoco","veleno"];
const damageTypes=["contundente","perforante","tagliente",...elements,"forza","necrotico","psichico","radioso","tuono"];
const modeNames={classic:"Compagno del Ranger (Manuale del Giocatore)",land:"Bestia della Terra",sea:"Bestia del Mare",sky:"Bestia del Cielo",drake:"Compagno Drago"};
const cmdNames={attack:"Attacco",multiattack:"Multiattacco",help:"Aiuto",dash:"Scatto",disengage:"Disimpegno",dodge:"Schivata",hide:"Nascondersi",other:"Altra azione"};
const sizeNames={tiny:"Minuscola",small:"Piccola",medium:"Media",large:"Grande"};
const skillLabel={for:"Forza",des:"Destrezza",cos:"Costituzione",int:"Intelligenza",sag:"Saggezza",car:"Carisma"};
function Inputs({v,onChange}){
 const set=(k,x)=>onChange({...v,[k]:x});
 const input=(name,k,type="text",extra={})=><label className="block" key={k}>{name}<input className={field} type={type} value={v[k]??""} onChange={e=>set(k,e.target.value)} {...extra}/></label>;
 const check=(name,k)=><label className="block" key={k}><input type="checkbox" checked={v[k]===true} onChange={e=>set(k,e.target.checked)}/> {name}</label>;
 const select=(name,k,options,placeholder="Scegli")=><label className="block" key={k}>{name}<select className={field} value={v[k]??""} onChange={e=>set(k,e.target.value)}>{placeholder!==null&&<option value="">{placeholder}</option>}{options.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>;
 const dice=(name,k,n,sides)=><div className="space-y-1" key={k}>{Array.from({length:Math.max(0,Math.min(n,30))},(_,i)=><label className="block" key={i}>{name} · d{sides} {i+1}<input type="number" min="1" max={sides} className={field} value={v[k]?.[i]??""} onChange={e=>set(k,Array.from({length:n},(_,j)=>j===i?e.target.value:v[k]?.[j]??""))}/></label>)}</div>;
 return {input,check,select,dice,set};
}
function SlotSelect({attrs,minimum,pool,v,onChange,title="Utilizzo"}){
 const {select}=Inputs({v,onChange});
 const options=[...(pool?.available?[["free","Utilizzo gratuito ("+pool.available+"/"+pool.total+")"]]:[]),...availableSpellSlots(attrs,minimum).map(r=>[String(r.index),"Slot "+r.level+"° ("+(r.total-r.used)+" disponibili)"])];
 return select(title,"slot",options,"Scegli utilizzo");
}
function LastEvent({last}){
 if(!last)return null;
 if(last.kind==="attack")return <p role="status">{last.target}: {last.outcome==="miss"?"Mancato":last.damage+" "+last.damageType+(last.extra?" + "+last.extra+" "+last.extraType:"")}{last.outcome==="critical"?" · Critico":""}{last.prone?" · Prono":""}{last.grapple?" · Presa CD "+last.grapple.dc:""}{last.magical?" · Magico":""}{last.manualRider?" · ulteriori effetti da verificare al tavolo":""}</p>;
 if(last.kind==="breath")return <div role="status"><p>Soffio: {last.total} {last.type}</p>{last.results.map(r=><p key={r.target}>{r.target}: {r.damage} danni (TS {r.total}/{r.dc})</p>)}</div>;
 if(last.kind==="damage"||last.kind==="heal"||last.kind==="hitDice")return <p role="status">{last.kind==="damage"?"Danno":last.kind==="hitDice"?"Cura dadi vita":"Guarigione"}: {last.applied??last.amount}{last.hp!==undefined?" · "+last.hp+" PF":""}{last.relentless?" · Implacabile":""}</p>;
 if(last.kind==="infuse")return <p role="status">{last.target}: +{last.damage} {last.type} (Colpi Infusi)</p>;
 if(last.kind==="check")return <p role="status">Prova {last.skill??skillLabel[last.ability]}: {last.total} ({last.natural} + modificatori)</p>;
 if(last.kind==="bloodDrain")return <p role="status">{last.target}: perde {last.damage} PF · risucchiati {last.total}{last.detached?" · compagno staccato":""}</p>;
 if(last.kind==="sharedSpell")return <p role="status">{last.name} condiviso con {last.recipient}</p>;
 if(last.kind==="escape")return <p role="status">Fuga di {last.target}: fallita ({last.total}/{last.dc})</p>;
 return null;
}
export default function RangerCompanionsPanel({attrs,refs=[],catalog,disabled,onChange}){
 const [v,setV]=React.useState({}),[selecting,setSelecting]=React.useState(""),[event,setEvent]=React.useState("command");
 const [language,setLanguage]=React.useState("");
 let s,p,c,drake;
 try{c=beastMaster(attrs,refs);drake=drakewarden(attrs,refs);if(!c&&!drake)return null;s=rangerCompanionState(attrs);p=companionProfile(attrs,catalog,refs);}catch(e){return <p className="text-sm text-amber-200">{e.message}</p>;}
 const {input,check,select,dice}=Inputs({v,onChange:setV});
 const apply=fn=>{try{onChange(fn());setV({});return true;}catch(e){toast.error(e.message);return false;}};
 const rows=eligibleBeastCompanions(catalog),r=p?.companion??s.companion;
 const available=Boolean(p?.alive),wasClassic=s.choice==="classic",beginPrimal=c&&s.choice&&s.choice!=="classic"&&(!r||s.longRestReady);
 const diceTotal=(n,size)=>dice("Dado danno","rolls",n,size);
 const profile=p?.attackProfiles.find(a=>a.id===v.attackId)??(p?.attackProfiles.length===1?p.attackProfiles[0]:null);
 const advantage=Boolean(p?.combatTraits?.packTactics&&v.allyWithin&&v.allyAble||p?.combatTraits?.bloodFrenzy&&v.targetWounded&&profile?.mode==="melee")||v.mode==="advantage",disadvantage=Boolean(profile?.mode==="ranged"&&Number(v.distance)>profile.range)||v.mode==="disadvantage";
 const rollMode=advantage&&disadvantage?"normal":advantage?"advantage":disadvantage?"disadvantage":"normal",natural=rollMode==="advantage"?Math.max(Number(v.d1),Number(v.d2)):rollMode==="disadvantage"?Math.min(Number(v.d1),Number(v.d2)):Number(v.d1);
 const crit=natural===20?2:1,hit=natural===20||natural>1&&profile?.attackBonus!=null&&v.ac!==undefined&&natural+profile.attackBonus+Number(v.modifier??0)>=Number(v.ac);
 const choices=(p?.mode==="classic"?["attack","help","dash","disengage","dodge",...(p?.level>=11&&p.multiattack?["multiattack"]:[])]:["attack","help","dash","disengage","dodge","hide","other"]);
 const changeEvent=e=>{setEvent(e.target.value);setV({});};
 return <section className="space-y-2 border border-gold-deep/50 p-3" data-testid="ranger-companion">
 <h3 className="font-heading text-gold">{drake?"Guardiano dei Draghi":"Signore delle Bestie"}</h3>
 {drake&&<><p>Dono Draconico: Taumaturgia sempre disponibile nel grimorio.</p>{s.language?<p>Lingua appresa: {s.language}</p>:<div className="space-y-1"><label className="block">Lingua scelta<input className={field} maxLength="100" placeholder="Draconico o altra lingua" value={language} onChange={e=>setLanguage(e.target.value)}/></label><Button disabled={disabled||!language.trim()} onClick={()=>apply(()=>chooseDrakeLanguage(attrs,language,refs))}>Acquisisci lingua</Button></div>}</>}
 {c&&!s.choice&&<div className="space-y-1"><p>Scegli il privilegio della campagna: Compagno del Ranger oppure la sostituzione opzionale del Calderone di Tasha.</p><label className="block">Tipo di compagno<select className={field} value={selecting} onChange={e=>setSelecting(e.target.value)}><option value="">Scegli</option>{["classic","land","sea","sky"].map(k=><option key={k} value={k}>{modeNames[k]}</option>)}</select></label><Button disabled={disabled||!selecting} onClick={()=>apply(()=>selectBeastMode(attrs,selecting,refs))}>Conferma privilegio</Button></div>}
 {c&&s.choice==="classic"&&(!r||r.hp===0)&&<details open className="space-y-2 border p-2"><summary>Lega una bestia verificata</summary>
 {rows.length===0?<p>Attendi il catalogo delle bestie verificate Media o inferiori, GS ≤ 1/4.</p>:<><label className="block">Bestia<select className={field} value={v.id??""} onChange={e=>{const b=rows.find(x=>x.id===e.target.value);setV({...v,id:e.target.value,name:b?.name??""});}}><option value="">Scegli bestia</option>{rows.map(b=><option value={b.id} key={b.id}>{b.name} · GS {b.cr} · {sizeNames[b.size]}</option>)}</select></label>{input("Nome della bestia","name")}{input("Posizione","position")}{check("Bestia non ostile","nonHostile")}{r&&input("Ore effettive dedicate al legame","bondedHours","number",{min:8})}<Button disabled={disabled} onClick={()=>apply(()=>bindClassicBeast(attrs,v,catalog,refs))}>Lega compagno</Button></>}
 </details>}
 {beginPrimal&&<details open={!r} className="space-y-2 border p-2"><summary>{r?"Nuova bestia dopo riposo lungo":"Evoca Compagno Primordiale"}</summary>{r&&select("Forma primordiale","primalMode",["land","sea","sky"].map(k=>[k,modeNames[k]]))}{!r&&<p>{modeNames[s.choice]}</p>}
 {input("Nome del compagno","name")}{input("Spazio d’apparizione","position")}{input("Distanza (m)","distance","number",{min:0,max:1.5,step:0.5})}{check("Spazio libero","free")}<Button disabled={disabled} onClick={()=>apply(()=>summonPrimalBeast(attrs,{...v,mode:v.primalMode??s.choice},refs))}>Evoca bestia</Button></details>}
 {drake&&<details open={!r||r.hp===0} className="space-y-2 border p-2"><summary>Evoca Compagno Drago · {companionPool(attrs,"drake-summon",refs)?.available??0} gratuito</summary>
 {input("Nome del drago","name")}{input("Spazio d’apparizione","position")}{input("Distanza (m)","distance","number",{min:0,max:9})}{check("Spazio libero","free")}{select("Essenza Draconica","element",elements.map(x=>[x,x]))}
 <SlotSelect attrs={attrs} minimum={1} pool={companionPool(attrs,"drake-summon",refs)} v={v} onChange={setV}/>
 <Button disabled={disabled} onClick={()=>apply(()=>summonDrake(attrs,v,refs))}>Evoca drago (azione)</Button>
 </details>}
 {r&&p&&<div className="space-y-1 border border-gold-deep/50 p-2"><strong className="text-gold">{r.name} · {modeNames[p.mode]}</strong>
 <p>{r.hp}/{p.maxHP} PF · CA {p.ac} · {sizeNames[p.size]} · {p.speed}</p><p>Dadi Vita disponibili: {Math.max(0,p.hitDice-r.diceUsed)}/{p.hitDice} d{p.die}; posizione: {r.position}</p>
 {p.mode==="drake"&&<p>Essenza: {p.element}; immune al danno {p.element}{p.level>=7?" · ranger resistente":" "}{r.mounted?" · in sella":""}</p>}
 {p.flyby&&<p>Sfuggente: volando non provoca attacchi di opportunità.</p>}{p.amphibious&&<p>Anfibia.</p>}{(r.grapples??[]).map(g=><p key={g.target}>Presa su {g.target} · CD fuga {g.dc}{g.restrained?" · trattenuto":""}</p>)}{r.attached&&<p>Avvinghiato a {r.attached.target} · {r.attached.total} PF risucchiati</p>}
 {!available&&<p className="text-amber-200">{r.revive?"Resurrezione tra "+r.revive+" round":"Compagno a 0 PF"}</p>}
 {available&&<><p>{r.commandRound===p.round&&r.command?"Azione: "+cmdNames[r.command]+" · attacchi "+r.attacks+"/"+(r.command==="multiattack"?p.multiattack?.length:p.attackLimit):"Azione disponibile"} · {r.reactionRound===p.round?"reazione usata":"reazione disponibile"}</p>
 {r.moveRound===p.round&&<p>Movimento già effettuato: {r.moved} m</p>}
 {(attrs.effetti_attivi??[]).filter(e=>e.companion_shared?.instance===r.instance).map(e=><p key={e.id}>Incantesimo condiviso: {e.name} · {e.remaining_rounds??"durata manuale"} round</p>)}</>}
 </div>}
 {r&&!p&&<p>Attendi il profilo verificato del compagno dal catalogo.</p>}
 {r?.hp===0&&p&&["land","sea","sky"].includes(p.mode)&&!r.revive&&r.deadRounds<=600&&<details open className="space-y-1 border p-2"><summary>Resurrezione del compagno primordiale</summary>{check("Tocco la bestia","touched")}<SlotSelect attrs={attrs} minimum={1} v={v} onChange={setV} title="Slot per resurrezione"/><Button disabled={disabled} onClick={()=>apply(()=>revivePrimalBeast(attrs,v,refs))}>Inizia resurrezione (1 minuto)</Button></details>}
 {available&&<fieldset disabled={disabled} className="space-y-2"><legend className="text-gold">Eventi del compagno</legend>
 <label className="block">Evento<select className={field} value={event} onChange={changeEvent}><option value="command">Comando / azione</option><option value="attack">Attacco</option><option value="move">Movimento</option><option value="check">Prova o tiro salvezza</option><option value="damage">Danno ricevuto</option><option value="heal">Guarigione</option>{s.shortRestReady&&<option value="dice">Dadi Vita dopo riposo breve</option>}{r.grapple&&<option value="release">Presa: termina / fuga</option>}{r.attached&&<option value="drain">Risucchio / distacco</option>}{drake&&<><option value="infuse">Colpi Infusi (reazione del drago)</option>{p.level>=7&&<option value="mount">Montatura Draconica</option>}</>}</select></label>
 {event==="command"&&<>{select("Azione del compagno","command",choices.map(k=>[k,cmdNames[k]]))}{select("Metodo del comando","method",p.mode==="classic"?[["action","Azione"],...(p.level>=7?[["bonus","Azione bonus (Aiuto, Scatto o Disimpegno)"]]:[]),["attack","Cedi attacco (Attacco Extra)"],["default","Schivata senza comando"],["independent","Autonomo (incapacitato/assente)"]]:[["bonus","Azione bonus"],...(p.mode!=="drake"?[["attack","Cedi un attacco"]]:[]),["default","Schivata senza comando"],["independent","Autonomo (incapacitato)"]])}{p.mode==="classic"&&v.method==="independent"&&check("Ranger assente","ownerAbsent")}<Button onClick={()=>apply(()=>commandCompanion(attrs,v,catalog,refs))}>Registra comando</Button></>}
 {event==="attack"&&<>{p.attackProfiles.length===0?<p>Nessun attacco numerico verificato per questa bestia; non vengono inventate statistiche.</p>:<>{select("Attacco","attackId",p.attackProfiles.map(a=>[a.id,a.name]))}{check("Attacco di opportunità (reazione del compagno)","reaction")}{r.bonusReady?.round===p.round&&check("Morso bonus dopo Balzo","bonusAttack")}{v.reaction&&check("Creatura lascia la portata","leftReach")}
 {input("Bersaglio","target")}<label className="block"><input type="checkbox" checked={v.creature===false} onChange={e=>setV(old=>({...old,creature:!e.target.checked}))}/> Bersaglio oggetto, non creatura</label>{input("Distanza (m)","distance","number",{min:0})}{input("CA effettiva","ac","number",{min:1,max:99})}{select("Circostanze del tiro","mode",[["normal","Normale"],["advantage","Vantaggio"],["disadvantage","Svantaggio"]],"Normale")}
 {p.combatTraits?.packTactics&&<>{check("Alleato entro 1,5 m dal bersaglio","allyWithin")}{check("Alleato non incapacitato","allyAble")}</>}
 {p.combatTraits?.bloodFrenzy&&check("Il bersaglio non ha tutti i PF","targetWounded")}{input("Primo d20 effettivo","d1","number",{min:1,max:20})}{rollMode!=="normal"&&input("Secondo d20 effettivo","d2","number",{min:1,max:20})}{input("Modificatore ulteriore","modifier","number")}
 {profile&&hit&&<>{diceTotal(profile.count*crit,profile.sides)}
 {p.mode==="drake"&&p.extraDice>0&&dice("Essenza Draconica","extraRolls",p.extraDice*crit,6)}{profile.extraDamage&&dice(profile.extraDamage.type,"extraRolls",profile.extraDamage.count*crit,profile.extraDamage.sides)}
 {(p.charge||p.combatTraits?.charge?.attackId===profile.id)&&<>{check("Carica in linea retta di almeno 6 m","charge")}{v.charge&&<>{input("Distanza in linea retta (m)","straightDistance","number",{min:6,max:120})}{dice("Carica","extraRolls",crit,p.combatTraits?.charge?.sides??6)}{v.creature!==false&&<><p>TS Forza CD {p.combatTraits?.charge?.dc??p.dc}</p><RangerSaveFields value={v.save??{}} onChange={x=>setV(old=>({...old,save:x}))}/></>}</>}</>}
 {p.combatTraits?.pounce?.attackId===profile.id&&<>{check("Balzo dopo almeno 6 m in linea retta","pounce")}{v.pounce&&<>{input("Distanza in linea retta (m)","straightDistance","number",{min:6,max:120})}<p>TS Forza CD {p.combatTraits.pounce.dc} · Morso bonus se fallisce</p><RangerSaveFields value={v.save??{}} onChange={x=>setV(old=>({...old,save:x}))}/></>}</>}
 {p.grappling&&select("Tipo di danno","damageType",[["contundente","Contundente"],["perforante","Perforante"]],"Contundente")}
 {profile.rider&&v.creature!==false&&<><p>TS {skillLabel[profile.rider.ability]} CD {profile.rider.dc}</p><RangerSaveFields value={v.save??{}} onChange={x=>setV(old=>({...old,save:x}))}/>{profile.rider.kind==="poison"&&dice("Veleno","riderRolls",profile.rider.count,profile.rider.sides)}</>}</>}
 <Button onClick={()=>apply(()=>companionAttack(attrs,{...v,attackId:profile?.id,rolls:v.rolls??[],extraRolls:v.extraRolls??[],riderRolls:v.riderRolls??[]},catalog,refs))}>Registra attacco compagno</Button></>}</>}
 {event==="move"&&<>{select("Tipo di movimento","moveMode",[["walk","Cammina"],["fly","Vola"],["swim","Nuota"],["climb","Scala"],["burrow","Scava"]],"Cammina")}{input("Destinazione","position")}{input("Distanza percorsa (m)","distance","number",{min:0})}<Button onClick={()=>apply(()=>moveCompanion(attrs,{...v,mode:v.moveMode??"walk"},catalog,refs))}>Registra movimento</Button></>}
 {event==="check"&&<>{select("Tipo di prova","checkKind",[["ability","Caratteristica"],["skill","Abilità"],["save","Tiro salvezza"]])}{v.checkKind==="skill"?select("Abilità","skill",Object.keys(skillAbilities).map(x=>[x,x])):select("Caratteristica","ability",Object.entries(skillLabel))}{v.skill==="Percezione"&&p.combatTraits?.acuteSenses?.length>0&&select("Senso utilizzato","sense",[["sight","Vista"],["hearing","Udito"],["smell","Olfatto"]])}{p.combatTraits?.steadyFeet&&v.checkKind==="save"&&check("Effetto che renderebbe prono","againstProne")}<RangerSaveFields value={v} onChange={setV}/><Button onClick={()=>apply(()=>companionCheck(attrs,{...v,kind:v.checkKind},catalog,refs))}>Calcola prova compagno</Button></>}
 {(event==="damage"||event==="heal")&&<>{input("PF effettivi","amount","number",{min:1})}{event==="damage"&&select("Tipo di danno","type",damageTypes.map(x=>[x,x]))}{event==="damage"&&r.mounted&&grappleTalent(attrs,"mounted-combatant",refs)&&select("Danno da TS Destrezza della cavalcatura (danno intero)","dexSave",[["success","TS riuscito: nessun danno"],["failure","TS fallito: metà danno"]],"Non applicabile")}{event==="damage"&&drakeReflexAvailable(attrs,refs)&&<>{check("Resistenza Riflessiva (reazione ranger)","reflex")}{v.reflex&&input("Distanza dal drago (m)","distance","number",{min:0,max:9})}</>}<Button onClick={()=>apply(()=>companionVitals(attrs,{...v,kind:event},catalog,refs))}>Registra PF compagno</Button></>}
 {event==="dice"&&<>{input("Numero Dadi Vita spesi","count","number",{min:1,max:p.hitDice-r.diceUsed})}{dice("Dado Vita","rolls",Number(v.count??0),p.die)}<Button onClick={()=>apply(()=>recoverCompanionDice(attrs,{rolls:v.rolls?.slice(0,Number(v.count))},catalog,refs))}>Recupera PF</Button></>}
 {event==="release"&&<>{select("Creatura afferrata","grappleTarget",(r.grapples??[]).map(g=>[g.target,g.target]))}{check("Il bersaglio tenta di sfuggire","escaped")}{v.escaped&&<>{select("Prova","ability",[["for","Atletica"],["des","Acrobazia"]])}{input("d20 effettivo","d20","number",{min:1,max:20})}{input("Modificatore","modifier","number")}</>}<Button onClick={()=>apply(()=>releaseCompanionGrapple(attrs,{...v,target:v.grappleTarget??r.grapple?.target},catalog,refs))}>Registra esito presa</Button></>}
 {event==="drain"&&<>{check("Registra distacco","detach")}{v.detach?<>{check("Il bersaglio è morto","targetDied")}{check("Una creatura l’ha rimosso","removed")}</>:dice("Risucchio","rolls",1,4)}<Button onClick={()=>apply(()=>companionBloodDrain(attrs,v,catalog,refs))}>Registra risucchio</Button></>}
 {event==="infuse"&&<>{input("Altra creatura attaccante","attacker")}{input("Bersaglio","target")}{input("Distanza attaccante dal drago (m)","distance","number",{min:0,max:9})}{check("Creatura visibile al drago","visible")}{check("Creatura diversa dal drago","otherCreature")}{check("Colpo effettivo con arma","weaponHit")}{check("Colpo critico","critical")}{dice("Danno infuso","rolls",v.critical?2:1,6)}<Button onClick={()=>apply(()=>infuseDrakeStrike(attrs,v,refs))}>Registra Colpi Infusi</Button></>}
 {event==="mount"&&<>{select("Taglia ranger","size",[["tiny","Minuscola"],["small","Piccola"],["medium","Media"]])}<Button onClick={()=>apply(()=>rideDrake(attrs,{size:v.size,mounted:!r.mounted},refs))}>{r.mounted?"Scendi dal drago":"Sali sul drago"}</Button>{p.level<15&&<p>Non può volare mentre cavalcato.</p>}</>}
 </fieldset>}
 {drake?.level>=11&&<div className="space-y-2 border p-2"><BreathForm attrs={attrs} refs={refs} level={drake.level} disabled={disabled} onChange={onChange}/></div>}
 <LastEvent last={s.last}/>
 </section>;
}
function BreathForm({attrs,refs,level,disabled,onChange}){
 const [v,setV]=React.useState({origin:"self",targets:[]});
 const {select,dice}=Inputs({v,onChange:setV});
 const update=(i,x)=>setV(old=>({...old,targets:old.targets.map((t,j)=>i===j?x:t)}));
 return <details className="space-y-2"><summary>Soffio del Drago · {level>=15?10:8}d6 · {companionPool(attrs,"drake-breath",refs)?.available??0} gratuito</summary>
 {select("Origine del soffio","origin",[["self","Ranger"],["drake","Drago"]],null)}{select("Tipo di danno","type",elements.map(x=>[x,x]))}<SlotSelect attrs={attrs} minimum={3} pool={companionPool(attrs,"drake-breath",refs)} v={v} onChange={setV}/>{dice("Danno del soffio","rolls",level>=15?10:8,6)}
 {v.targets.map((t,i)=><div className="space-y-1 border p-2" key={i}><label className="block">Creatura {i+1}<input className={field} value={t.target??""} onChange={e=>update(i,{...t,target:e.target.value})}/></label><label className="block">Distanza dall’origine (m)<input type="number" min="0" max="9" className={field} value={t.distance??""} onChange={e=>update(i,{...t,distance:e.target.value})}/></label><label className="block"><input type="checkbox" checked={t.inCone===true} onChange={e=>update(i,{...t,inCone:e.target.checked})}/> Effettivamente nel cono</label><RangerSaveFields value={t} onChange={x=>update(i,x)}/><Button variant="outline" type="button" onClick={()=>setV(o=>({...o,targets:o.targets.filter((_,j)=>i!==j)}))}>Rimuovi creatura</Button></div>)}
 <Button type="button" variant="outline" disabled={disabled||v.targets.length>=30} onClick={()=>setV(o=>({...o,targets:[...o.targets,{}]}))}>Aggiungi creatura del cono</Button>
 <Button disabled={disabled} onClick={()=>{try{onChange(drakeBreath(attrs,v,refs));setV({origin:"self",targets:[]});}catch(e){toast.error(e.message);}}}>Risolvi soffio (azione)</Button></details>;
}
