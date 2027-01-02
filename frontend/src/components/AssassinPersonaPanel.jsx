import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {assassin} from "@/lib/assassinRules";
import {assassinPersonaState,createInfiltrationIdentity,studyImpostorPersona,adoptAssassinPersona,activeAssassinPersona} from "@/lib/assassinPersonas";
const field="w-full min-h-11 border border-border bg-input p-2 text-base";
const identityBlank={name:"",history:"",profession:"",affiliations:"",days:"",cost:"",invented:false};
const studyBlank={name:"",hours:"",speech:"",writing:"",mannerisms:""};
export default function AssassinPersonaPanel({attrs,refs,disabled,onChange}){
 const context=assassin(attrs,refs);
 const [identity,setIdentity]=React.useState(identityBlank),[study,setStudy]=React.useState(studyBlank);
 if(!context||context.level<9)return null;
 let state,active,error="",identityError="",studyError="",identityPatch=null,studyPatch=null;
 try{state=assassinPersonaState(attrs);active=activeAssassinPersona(attrs,refs);}catch(e){error=e.message;}
 if(state){try{identityPatch=createInfiltrationIdentity(attrs,identity,refs);}catch(e){identityError=e.message;}if(context.level>=13)try{studyPatch=studyImpostorPersona(attrs,study,refs);}catch(e){studyError=e.message;}}
 const updateIdentity=p=>setIdentity(v=>({...v,...p})),updateStudy=p=>setStudy(v=>({...v,...p}));
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const input=(label,value,update,maxLength=200)=><label className="block">{label}<input className={field} disabled={disabled} maxLength={maxLength} value={value} onChange={e=>update(e.target.value)}/></label>;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="assassin-persona-panel">
 <h4 className="font-heading text-gold">Maestro Infiltrato{context.level>=13?" / Impostore":""}</h4>
 {error&&<p role="alert">{error}</p>}
 {active&&<div className="border border-border p-2 space-y-1"><strong className="text-gold">Identità in uso: {active.name}</strong><p>{active.kind==="identity"?"Il travestimento viene creduto finché non emerge un motivo evidente per dubitarne.":"L’imitazione è convincente per osservatori non sospettosi; nelle prove di Inganno per evitare di essere smascherato puoi ottenere il vantaggio."}</p><Button type="button" variant="outline" disabled={disabled} onClick={()=>apply(()=>adoptAssassinPersona(attrs,null,refs))}>TERMINA IDENTITÀ</Button></div>}
 {state&&<>
 <details className="space-y-2"><summary className="cursor-pointer text-gold">Crea una nuova identità · 7 giorni, 25 mo</summary>
 <p className="text-xs text-muted-foreground">Registra la preparazione realmente svolta nel gioco. Non modifica il denaro o il tempo corrente della scheda.</p>
 {input("Nome della nuova identità",identity.name,v=>updateIdentity({name:v}),100)}
 {input("Storia inventata",identity.history,v=>updateIdentity({history:v}))}
 {input("Professione",identity.profession,v=>updateIdentity({profession:v}),100)}
 {input("Affiliazioni",identity.affiliations,v=>updateIdentity({affiliations:v}),150)}
 <label className="block"><input type="checkbox" checked={identity.invented} onChange={e=>updateIdentity({invented:e.target.checked})}/> Nuova identità inventata, non una persona esistente</label>
 <label className="block">Giorni effettivi di preparazione<input type="number" min="7" max="36500" className={field} value={identity.days} onChange={e=>updateIdentity({days:e.target.value})}/></label>
 <label className="block">Monete d’oro effettivamente spese<input type="number" min="25" max="25" className={field} value={identity.cost} onChange={e=>updateIdentity({cost:e.target.value})}/></label>
 {identity.name&&identityError&&<p className="text-xs text-amber-200">{identityError}</p>}
 <Button type="button" className="w-full" disabled={disabled||!identityPatch} onClick={()=>{if(apply(()=>createInfiltrationIdentity(attrs,identity,refs)))setIdentity(identityBlank);}}>REGISTRA IDENTITÀ CREATA</Button>
 </details>
 {state.identities.map(r=><div key={r.key} className="border border-border p-2 space-y-1"><strong>{r.name} · {r.profession}</strong><p className="text-xs">{r.history} · {r.affiliations}</p><Button type="button" variant="outline" className="w-full" disabled={disabled||state.active===r.key} onClick={()=>apply(()=>adoptAssassinPersona(attrs,r.key,refs))}>ADOTTA IDENTITÀ</Button></div>)}
 {context.level>=13&&<><details className="space-y-2"><summary className="cursor-pointer text-gold">Impostore · studia una persona per 3 ore</summary>
 {input("Persona realmente studiata",study.name,v=>updateStudy({name:v}),100)}
 <label className="block">Ore effettive di studio<input type="number" min="3" step="0.5" className={field} value={study.hours} onChange={e=>updateStudy({hours:e.target.value})}/></label>
 {input("Osservazioni sulla parlata",study.speech,v=>updateStudy({speech:v}))}
 {input("Osservazioni sulla calligrafia",study.writing,v=>updateStudy({writing:v}))}
 {input("Osservazioni sui modi",study.mannerisms,v=>updateStudy({mannerisms:v}))}
 {study.name&&studyError&&<p className="text-xs text-amber-200">{studyError}</p>}
 <Button type="button" className="w-full" disabled={disabled||!studyPatch} onClick={()=>{if(apply(()=>studyImpostorPersona(attrs,study,refs)))setStudy(studyBlank);}}>REGISTRA STUDIO COMPLETATO</Button>
 </details>{state.studies.map(r=><div key={r.key} className="border border-border p-2 space-y-1"><strong>{r.name} · {r.hours} ore di studio</strong><Button type="button" variant="outline" className="w-full" disabled={disabled||state.active===r.key} onClick={()=>apply(()=>adoptAssassinPersona(attrs,r.key,refs))}>IMITA PERSONA</Button></div>)}</>}
 </>}
 </section>;
}
