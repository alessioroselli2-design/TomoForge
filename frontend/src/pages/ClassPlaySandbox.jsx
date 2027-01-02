import {subclassOptionLabel} from "@/lib/subclassEligibility";
import {canonicalClassName} from "@/lib/classPlayCatalog";
import React from "react";
import {Link} from "react-router-dom";
import {FlaskConical,RotateCcw} from "lucide-react";
import {Button} from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import CharacterPlayPanel from "@/components/CharacterPlayPanel";
import MulticlassLevelUpPanel from "@/components/MulticlassLevelUpPanel";
import MulticlassSplit from "@/components/MulticlassSplit";
import {DEMO_CLASSES,sandboxCharacter,sandboxMultiCharacter,sandboxSpells,demoGuide} from "@/lib/classSandbox";
import {normalizeRuleName as norm} from "@/lib/transformationState";
import useClassPlayCatalog from "@/lib/useClassPlayCatalog";
const input="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
function Progression({record,level,title}){
 if(!record?.progression?.length)return null;
 return <details className="border border-gold-deep/40 p-3"><summary className="cursor-pointer font-heading text-gold">{title} · dal manuale</summary><p className="my-2 text-xs text-muted-foreground">Fonte: {record.source.title}{record.source.page?" p. "+record.source.page:""}. Questa lista mostra i privilegi sbloccati, non implica che siano tutti già automatizzati.</p><div className="space-y-2">{record.progression.filter(r=>r.level<=level).map((r,i)=><div key={i} className="flex items-start gap-3 text-sm"><span className="shrink-0 text-gold">Liv. {r.level}</span><span>{r.label}</span></div>)}</div></details>;
}
export default function ClassPlaySandbox(){
 const [choice,setChoice]=React.useState("Chierico"),[level,setLevel]=React.useState(5),[subclass,setSubclass]=React.useState(""),[revision,reset]=React.useState(0);
 const [advancing,setAdvancing]=React.useState(false);
 const [attrs,setAttrs]=React.useState(()=>sandboxCharacter("Chierico",5));
 const {data:catalog,status,retry}=useClassPlayCatalog("2014",true,true);
 const subclasses=Array.from(new Map((catalog?.subclasses||[]).filter(r=>canonicalClassName(r.parent)===canonicalClassName(choice)&&r.progression.some(p=>p.level<=level)).map(r=>[norm(r.name),r])).values());
 const activeClass=(catalog?.classes||[]).find(r=>canonicalClassName(r.name)===canonicalClassName(choice)),activeSub=subclasses.find(r=>norm(r.name)===norm(subclass));
 const switchTo=(name,l,sub="")=>{setAdvancing(false);setChoice(name);setLevel(l);setSubclass(sub);setAttrs(sandboxCharacter(name,l,sub));reset(n=>n+1);};
 const multi=Array.isArray(attrs.livelli_classi);
 const switchMulti=(patch)=>{setAdvancing(false);const rows=patch?.livelli_classi??[{classe:"Ladro",livello:3,sottoclasse:""},{classe:"Guerriero",livello:2,sottoclasse:""}];const first=rows[0],next=sandboxMultiCharacter(rows);setChoice(first.classe);setLevel(next.livello);setSubclass(first.sottoclasse);setAttrs(next);reset(n=>n+1);};
 const sourceRefs=activeClass?[{ruleset:activeClass.source.edition}]:[];
 const localSpells=sandboxSpells(attrs,catalog);
 return <div className="min-h-screen bg-obsidian"><Navbar hidePrimaryNav/><main className="mx-auto max-w-3xl px-3 sm:px-6 py-3 space-y-2">
  <Link to="/personaggi" className="text-sm text-gold">← Personaggi</Link>
  <div className="border border-gold-deep/60 bg-card p-3 sm:p-5 space-y-2">
   <h1 className="flex items-center gap-2 font-heading text-xl text-gold"><FlaskConical className="w-6 h-6"/> Collaudo personaggi</h1>
   <p className="text-sm text-muted-foreground">Personaggi dimostrativi · nessuna carta, credito o salvataggio.</p>
   {multi?<MulticlassSplit rows={attrs.livelli_classi} catalog={catalog} onChange={switchMulti} onRemove={()=>switchTo(attrs.livelli_classi[0].classe,attrs.livelli_classi[0].livello,attrs.livelli_classi[0].sottoclasse)}/>:<><div className="grid grid-cols-2 gap-3">
    <label className="text-gold text-sm">Classe<select className={input} value={choice} onChange={e=>switchTo(e.target.value,level)}>{DEMO_CLASSES.map(c=><option key={c}>{c}</option>)}</select></label>
    <label className="text-gold text-sm">Livello<select className={input} value={level} onChange={e=>switchTo(choice,Number(e.target.value))}>{Array.from({length:20},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>
   </div>
   {subclasses.length>0&&<label className="block text-gold text-sm">Sottoclasse<select className={input} value={subclass} onChange={e=>switchTo(choice,level,e.target.value)}><option value="">Nessuna (prova classe base)</option>{subclasses.map(s=><option key={s.id} value={s.name}>{subclassOptionLabel(s)}</option>)}</select></label>}
   {choice==="Druido"&&level>=2&&!subclasses.some(s=>norm(s.name)==="circolo delle stelle")&&<Button type="button" variant="outline" onClick={()=>switchTo(choice,level,"Circolo delle Stelle")}>PROVA CIRCOLO DELLE STELLE</Button>}
   <Button type="button" data-testid="demo-multiclass" variant="outline" className="w-full" onClick={()=>switchMulti()}>+ MULTICLASSE</Button></>}
   <div className="flex flex-wrap gap-1.5">
    {["Ladro","Chierico","Stregone"].map(name=><Button key={name} type="button" size="sm" variant={choice===name?"default":"outline"} data-testid={"demo-"+name} onClick={()=>switchTo(name,5)}>{name}</Button>)}
    <Button type="button" size="sm" variant="outline" onClick={()=>multi?switchMulti(attrs):switchTo(choice,level,subclass)}><RotateCcw className="w-3.5 h-3.5 mr-1"/> RIPRISTINA LA PROVA</Button>
   </div>
   {multi&&level<20&&<Button type="button" data-testid="demo-level-up" className="w-full bg-gold text-obsidian" onClick={()=>setAdvancing(true)}>SALI DI LIVELLO</Button>}
   {advancing&&<MulticlassLevelUpPanel demo demoCatalog={catalog} card={{name:"Personaggio dimostrativo",attributes:attrs,source_refs:sourceRefs}} onCancel={()=>setAdvancing(false)} onSave={patch=>{setAttrs(a=>({...a,...patch}));setLevel(patch.livello);setAdvancing(false);reset(n=>n+1);}}/>}
   {status==="loading"&&<p role="status" className="text-xs text-muted-foreground">Caricamento della biblioteca verificata…</p>}
   {status==="error"&&<div role="alert" className="text-sm text-amber-200">Biblioteca non raggiungibile. Le funzioni che richiedono dati del manuale restano bloccate.<Button type="button" variant="outline" onClick={retry}>RIPROVA</Button></div>}
  </div>
  <details className="border border-gold-deep/45 p-2.5 bg-card">
   <summary className="cursor-pointer font-heading text-gold">{multi?attrs.livelli_classi.map(r=>r.classe+" "+r.livello).join(" / "):choice} dimostrativo · Livello {level} · Guida alla prova</summary><p className="text-xs text-muted-foreground mt-2">{subclass||"Classe base"} · Regole 2014</p>
   <p className="mt-3 text-sm">{multi?"Prova i privilegi delle singole classi nel turno condiviso. Gli slot e i recuperi seguono la composizione scelta.":demoGuide[choice]}</p>
   <div className="grid grid-cols-6 gap-1 mt-4 text-center text-xs">{["for","des","cos","int","sag","car"].map(k=><div key={k} className="border border-gold-deep/30 p-1.5"><span className="block text-gold">{k.toUpperCase()}</span><strong>{attrs[k]}</strong></div>)}</div>
   {multi?<div className="mt-2 space-y-2">{attrs.livelli_classi.map(r=><React.Fragment key={r.classe}><Progression record={(catalog?.classes||[]).find(c=>canonicalClassName(c.name)===canonicalClassName(r.classe))} level={r.livello} title={"Progressione "+r.classe}/><Progression record={(catalog?.subclasses||[]).find(c=>norm(c.name)===norm(r.sottoclasse)&&canonicalClassName(c.parent)===canonicalClassName(r.classe))} level={r.livello} title={r.sottoclasse}/></React.Fragment>)}</div>:<div className="mt-2 space-y-2"><Progression record={activeClass} level={level} title="Progressione classe"/><Progression record={activeSub} level={level} title="Progressione sottoclasse"/></div>}
  </details>
  <CharacterPlayPanel key={revision} demo demoCatalog={catalog} demoSpells={localSpells} attributes={attrs} sourceRefs={sourceRefs} onChange={p=>setAttrs(a=>({...a,...p}))} busy={false} conflict={false} dynamic={{enabled:false,status:"ready",scores:attrs}}/>
 </main></div>;
}
