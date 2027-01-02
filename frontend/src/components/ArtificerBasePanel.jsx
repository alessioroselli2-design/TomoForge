import {heldArtificerTool} from "@/lib/artificerTools";
import {giftEverLiving} from "@/lib/warlockInvocationFeatures";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {artificerLevel} from "@/lib/artificerInfusions";
import {rightToolOptions,rightTool,storingSpellOptions,storingItems,storeSpell,storedSpellInfo,storedSpellConcentrationBlock,produceStoredSpell,soulArtificeSave} from "@/lib/artificerBase";
const field="w-full bg-input border p-2 min-h-11";
const input=(label,obj,set,k,type="text")=><label className="block">{label}<input className={field} type={type} value={obj[k]??""} onChange={e=>set(s=>({...s,[k]:e.target.value}))}/></label>;
const check=(label,obj,set,k)=><label className="block"><input type="checkbox" checked={obj[k]===true} onChange={e=>set(s=>({...s,[k]:e.target.checked}))}/> {label}</label>;
const select=(label,obj,set,k,items)=><label className="block">{label}<select className={field} value={obj[k]??""} onChange={e=>set(s=>({...s,[k]:e.target.value}))}><option value="">Scegli</option>{items.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>;
const button=(label,disabled,onClick)=><Button type="button" disabled={disabled} onClick={onClick}>{label}</Button>;
export default function ArtificerBasePanel({attrs,refs,catalog,dynamic,disabled,onChange}){
 const [tool,setTool]=React.useState({id:"",completed:false}),[store,setStore]=React.useState({item:"",spell:""}),[use,setUse]=React.useState({holder:"",self:true,held:false,healTarget:"",healRoll:"",damageOutcome:"",damageRoll:""});
 const l=artificerLevel(attrs,refs);
 if(l<3)return null;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 let tools=[],items=[],spells=[],info=null,heldTool=null;try{heldTool=heldArtificerTool(attrs);tools=rightToolOptions(attrs,catalog,refs);items=storingItems(attrs,catalog,refs);spells=storingSpellOptions(attrs,catalog,refs);info=storedSpellInfo(attrs,catalog,refs,dynamic);}catch(e){return <p role="alert">{e.message}</p>;}
 const concentrationBlock=storedSpellConcentrationBlock(attrs,info?.card,catalog,use.self);
 const s=info?.state,profile=info?.card?.attributes?.danno_dadi_verificati;
 const results=profile?.mode==="attack"?[["hit","Colpito"],["critical","Critico"],["miss","Mancato"]]:profile?.mode==="save"?[["failure","TS fallito"],["success","TS riuscito"]]:[["damage","Danni diretti"]];
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="artificer-base"><h3 className="font-heading text-gold">Artefice · Privilegi di classe</h3>
 <details><summary>Lo Strumento Più Adatto</summary><p>Un’ora con strumenti artigiani o da scasso: crea un nuovo set di strumenti artigiani entro 1,5 m in uno spazio libero. Quello creato in precedenza scompare.</p>{select("Strumento dal catalogo",tool,setTool,"id",tools.map(t=>[t.id,t.name]))}<p data-testid="right-tool-held">{heldTool?"Strumenti effettivamente impugnati: "+heldTool.name:"Impugna arnesi da scasso o strumenti artigiani."}</p>{check("Lavoro di un’ora completato",tool,setTool,"completed")}{button("CREA STRUMENTO",disabled||!tool.id||!tool.completed||!heldTool,()=>apply(()=>rightTool(attrs,tool,catalog,refs)))}{attrs.strumento_creato_artefice&&<p>Creato: {attrs.strumento_creato_artefice.name}</p>}</details>
 {info&&<details><summary>Oggetto che Custodisce l’Incantesimo</summary><p>Al termine del riposo lungo custodisci un incantesimo da Artefice di livello 1–2, con tempo di lancio di un’azione, su arma o focus effettivo.</p>{select("Oggetto",store,setStore,"item",items.map(t=>[t.id,t.name]))}{select("Incantesimo",store,setStore,"spell",spells.map(t=>[t.name,t.name]))}{button("CUSTODISCI INCANTESIMO",disabled||!store.item||!store.spell||s.created||info.pendingInt,()=>apply(()=>storeSpell(attrs,store,catalog,refs,dynamic)))}
 {info.pendingInt&&<p>Attendi l’Intelligenza effettiva dell’equipaggiamento.</p>}{s.item&&<><p>{s.item.name} · {s.spell.name} · {info.available}/{s.total} usi · CD {info.dc} · attacco +{info.attack}</p>{check("Lo uso io (azione)",use,setUse,"self")}{!use.self&&input("Creatura che lo usa",use,setUse,"holder")}{use.self?<p role="status">{info.held?"Oggetto impugnato nella scheda.":"Impugna l’oggetto nell’equipaggiamento della scheda."}</p>:check("L’oggetto è impugnato dalla creatura",use,setUse,"held")}
 {s.spell.name.toLowerCase()==="cura ferite"&&<>{input("Bersaglio della cura (Me stesso per curarti)",use,setUse,"healTarget")}{use.healTarget.trim().toLowerCase()==="me stesso"&&giftEverLiving(attrs,refs)?<p>Dono degli Imperituri: dadi di cura massimizzati.</p>:input("Totale d8",use,setUse,"healRoll","number")}</>}
 {profile&&!profile.per&&<>{select("Esito del danno effettivo (facoltativo)",use,setUse,"damageOutcome",results)}{use.damageOutcome&&use.damageOutcome!=="miss"&&input("Totale dei dadi effettivi",use,setUse,"damageRoll","number")}</>}
 {concentrationBlock&&<p role="status">{concentrationBlock}</p>}{button("PRODUCE EFFETTO (AZIONE DEL PORTATORE)",disabled||!info.available||!info.card||info.pendingInt||Boolean(concentrationBlock)||(use.self?!info.held:!use.held||!use.holder.trim()),()=>apply(()=>produceStoredSpell(attrs,{...use,holder:use.self?"Me stesso":use.holder,id:"tf:stored:"+Date.now()},catalog,refs,dynamic)))}{s.last&&<p>{s.last.holder} · {s.last.name}{s.last.concentration?" · concentrazione del portatore":""}{s.last.healing!==undefined?" · "+s.last.healing+" PF":""}{s.last.damage!==undefined?" · "+s.last.damage+" danni":""}</p>}</>}
 </details>}
 {l>=20&&<p>Anima dell’Artificio: +{soulArtificeSave(attrs,refs)} a tutti i tiri salvezza. In caso di calo a 0 PF non letale sul colpo, la scheda propone nella risoluzione danni di terminare un’infusione attiva come reazione.</p>}
 </section>;
}
