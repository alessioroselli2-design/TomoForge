import {armorStrengthReduction} from "@/lib/armorStrengthRules";
import {movementBaseKnown} from "@/lib/classMovementSpeed";
import {armorTrainingPenalty} from "@/lib/armorTrainingRules";
import React from "react";
import {Shield,RefreshCw} from "lucide-react";
import {Button} from "@/components/ui/button";
import {EFFECTS_KEY,signed} from "@/lib/dynamicEquipment";

export default function DynamicEquipmentPanel({dynamic,disabled,onChange,attributes={},sourceRefs=[]}){
 const [base,setBase]=React.useState("");
 if(!dynamic)return null;
 const armorTraining=armorTrainingPenalty(attributes,dynamic,sourceRefs),armorWeight=armorStrengthReduction(attributes,sourceRefs,dynamic);
 const {config,rows,status}=dynamic,limit=dynamic.attunementLimit??3,count=config.attuned.length+(dynamic.infusionAttunementCount??0);
 const patch=next=>{const {baseAcOverride,...saved}=config;onChange({[EFFECTS_KEY]:{...saved,baseAc:baseAcOverride?saved.baseAc:null,...next}});};
 const validBase=/^\d+$/.test(base)&&Number(base)<=50;
 const changeWeapon=(id,key,value)=>patch({weapons:{...config.weapons,[id]:{...config.weapons[id],[key]:value}}});
 const attune=row=>{
  if(count>=limit||row.attunementEligibility?.status==="blocked")return;
  patch({attuned:[...config.attuned,{id:row.card_id,name:row.name}]});
 };
 return <section className="space-y-3 border border-gold-deep/50 p-3" data-testid="dynamic-equipment">
  <h4 className="font-heading text-lg text-gold flex items-center gap-2"><Shield className="w-5 h-5"/> Effetti in gioco</h4>
  {armorWeight?.reduction===3&&<p data-testid="armor-strength-penalty" className="text-sm text-amber-200">Forza {armorWeight.score} / {armorWeight.required}: velocità −3 m{!movementBaseKnown(attributes)?" · verifica il valore di partenza della scheda":""}.</p>}
  {armorTraining.active&&<p data-testid="armor-training-penalty" className="border border-amber-500/60 bg-amber-500/10 p-2 text-sm text-amber-200">Senza competenza: {armorTraining.items.map(r=>r.name).join(", ")}. Non puoi lanciare incantesimi; svantaggio ai tiri per colpire, prove e tiri salvezza di Forza o Destrezza.</p>}
   <div className="flex items-center justify-between gap-2 border-b border-gold-deep/30 pb-3"><div><p className="text-xs text-muted-foreground">CA in gioco</p><p data-testid="dynamic-ac" className="text-3xl font-heading text-gold">{dynamic.ac??"—"}</p><p className="text-xs text-muted-foreground">CA di partenza: {config.baseAc??"—"}</p></div>{(status==="partial"||status==="error")&&<Button variant="outline" type="button" size="sm" onClick={dynamic.refresh} disabled={disabled} aria-label="Aggiorna effetti"><RefreshCw className="w-4 h-4"/></Button>}</div>
   {status==="loading"&&<p role="status" className="text-sm text-muted-foreground">Aggiornamento delle carte…</p>}
   {status==="partial"&&<p role="alert" className="text-sm text-gold">Alcune fonti non sono disponibili: i totali vanno verificati.</p>}
   {status==="ready"&&!rows.length&&<p className="text-sm text-muted-foreground">Equipaggia una carta per vedere i suoi effetti.</p>}

   {rows.map(row=><article key={row.card_id} className="border border-border p-3 space-y-2">
    <strong className="text-gold break-words">{row.name}</strong>{row.stage&&<p className="text-xs capitalize text-muted-foreground">{row.stage}</p>}
    {row.note&&<p className="text-xs text-muted-foreground">{row.note}</p>}{row.attunementNote&&<p className="text-xs text-gold">{row.attunementNote}</p>}
    {row.requiresAttunement&&!row.attuned&&<div className="space-y-1"><p className="text-xs text-muted-foreground">Se hai completato il legame magico e ne soddisfi i requisiti ({count}/{limit}), puoi attivarlo.</p><Button type="button" variant="outline" size="sm" disabled={disabled||count>=limit||row.attunementEligibility?.status==="blocked"} onClick={()=>attune(row)}>SINTONIZZA</Button></div>}
    {row.kind==="armor"&&<p className="text-sm">CA armatura: {row.ac??"—"}{row.armorBonus?"; bonus magico "+signed(row.armorBonus):""}</p>}
    {row.kind==="shield"&&<p className="text-sm">Bonus scudo: {signed(row.shield)}</p>}
    {row.extraAc!==undefined&&<p className="text-sm">Bonus CA: {signed(row.extraAc)}</p>}
    {row.forMin!=null&&<p className="text-sm">Forza minima: {row.forMin}</p>}
    {row.cosMin!=null&&<p className="text-sm">Costituzione minima: {row.cosMin}</p>}
    {[["des","Destrezza"],["int","Intelligenza"],["sag","Saggezza"],["car","Carisma"]].filter(([key])=>row[key+"Min"]!=null).map(([key,label])=><p key={key} className="text-sm">{label} minima: {row[key+"Min"]}</p>)}
    {row.kind==="weapon"&&<>
     <p className="text-sm">Bonus magico: {signed(row.weaponBonus)}</p>
     <div className="grid grid-cols-2 gap-2"><p className="border border-gold-deep/40 p-2 text-sm">Attacco <strong className="block text-xl text-gold">{signed(row.attack)}</strong></p><p className="border border-gold-deep/40 p-2 text-sm">Danno base <strong className="block text-xl text-gold">{row.dice&&row.damageBonus!==null?row.dice+(row.damageBonus?" "+signed(row.damageBonus):""):"—"}</strong>{typeof row.damageType==="string"&&row.damageType}</p></div>
     <details><summary className="text-xs text-gold cursor-pointer">{row.attack===null?"Completa attacco (se necessario)":"Modifica calcolo attacco"}</summary><div className="mt-2">     <div className="grid grid-cols-2 gap-2"><label className="text-xs text-muted-foreground">Caratteristica<select aria-label={"Caratteristica "+row.name} className="block w-full min-h-10 bg-input border border-border text-sm" disabled={disabled} value={config.weapons[row.card_id]?.ability||row.ability||""} onChange={e=>changeWeapon(row.card_id,"ability",e.target.value)}><option value="">Automatica / non nota</option><option value="for">Forza</option><option value="des">Destrezza</option></select></label>
     <label className="text-xs text-muted-foreground">Competenza<select aria-label={"Competenza "+row.name} className="block w-full min-h-10 bg-input border border-border text-sm" disabled={disabled} value={String(config.weapons[row.card_id]?.proficient??row.proficient??"")} onChange={e=>changeWeapon(row.card_id,"proficient",e.target.value===""?null:e.target.value==="true")}><option value="">Automatica / non nota</option><option value="true">Sì</option><option value="false">No</option></select></label></div>
</div></details>
    </>}
   </article>)}
   {dynamic.resistances.length>0&&<p className="text-sm">Resistenze dalle carte: <strong className="text-gold">{dynamic.resistances.join(", ")}</strong></p>}
   {dynamic.notices.map((notice,i)=><p key={i} className="text-xs text-muted-foreground">{notice}</p>)}
   <details className="border-t border-border pt-3"><summary className="text-sm text-gold cursor-pointer">Impostazioni facoltative{(config.attuned.length>0||rows.some(r=>r.requiresAttunement))&&" · Sintonia ("+count+"/"+limit+")"}</summary><div className="space-y-2 mt-3">
    {config.attuned.map(r=><div key={r.id} className="flex items-center justify-between gap-2"><span className="text-sm break-words">{r.name}</span><button type="button" className="text-xs underline text-gold shrink-0" disabled={disabled} onClick={()=>{if(window.confirm("Interrompere la sintonia?"))patch({attuned:config.attuned.filter(x=>x.id!==r.id)})}}>Interrompi</button></div>)}
    <label className="text-xs text-muted-foreground block" htmlFor="base-ac-change">CA di partenza (senza le carte collegate)</label><p className="text-xs text-muted-foreground">Di norma si usa la CA già presente nella scheda. Se comprende già i bonus di una carta che stai collegando, correggila qui per non contarli due volte.</p><div className="flex gap-2"><input id="base-ac-change" type="number" inputMode="numeric" min="0" max="50" value={base} onChange={e=>setBase(e.target.value)} placeholder={String(config.baseAc??"")} className="w-24 bg-input border border-border px-2" disabled={disabled}/><Button type="button" variant="outline" disabled={disabled||!validBase} onClick={()=>{patch({baseAc:Number(base)});setBase("");}}>AGGIORNA</Button></div>
   </div></details>
   <p className="text-xs text-muted-foreground">Gli effetti condizionali e le regole speciali restano manuali. Salva la sessione per conservare le modifiche.</p>
 </section>;
}
