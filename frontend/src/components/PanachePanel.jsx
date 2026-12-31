import React from "react";
import {Button} from "@/components/ui/button";
import {swashbuckler} from "@/lib/swashbuckler";
import {resolvePanache,panacheAvailable,endPanache} from "@/lib/panache";
import {checkRollMode,checkFeatureOptions,luckyAvailable,flashAvailable} from "@/lib/checkRules";
import {turnState} from "@/lib/turnActions";
const field="w-full min-h-11 border border-border bg-input p-2 text-base";
const blank={name:"",heard:false,sharedLanguage:false,hostile:"",distance:"",enemyTotal:"",charmImmune:"",roll:"",second:"",externalMode:"normal",luckyRoll:"",luckyChoice:"extra",checkFeature:"",featureRoll:"",flash:false};
const descriptions={hostile:"Svantaggio agli attacchi contro bersagli diversi da te; niente attacchi di opportunità contro altri.",friendly:"Affascinata da te; ti considera una conoscenza amichevole.",conditional:"Affascinata solo se non immune: decide il Master.",immune:"Il bersaglio è immune all’essere affascinato.", "out-of-range":"Il bersaglio è già oltre 18 m; l’effetto termina.",none:"La prova non supera l'Intuizione."};
export default function PanachePanel({attrs,refs,dynamic,catalog,disabled,onChange}){
 const context=swashbuckler(attrs,refs);
 const [form,setForm]=React.useState(blank),[result,setResult]=React.useState(""),[lucky,setLucky]=React.useState(false);
 const set=(k,v)=>setForm(old=>({...old,[k]:v}));
 if(!context||context.level<9)return null;
 const available=panacheAvailable(attrs,refs);
 let rule,preview=null,error="",targets=[],features=[];
 try{targets=turnState(attrs).panacheTargets??[];rule=checkRollMode(attrs,{kind:"skill",skill:"Persuasione",externalMode:form.externalMode},refs,dynamic);features=checkFeatureOptions(attrs,"skill",refs,catalog,"Persuasione");if(form.roll)preview=resolvePanache(attrs,{...form,hostile:form.hostile===""?undefined:form.hostile==="yes",charmImmune:form.charmImmune==="unknown"?"unknown":form.charmImmune===""?undefined:form.charmImmune==="yes",luckyRoll:lucky?form.luckyRoll:""},refs,dynamic,catalog);}catch(e){if(form.roll)error=e.message;}
 const selected=features.find(f=>f.id===form.checkFeature);
 return <details className="space-y-2 border border-gold-deep/40 p-3 text-sm"><summary className="font-heading text-gold">Spavalderia · prova contrapposta</summary>
 {targets.map(t=><div key={t.name} className="border border-border p-2"><strong>{t.name} · {Math.max(0,t.expiresRound-turnState(attrs).round)} round</strong><p>{descriptions[t.kind]}</p><p className="text-xs">Termina se {t.kind==="hostile"?"un compagno attacca o colpisce la creatura con un incantesimo, oppure vi allontanate oltre 18 m.":"tu o un compagno le fate del male."}</p><Button type="button" variant="outline" className="w-full" disabled={disabled} onClick={()=>onChange(endPanache(attrs,t.name,refs))}>TERMINA EFFETTO</Button></div>)}
 {!available&&<p className="text-xs text-amber-200">Serve un’azione disponibile.</p>}
 {available&&<>
 <label className="block">Creatura bersaglio<input className={field} maxLength={100} value={form.name} onChange={e=>set("name",e.target.value)}/></label>
 <label className="flex items-center gap-2"><input type="checkbox" checked={form.heard} onChange={e=>set("heard",e.target.checked)}/> La creatura può sentirti</label>
 <label className="flex items-center gap-2"><input type="checkbox" checked={form.sharedLanguage} onChange={e=>set("sharedLanguage",e.target.checked)}/> Avete una lingua in comune</label>
 <label className="block">La creatura è ostile?<select className={field} value={form.hostile} onChange={e=>set("hostile",e.target.value)}><option value="">Scegli</option><option value="yes">Sì</option><option value="no">No</option></select></label>
 {form.hostile==="yes"&&<label className="block">Distanza (metri)<input type="number" step="0.5" min="0" className={field} value={form.distance} onChange={e=>set("distance",e.target.value)}/></label>}
 {form.hostile==="no"&&<label className="block">Immune all'essere affascinata?<select className={field} value={form.charmImmune} onChange={e=>set("charmImmune",e.target.value)}><option value="">Scegli</option><option value="yes">Sì</option><option value="no">No</option><option value="unknown">Non noto</option></select></label>}
 <label className="block">Tuo tiro di Persuasione<select className={field} value={form.externalMode} onChange={e=>setForm(old=>({...old,externalMode:e.target.value,second:""}))}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>
 <label className="block">d20<input type="number" min="1" max="20" className={field} value={form.roll} onChange={e=>set("roll",e.target.value)}/></label>{rule?.mode&&rule.mode!=="normal"&&<label className="block">Secondo d20<input type="number" min="1" max="20" className={field} value={form.second} onChange={e=>set("second",e.target.value)}/></label>}
 <label className="block">Totale della prova di Intuizione della creatura<input type="number" min="-30" max="99" className={field} value={form.enemyTotal} onChange={e=>set("enemyTotal",e.target.value)}/></label>
 {luckyAvailable(attrs,refs)&&<label className="flex items-center gap-2"><input type="checkbox" checked={lucky} onChange={e=>{setLucky(e.target.checked);set("luckyRoll","");}}/> Usa Fortunato</label>}{lucky&&<><label className="block">d20 di fortuna<input type="number" min="1" max="20" className={field} value={form.luckyRoll} onChange={e=>set("luckyRoll",e.target.value)}/></label><label className="block">Dado scelto<select className={field} value={form.luckyChoice} onChange={e=>set("luckyChoice",e.target.value)}><option value="extra">Aggiuntivo</option><option value="first">Primo</option>{rule?.mode!=="normal"&&<option value="second">Secondo</option>}</select></label></>}
 {flashAvailable(attrs,refs)&&<label className="flex items-center gap-2"><input type="checkbox" checked={form.flash} onChange={e=>set("flash",e.target.checked)}/> Usa Lampo di Genio</label>}
 {features.length>0&&<label className="block">Privilegio sul tiro<select className={field} value={form.checkFeature} onChange={e=>setForm(old=>({...old,checkFeature:e.target.value,featureRoll:""}))}><option value="">Nessuno</option>{features.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>}
 {selected?.die>0&&<label className="block">Risultato del d{selected.die}<input type="number" min="1" max={selected.die} className={field} value={form.featureRoll} onChange={e=>set("featureRoll",e.target.value)}/></label>}
 {preview&&<p className="text-gold">{preview.total} contro {preview.enemyTotal} · {descriptions[preview.effect]}</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}
 <Button type="button" className="w-full" disabled={disabled||!preview||lucky&&!form.luckyRoll} onClick={()=>{onChange(preview.patch);setResult(preview.target+": "+descriptions[preview.effect]);setForm(blank);setLucky(false);}}>REGISTRA SPAVALDERIA</Button>
 </>}
 {result&&<p role="status">{result}</p>}
 </details>;
}
