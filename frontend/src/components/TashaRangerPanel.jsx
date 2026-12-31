import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {classFeatures,featurePool} from "@/lib/classFeatures";
import {tashaRangerInfo,learnFeySkill,beguilingTwist,repeatTwistSave,swarmFlight,startSwarmFlight,swarmCover} from "@/lib/tashaRanger";
import {RangerSaveFields} from "./RangerHitPicker";
const field="w-full bg-obsidian border border-border rounded p-2 text-sm";
export default function TashaRangerPanel({attrs,refs=[],disabled,onChange}){
 const [skill,setSkill]=React.useState(""),[twist,setTwist]=React.useState({trigger:"charm",effect:"charm"}),[repeat,setRepeat]=React.useState({});
 let p;try{p=tashaRangerInfo(attrs,refs);}catch(e){return <p className="text-sm text-amber-200">{e.message}</p>;}
 if(!p)return null;
 const use=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const f=id=>classFeatures(attrs,refs).find(r=>r.id===id),pool=id=>{const x=f(id);return x?featurePool(attrs,x):null;};
 const set=(k,v)=>setTwist(t=>({...t,[k]:v}));
 const flight=swarmFlight(attrs,refs);
 return <section className="space-y-2 border border-gold-deep/50 p-3" data-testid="tasha-ranger">
 <h3 className="font-heading text-gold">{p.fey?"Viandante Fatato":"Custode degli Sciami"}</h3>
 {p.fey&&<><p>Colpi Terribili · {p.fey.level>=11?"1d6":"1d4"} psichico per creatura e turno (pannello Attacchi).</p>
 <p>Fascino Ultraterreno · bonus Saggezza al Carisma (minimo +1).</p>
 {p.state.skill?<p>Competenza: {p.state.skill}</p>:<div className="space-y-1"><label className="block">Competenza acquisita<select className={field} disabled={disabled} value={skill} onChange={e=>setSkill(e.target.value)}><option value="">Scegli abilità</option>{["Inganno","Intrattenere","Persuasione"].map(x=><option key={x} value={x.toLowerCase()}>{x}</option>)}</select></label><Button disabled={disabled||!skill} onClick={()=>use(()=>learnFeySkill(attrs,skill,refs))}>Acquisisci competenza</Button></div>}
 {p.fey.level>=7&&<details className="space-y-1 border p-2"><summary className="cursor-pointer">Scambio Seducente · reazione</summary><p>Vantaggio automatico ai TS contro charme e paura.</p>
 <label className="block">Creatura che ha superato il tiro<input className={field} value={twist.source??""} onChange={e=>set("source",e.target.value)}/></label>
 <label className="block">Distanza (m)<input className={field} type="number" min="0" max="36" value={twist.sourceDistance??""} onChange={e=>set("sourceDistance",e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={twist.sourceVisible===true} onChange={e=>set("sourceVisible",e.target.checked)}/> Creatura visibile</label>
 <label className="block">Tipo TS<select className={field} value={twist.trigger} onChange={e=>set("trigger",e.target.value)}><option value="charm">Charme</option><option value="fear">Paura</option></select></label>
 <label className="block"><input type="checkbox" checked={twist.sourceSucceeded===true} onChange={e=>set("sourceSucceeded",e.target.checked)}/> TS effettivamente riuscito</label>
 <label className="block">Altra creatura bersaglio<input className={field} value={twist.target??""} onChange={e=>set("target",e.target.value)}/></label>
 <label className="block">Distanza (m)<input className={field} type="number" min="0" max="36" value={twist.distance??""} onChange={e=>set("distance",e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={twist.visible===true} onChange={e=>set("visible",e.target.checked)}/> Bersaglio visibile</label>
 <label className="block">Effetto scelto<select className={field} value={twist.effect} onChange={e=>set("effect",e.target.value)}><option value="charm">Affascinato</option><option value="fear">Spaventato</option></select></label>
 <p>TS Saggezza CD {p.dc}</p><RangerSaveFields value={twist} onChange={setTwist}/>
 <Button disabled={disabled} onClick={()=>{if(use(()=>beguilingTwist(attrs,twist,refs)))setTwist({trigger:"charm",effect:"charm"});}}>Risolvi Scambio Seducente</Button>
 </details>}
 {p.state.twists.map(t=><details key={t.target} className="space-y-1 border p-2"><summary>{t.target} · {t.effect==="charm"?"Affascinato":"Spaventato"} · {t.remaining} round</summary>
 <p>Alla fine del suo turno: TS Saggezza CD {p.dc}</p><RangerSaveFields value={repeat[t.target]??{}} onChange={x=>setRepeat(v=>({...v,[t.target]:x}))}/>
 <Button disabled={disabled} onClick={()=>{if(use(()=>repeatTwistSave(attrs,{...repeat[t.target],target:t.target,endTurn:true},refs)))setRepeat(v=>({...v,[t.target]:{}}));}}>Registra TS finale</Button></details>)}
 {p.fey.level>=11&&<p>Rinforzi Fatati · Evoca Folletto dal grimorio ({pool("fey-reinforcements")?.available??0} lanci gratuiti).</p>}
 {p.fey.level>=15&&<p>Viandante Velato · Passo Velato dal grimorio ({pool("misty-wanderer")?.available??0} utilizzi gratuiti).</p>}
 </>}
 {p.swarm&&<><p>Sciame Riunito · 1d{p.swarm.level>=11?8:6} perforante, spostamento o movimento, una volta per turno dopo un colpo.</p>
 {p.swarm.level>=7&&<><p>Marea Avvolgente · {pool("swarm-flight")?.available??0}/{pool("swarm-flight")?.total??0}</p>{flight&&<p className="text-gold">Volo 3 m, fluttuare · {flight.rounds} round</p>}<Button disabled={disabled||!pool("swarm-flight")?.available} onClick={()=>use(()=>startSwarmFlight(attrs,refs))}>Attiva Marea Avvolgente</Button></>}
 {swarmCover(attrs,refs)>0&&<p className="text-gold">Sciame Possente · mezza copertura fino al prossimo turno (+2 CA e TS Des).</p>}
 {p.swarm.level>=15&&<p>Dispersione Brulicante · {pool("swarm-disperse")?.available??0}/{pool("swarm-disperse")?.total??0} · registro danni.</p>}
 </>}
 {p.state.last?.twist&&<p className="text-sm">Ultimo TS di {p.state.last.twist.target}: {p.state.last.twist.total} ({p.state.last.twist.success?"riuscito":"fallito"}).</p>}
 {p.state.last?.swarm&&<p className="text-sm">Ultimo sciame: {p.state.last.swarm.target} · {p.state.last.swarm.kind==="damage"?p.state.last.swarm.total+" perforanti":p.state.last.swarm.kind==="self"?"spostamento 1,5 m":p.state.last.swarm.success?"TS riuscito":"spostamento "+p.state.last.swarm.distance+" m"}</p>}
 {p.state.last?.disperse&&<p className="text-sm">Teletrasporto: {p.state.last.disperse.destination} · {p.state.last.disperse.distance} m</p>}
 {p.state.last?.feyCast?.companion&&<p className="text-sm">{p.state.last.feyCast.companion.target} teletrasportato a {p.state.last.feyCast.companion.destination}</p>}
 </section>;
}
