import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {heldArtificerTool} from "@/lib/artificerTools";
import {tinkeringLimit,tinkeringTargets,tinkeringState,tinkeringEffects,tinkeringDetail,ownsTinkeringTarget,applyTinkering,endTinkering} from "@/lib/artificerInfusions";
import {actionBlock} from "@/lib/turnActions";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
const empty=()=>({message:"",seconds:"",kind:"sound",content:"",words:"",visual:""});
export default function TinkeringPanel({attrs,refs,dynamic,disabled,onChange}){
 const [target,setTarget]=React.useState(""),[effect,setEffect]=React.useState(""),[detail,setDetail]=React.useState(empty),[touched,setTouched]=React.useState({});
 let rows=[],targets=[],error="",block="",tool=null,detailValid=false;try{rows=tinkeringState(attrs);targets=tinkeringTargets(attrs).filter(t=>!rows.some(r=>r.target===t.target));block=actionBlock(attrs,"action");tool=heldArtificerTool(attrs);}catch(e){error=e.message;}
 try{if(effect){tinkeringDetail(effect,detail);detailValid=true;}}catch{}
 const update=(k,v)=>setDetail(d=>({...d,[k]:v}));
 const limit=tinkeringLimit(attrs,refs,dynamic);
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="artificer-tinkering"><h4 className="font-heading text-gold">Invenzione Magica · {rows.length}/{limit||"—"}</h4>
 <p data-testid="tinkering-tool" className="text-sm">{tool?"Strumenti impugnati: "+tool.name:"Impugna arnesi da scasso o strumenti artigiani."}</p>{!limit&&<p className="text-xs">Attendi l’Intelligenza effettiva.</p>}
 {rows.map(r=>{const owned=ownsTinkeringTarget(attrs,r.target);return <div key={r.target} className="space-y-1 text-sm"><div className="flex items-center justify-between gap-2"><span>{r.item} · {tinkeringEffects.find(([id])=>id===r.effect)?.[1]}</span><Button type="button" size="sm" variant="outline" disabled={disabled||Boolean(block)||!owned&&!touched[r.target]} onClick={()=>{try{onChange(endTinkering(attrs,r.target,{touch:touched[r.target]===true}));}catch(e){toast.error(e.message);}}}>TERMINA</Button></div>{r.detail?<p className="text-xs">{r.detail.message?r.detail.message+" · "+r.detail.seconds+" s":r.detail.content?r.detail.content:[r.detail.visual,r.detail.words].filter(Boolean).join(" · ")}</p>:r.effect!=="light"&&<p className="text-xs">Contenuto precedente non registrato.</p>}{!owned&&<label className="text-xs"><input type="checkbox" checked={touched[r.target]===true} onChange={e=>setTouched(old=>({...old,[r.target]:e.target.checked}))}/> Sto toccando questo oggetto effettivo</label>}</div>;})}
 <label className="text-sm block">Oggetto minuscolo<select className={field} value={target} onChange={e=>setTarget(e.target.value)}><option value="">Scegli oggetto nell’inventario</option>{targets.map(r=><option key={r.target} value={r.target}>{r.name}</option>)}</select></label>
 <label className="text-sm block">Effetto<select className={field} value={effect} onChange={e=>{setEffect(e.target.value);setDetail(empty());}}><option value="">Scegli effetto</option>{tinkeringEffects.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>
 {effect==="message"&&<><label className="block text-xs">Messaggio pronunciato<input className={field} maxLength="500" value={detail.message} onChange={e=>update("message",e.target.value)}/></label><label className="block text-xs">Durata effettiva (secondi)<input className={field} type="number" min="0.1" max="6" step="0.1" value={detail.seconds} onChange={e=>update("seconds",e.target.value)}/></label></>}
 {effect==="sound"&&<><label className="block text-xs">Tipo<select className={field} value={detail.kind} onChange={e=>update("kind",e.target.value)}><option value="sound">Suono non verbale</option><option value="odor">Odore</option></select></label><label className="block text-xs">Descrizione dell’effetto<input className={field} maxLength="200" value={detail.content} onChange={e=>update("content",e.target.value)}/></label></>}
 {effect==="image"&&<><label className="block text-xs">Testo statico (max 25 parole)<textarea className={field} maxLength="250" value={detail.words} onChange={e=>update("words",e.target.value)}/></label><label className="block text-xs">Immagine, linee o forme (facoltativo)<input className={field} maxLength="200" value={detail.visual} onChange={e=>update("visual",e.target.value)}/></label></>}
 {block&&<p className="text-xs text-muted-foreground">{block}</p>}{error&&<p role="alert">{error}</p>}
 <Button type="button" className="w-full" disabled={disabled||!target||!effect||!detailValid||!tool||Boolean(error||block)||!limit} onClick={()=>{try{onChange(applyTinkering(attrs,target,effect,refs,dynamic,detail));setTarget("");setEffect("");setDetail(empty());}catch(e){toast.error(e.message);}}}>APPLICA MAGIA MINORE</Button>
 {rows.length>=limit&&limit>0&&<p className="text-xs">Al superamento del limite termina l’effetto più vecchio.</p>}</section>;
}
