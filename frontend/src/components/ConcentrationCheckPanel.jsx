import {selfBaned} from "@/lib/baneSpellRules";
import {supportDieAvailable} from "@/lib/supportDieSpells";
import {elixirSelf} from "@/lib/artificerSpecialties";
import PeaceDiePicker from "./PeaceDiePicker";
import {drunkenLuckAvailable} from "@/lib/drunkenMonk";
import {monsterSlayer,slayerPrey} from "@/lib/monsterSlayer";
import PortentPicker from "@/components/PortentPicker";
import DeflectingShroudPicker from "@/components/DeflectingShroudPicker";
import React from "react";
import {Button} from "@/components/ui/button";
import {pendingConcentration} from "@/lib/characterPlay";
import {resolveConcentrationSave,checkRollMode,luckyAvailable,checkFeatureOptions,flashAvailable} from "@/lib/checkRules";
import {toast} from "sonner";
export default function ConcentrationCheckPanel({attrs,refs,dynamic,disabled,onChange}){
 const [baneDie,setBaneDie]=React.useState("");
 const [mindSharpener,setMindSharpener]=React.useState(false);
 const [peaceRoll,setPeaceRoll]=React.useState(null),[supportDieRoll,setSupportDieRoll]=React.useState(""),supportDie=supportDieAvailable(attrs,"save",refs);
 const [elixirDie,setElixirDie]=React.useState("");
 const boldness=elixirSelf(attrs,"boldness",refs);
 const [roll,setRoll]=React.useState(""),[second,setSecond]=React.useState("");
 const [portent,setPortent]=React.useState(null);
 const [lucky,setLucky]=React.useState(false),[luckyRoll,setLuckyRoll]=React.useState(""),[luckyChoice,setLuckyChoice]=React.useState("extra");
 const [drunkLuck,setDrunkLuck]=React.useState(false);
 const [slayerDefense,setSlayerDefense]=React.useState(false),[slayerDefenseDie,setSlayerDefenseDie]=React.useState("");
 const prey=monsterSlayer(attrs,refs)?.level>=7?slayerPrey(attrs,refs):null;
 const [checkFeature,setCheckFeature]=React.useState(""),[featureRoll,setFeatureRoll]=React.useState(""),[flash,setFlash]=React.useState(false),[shroudTargets,setShroudTargets]=React.useState([]);
 const canLuck=luckyAvailable(attrs,refs),features=checkFeatureOptions(attrs,"save",refs),selectedFeature=features.find(f=>f.id===checkFeature);
 let rows=[],error="",result=null,mode="normal",drunkCan=false;try{rows=pendingConcentration(attrs);mode=checkRollMode(attrs,{kind:"save",ability:"cos",concentration:true},refs,dynamic).mode;drunkCan=mode==="disadvantage"&&drunkenLuckAvailable(attrs,refs)&&!portent;if(drunkLuck&&drunkCan)mode="normal";if(rows.length&&(roll||portent)&&(!lucky||luckyRoll)){const input={supportDieRoll:supportDie?supportDieRoll:"",baneDie:selfBaned(attrs)?baneDie:"",peaceRoll,elixirDie:boldness?elixirDie:"",roll,second,portent,drunkLuck,luckyRoll:lucky?luckyRoll:"",luckyChoice,flash,checkFeature,featureRoll,shroudTargets:checkFeature==="arcane-deflection"?shroudTargets:[],...(prey&&slayerDefense?{slayerDefenseTarget:prey.target,slayerDefenseDie}: {})};result=resolveConcentrationSave(attrs,input,refs,dynamic);if(mindSharpener&&result.mindSharpenerReady)result=resolveConcentrationSave(attrs,{...input,mindSharpener:true},refs,dynamic);}}catch(e){error=e.message;}
 if(!rows.length)return null;
 return <section className="space-y-2 border border-gold-deep/50 p-3" aria-label="Prova di concentrazione">
 <h4 className="font-heading text-gold">Mantieni la concentrazione · CD {rows[0].dc}</h4>
 <p className="text-sm">{rows.length>1?rows.length+" tiri da risolvere":"Tiro salvezza su Costituzione"}</p>
 {selfBaned(attrs)&&<label className="block">Anatema · d4 reale da sottrarre<input className="w-full min-h-11 border bg-input p-2" type="number" min="1" max="4" disabled={disabled} value={baneDie} onChange={e=>setBaneDie(e.target.value)}/></label>}
 {supportDie&&<label className="block">{supportDie.label} · d4 facoltativo<input className="w-full min-h-11 border bg-input p-2" type="number" min="1" max="4" disabled={disabled} value={supportDieRoll} onChange={e=>setSupportDieRoll(e.target.value)}/></label>}
 {boldness&&<label className="block">Elisir di Audacia · d4<input className="w-full min-h-11 border bg-input p-2" type="number" min="1" max="4" value={elixirDie} onChange={e=>setElixirDie(e.target.value)}/></label>}<PeaceDiePicker attrs={attrs} refs={refs} value={peaceRoll} onChange={setPeaceRoll} disabled={disabled}/>
 <PortentPicker attrs={attrs} refs={refs} value={portent} onChange={v=>{setPortent(v);setLucky(false);setLuckyRoll("");setCheckFeature("");setFeatureRoll("");setSecond("");}} disabled={disabled} alreadyRolled={Boolean(roll)}/>
 {!portent&&<label className="block text-sm">d20<input aria-label="d20 concentrazione" type="number" inputMode="numeric" min="1" max="20" value={roll} onChange={e=>setRoll(e.target.value)} className="w-full bg-input border border-border p-2"/></label>}
 {(drunkCan||drunkLuck)&&<label className="block"><input type="checkbox" checked={drunkLuck} onChange={e=>{setDrunkLuck(e.target.checked);setRoll("");setSecond("");}}/> Fortuna dell’Ubriacone · 2 Ki</label>}
 {!portent&&mode!=="normal"&&<label className="block text-sm">Secondo d20 ({mode==="advantage"?"vantaggio":"svantaggio"})<input type="number" inputMode="numeric" min="1" max="20" value={second} onChange={e=>setSecond(e.target.value)} className="w-full bg-input border border-border p-2"/></label>}
 {!portent&&(canLuck||lucky)&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lucky} disabled={!canLuck&&!lucky} onChange={e=>{setLucky(e.target.checked);setLuckyRoll("");setLuckyChoice("extra");}}/> Usa 1 punto fortuna</label>}
 {lucky&&<><label className="block text-sm">d20 aggiuntivo<input type="number" min="1" max="20" inputMode="numeric" value={luckyRoll} onChange={e=>setLuckyRoll(e.target.value)} className="w-full bg-input border border-border p-2"/></label><label className="block text-sm">Dado da usare<select className="w-full bg-input border border-border p-2" value={luckyChoice} onChange={e=>setLuckyChoice(e.target.value)}><option value="extra">Aggiuntivo</option><option value="first">Primo</option>{mode!=="normal"&&<option value="second">Secondo</option>}</select></label></>}
 {flashAvailable(attrs,refs)&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={flash} onChange={e=>setFlash(e.target.checked)}/> Usa Lampo di Genio</label>}
 {prey&&<div className="space-y-1"><label><input type="checkbox" checked={slayerDefense} onChange={e=>{setSlayerDefense(e.target.checked);setSlayerDefenseDie("");}}/> La preda {prey.target} ha imposto questo TS</label>{slayerDefense&&<label className="block">Difesa Soprannaturale · d6 effettivo<input className="w-full bg-input border p-2" type="number" min="1" max="6" value={slayerDefenseDie} onChange={e=>setSlayerDefenseDie(e.target.value)}/></label>}</div>}
 {!portent&&features.length>0&&<label className="block text-sm">Privilegio sul tiro di concentrazione<select className="w-full bg-input border border-border p-2" value={checkFeature} onChange={e=>{setCheckFeature(e.target.value);setFeatureRoll("");setShroudTargets([]);}}><option value="">Nessuno</option>{features.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>}
 {selectedFeature?.die>0&&<label className="block text-sm">{selectedFeature.id==="favored-gods"?"Totale dei 2d4":"Risultato del d"+selectedFeature.die}<input type="number" min={selectedFeature.id==="favored-gods"?2:1} max={selectedFeature.die} className="w-full bg-input border border-border p-2" value={featureRoll} onChange={e=>setFeatureRoll(e.target.value)}/></label>}
 {checkFeature==="arcane-deflection"&&<DeflectingShroudPicker attrs={attrs} refs={refs} targets={shroudTargets} onChange={setShroudTargets} disabled={disabled}/>}
 {result?.mindSharpenerReady&&<label className="block text-sm" data-testid="mind-sharpener-choice"><input type="checkbox" checked={mindSharpener} disabled={disabled} onChange={e=>setMindSharpener(e.target.checked)}/> Mente Acuta · reazione, 1 carica ({result.mindSharpenerReady.remaining} disponibili): trasforma il tiro fallito in successo.</label>}
 {result&&<p className="text-sm text-gold">Totale {result.total} · {result.mindSharpener?"Mente Acuta · ":""}{result.success?(result.concentrationEnded?"Incantesimo consumato":"Concentrazione mantenuta"):"Concentrazione interrotta"}</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}
 <Button type="button" className="w-full" disabled={disabled||!result} onClick={()=>{try{onChange(result.patch);setMindSharpener(false);setBaneDie("");setSupportDieRoll("");setPeaceRoll(null);setElixirDie("");setDrunkLuck(false);setPortent(null);setCheckFeature("");setFeatureRoll("");setShroudTargets([]);setFlash(false);setRoll("");setSecond("");setLucky(false);setLuckyRoll("");setLuckyChoice("extra");toast.success(result.success?(result.concentrationEnded?"Incantesimo consumato":"Concentrazione mantenuta"):"Concentrazione terminata");}catch(e){toast.error(e.message);}}}>REGISTRA TIRO</Button>
 </section>;
}
