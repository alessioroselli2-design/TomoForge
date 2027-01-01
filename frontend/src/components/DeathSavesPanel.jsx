import {giftEverLiving} from "@/lib/warlockInvocationFeatures";
import {rageBeyondDeathActive} from "@/lib/classFeatures";
import React from "react";
import {Button} from "@/components/ui/button";
import {deathSaveState,deathSaveOptions,resolveDeathSave,stabilizeDeathSave,recoverStableDeathSave} from "@/lib/deathSaves";
const field="w-full min-h-11 bg-input border border-border px-2 py-1 text-base";
const blank={roll:"",second:"",mode:"normal",bonus:"",feature:"",featureRoll:"",extraRoll:"",luckyChoice:"extra",elixirDie:"",defyRoll:""};
const resultText={defy:"Sfidare la Morte: recuperi PF",deferred:"Tre fallimenti: morte rinviata finché dura l’ira",revived:"20 naturale: recuperi 1 PF",stable:"Tre successi: stabilizzato",dead:"Tre fallimenti: personaggio morto",success:"Tiro riuscito",failure:"Tiro fallito"};
export default function DeathSavesPanel({attrs,refs,dynamic,disabled,onChange}){
 const [form,setForm]=React.useState(blank),[healRoll,setHealRoll]=React.useState(""),[hours,setHours]=React.useState(""),[notice,setNotice]=React.useState("");
 const set=(key,value)=>setForm(old=>({...old,[key]:value}));
 let state,info,error="",preview=null,stablePatch=null;
 try{state=deathSaveState(attrs,refs);if(state?.status==="rolling"){info=deathSaveOptions(attrs,refs,dynamic);if(form.roll&&info?.ready)preview=resolveDeathSave(attrs,form,refs,dynamic);}else if(state?.status==="stable"&&healRoll&&hours)stablePatch=recoverStableDeathSave(attrs,healRoll,hours,refs);}catch(e){error=e.message;}
 const effectiveMode=info?.phantomAdvantage?(form.mode==="disadvantage"?"normal":"advantage"):form.mode;
 if(!state)return error?<p className="text-xs text-amber-200">{error}</p>:notice?<p role="status" className="text-gold">{notice}</p>:null;
 const apply=patch=>{onChange(patch);setForm(blank);};
 const rageBeyondDeath=rageBeyondDeathActive(attrs,refs),feature=info?.options.find(o=>o.id===form.feature);
 return <section className="space-y-2 border border-crimson p-3 text-sm" data-testid="death-save-panel"><h3 className="font-heading text-lg text-gold">Tiri salvezza contro morte</h3>
 {rageBeyondDeath&&<p className="text-gold">Ira Imperitura · resti cosciente a 0 PF finché l’ira è attiva. Il danno massiccio può ancora ucciderti.</p>}
 {state.status==="deferred"?<p role="status">Tre fallimenti: sei ancora vivo durante l’ira, ma devi recuperare almeno 1 PF prima che termini. La stabilizzazione da sola non annulla la morte rinviata.</p>:state.status==="dead"?<p role="status">Personaggio morto{state.cause==="massive"?" per danno massiccio":state.cause==="instant"?" per un effetto di morte istantanea":""}. Una cura normale non lo riporta in vita. Dopo una risurrezione effettiva, imposta i PF reali in Regola PF attuali e temporanei.</p>:state.status==="stable"?<><p role="status">Stabilizzato · 0 PF{rageBeyondDeath?", cosciente finché l’ira dura":", privo di sensi"}. Non effettua altri tiri salvezza contro morte.</p>{!rageBeyondDeath&&<><p className="text-xs">Se non guarito, recupera 1 PF dopo 1d4 ore reali.</p><div className="grid grid-cols-2 gap-2"><label>d4 delle ore<input className={field} type="number" min="1" max="4" value={healRoll} onChange={e=>setHealRoll(e.target.value)}/></label><label>Ore trascorse<input className={field} type="number" min="1" value={hours} onChange={e=>setHours(e.target.value)}/></label></div><Button type="button" className="w-full" disabled={disabled||!stablePatch} onClick={()=>{apply(stablePatch);setNotice("Recuperato 1 PF.");}}>REGISTRA RIPRESA</Button></>}</>:<>
 <div className="grid grid-cols-2 gap-2"><p className="text-green-300">Successi: {state.successes}/3</p><p className="text-red-300">Fallimenti: {state.failures}/3</p></div>
 {!info?.ready?<p>Il prossimo tiro avviene all'inizio del tuo prossimo turno.</p>:<>
 <p className="text-xs">CD 10, nessuna caratteristica. {info.proficiency>0?"Anima Adamantina: competenza +"+info.proficiency+".":""} {info.aura>0?"Aura di Protezione +"+info.aura+".":""}</p>
 {info.phantomAdvantage&&<p className="text-gold">Pegni dei Defunti: vantaggio automatico{effectiveMode==="normal"?" annullato da svantaggio esterno":""}.</p>}<div className="grid grid-cols-2 gap-2"><label>Modalità esterna<select className={field} value={form.mode} onChange={e=>setForm(old=>({...old,mode:e.target.value,second:"",luckyChoice:"extra"}))}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label><label>d20<input className={field} type="number" min="1" max="20" value={form.roll} onChange={e=>set("roll",e.target.value)}/></label></div>
 {effectiveMode!=="normal"&&<label className="block">Secondo d20<input className={field} type="number" min="1" max="20" value={form.second} onChange={e=>set("second",e.target.value)}/></label>}
 <label className="block">Bonus/malus esterno effettivo (se presente)<input className={field} type="number" min="-20" max="30" value={form.bonus} onChange={e=>set("bonus",e.target.value)}/></label>
 {info.options.length>0&&<label className="block">Privilegio applicabile<select className={field} value={form.feature} onChange={e=>setForm(old=>({...old,feature:e.target.value,featureRoll:"",extraRoll:"",luckyChoice:"extra"}))}><option value="">Nessuno</option>{info.options.map(o=><option key={o.id} value={o.id}>{o.label} · {o.available} disponibili</option>)}</select></label>}
 {feature&&<label className="block">Dado {feature.id==="favored-gods"?"d4":feature.id==="dark-luck"?"d10":"d20"}<input className={field} type="number" min="1" max={feature.id==="favored-gods"?4:feature.id==="dark-luck"?10:20} value={form.featureRoll} onChange={e=>set("featureRoll",e.target.value)}/></label>}
 {feature?.id==="favored-gods"&&<label className="block">Secondo d4<input className={field} type="number" min="1" max="4" value={form.extraRoll} onChange={e=>set("extraRoll",e.target.value)}/></label>}
 {feature?.id==="lucky"&&<label className="block">Dado scelto<select className={field} value={form.luckyChoice} onChange={e=>set("luckyChoice",e.target.value)}><option value="extra">Fortunato</option><option value="first">Primo d20</option>{effectiveMode!=="normal"&&<option value="second">Secondo d20</option>}</select></label>}
 {info.boldness&&<label className="block">Audacia · d4<input className={field} type="number" min="1" max="4" value={form.elixirDie} onChange={e=>set("elixirDie",e.target.value)}/></label>}
 {info.soul>0&&<p>Anima dell’Artificio: +{info.soul} al tiro.</p>}
 {info.defyAvailable&&(form.defyRoll!==""||preview&&["success","stable","revived"].includes(preview.result))&&(giftEverLiving(attrs,refs)?<label className="block"><input type="checkbox" checked={form.defyRoll!==""} onChange={e=>set("defyRoll",e.target.checked?"8":"")}/> Usa Sfidare la Morte (facoltativo) · d8 massimizzato</label>:<label className="block">Sfidare la Morte (facoltativo) · d8<input className={field} type="number" min="1" max="8" value={form.defyRoll} onChange={e=>set("defyRoll",e.target.value)}/></label>)}
 {preview&&<p className="text-gold">d20 {preview.die} · totale {preview.total} · {resultText[preview.result]}</p>}
 <Button type="button" className="w-full" disabled={disabled||!preview} onClick={()=>{apply(preview.patch);setNotice(resultText[preview.result]);}}>REGISTRA TIRO CONTRO MORTE</Button></>}
 <Button type="button" variant="outline" className="w-full" disabled={disabled} onClick={()=>{try{apply(stabilizeDeathSave(attrs,refs));setNotice("Stabilizzazione registrata.");}catch(e){setNotice(e.message);}}}>REGISTRA STABILIZZAZIONE AVVENUTA AL TAVOLO</Button><p className="text-xs">Solo se Medicina CD 10, magia o un altro effetto ti ha realmente stabilizzato.</p>
 </>}
 {error&&<p className="text-amber-200">{error}</p>}{notice&&<p role="status" className="text-gold">{notice}</p>}
 </section>;
}
