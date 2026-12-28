import React from "react";
import {Shield,RefreshCw} from "lucide-react";
import {Button} from "@/components/ui/button";
import {EFFECTS_KEY,signed} from "@/lib/dynamicEquipment";

export default function DynamicEquipmentPanel({dynamic,disabled,onChange}){
 const [base,setBase]=React.useState("");
 if(!dynamic)return null;
 const {config,rows,status}=dynamic;
 const patch=next=>onChange({[EFFECTS_KEY]:{...config,...next}});
 const validBase=/^\d+$/.test(base)&&Number(base)<=50;
 const changeWeapon=(id,key,value)=>patch({weapons:{...config.weapons,[id]:{...config.weapons[id],[key]:value}}});
 const attune=row=>{
  if(config.attuned.length>=3)return;
  if(window.confirm("Confermi la sintonia di "+row.name+" e tutti i suoi requisiti?"))patch({attuned:[...config.attuned,{id:row.card_id,name:row.name}]});
 };
 return <section className="space-y-3 border border-gold-deep/50 p-3" data-testid="dynamic-equipment">
  <div className="flex items-center justify-between gap-2"><h4 className="font-heading text-lg text-gold flex items-center gap-2"><Shield className="w-5 h-5"/> Effetti dell’equipaggiamento</h4>
   {config.enabled&&<button type="button" className="text-xs underline text-muted-foreground" disabled={disabled} onClick={()=>patch({enabled:false})}>Disattiva</button>}</div>
  {!config.enabled?<><p className="text-sm text-muted-foreground">Collega le carte alle statistiche di gioco. Riponendole tornerai ai valori base.</p>
   <label className="block text-xs text-gold" htmlFor="base-ac-setup">CA senza le carte collegate (senza armatura e scudo)</label>
   <div className="flex flex-wrap gap-2"><input id="base-ac-setup" type="number" inputMode="numeric" min="0" max="50" value={base} onChange={e=>setBase(e.target.value)} placeholder="Es. 12" className="w-24 min-h-11 bg-input border border-border px-2 text-base" disabled={disabled}/>
   <Button type="button" disabled={disabled||!validBase} onClick={()=>patch({enabled:true,baseAc:Number(base)})}>ATTIVA EFFETTI</Button></div></>:<>
   <div className="flex items-center justify-between gap-2 border-b border-gold-deep/30 pb-3"><div><p className="text-xs text-muted-foreground">CA in gioco</p><p data-testid="dynamic-ac" className="text-3xl font-heading text-gold">{dynamic.ac??"—"}</p><p className="text-xs text-muted-foreground">Base senza carte: {config.baseAc??"—"}</p></div><Button variant="outline" type="button" size="sm" onClick={dynamic.refresh} disabled={disabled||status==="loading"} aria-label="Aggiorna effetti"><RefreshCw className="w-4 h-4"/></Button></div>
   {status==="loading"&&<p role="status" className="text-sm text-muted-foreground">Aggiornamento delle carte…</p>}
   {status==="partial"&&<p role="alert" className="text-sm text-gold">Alcune fonti non sono disponibili: i totali vanno verificati.</p>}
   {status==="ready"&&!rows.length&&<p className="text-sm text-muted-foreground">Equipaggia una carta per vedere i suoi effetti.</p>}
   {status==="ready"&&rows.length>0&&<div className="grid grid-cols-3 gap-1">{[["for","FOR"],["des","DES"],["cos","COS"],["int","INT"],["sag","SAG"],["car","CAR"]].map(([key,label])=><div key={key} className="border border-border p-2 text-center"><div className="text-xs text-muted-foreground">{label}</div><div className="text-xl text-gold">{dynamic.scores[key]??"—"}</div></div>)}</div>}
   {rows.map(row=><article key={row.card_id} className="border border-border p-3 space-y-2">
    <strong className="text-gold break-words">{row.name}</strong>{row.stage&&<p className="text-xs capitalize text-muted-foreground">{row.stage}</p>}
    {row.note&&<p className="text-xs text-muted-foreground">{row.note}</p>}
    {row.requiresAttunement&&!row.attuned&&<Button type="button" variant="outline" size="sm" disabled={disabled||config.attuned.length>=3} onClick={()=>attune(row)}>CONFERMA SINTONIA</Button>}
    {row.kind==="armor"&&<p className="text-sm">CA armatura: {row.ac??"—"}{row.armorBonus?"; bonus magico "+signed(row.armorBonus):""}</p>}
    {row.kind==="shield"&&<p className="text-sm">Bonus scudo: {signed(row.shield)}</p>}
    {row.extraAc!==undefined&&<p className="text-sm">Bonus CA: {signed(row.extraAc)}</p>}
    {row.forMin!=null&&<p className="text-sm">Forza minima: {row.forMin}</p>}
    {row.cosMin!=null&&<p className="text-sm">Costituzione minima: {row.cosMin}</p>}
    {row.kind==="weapon"&&<>
     <p className="text-sm">Bonus magico: {signed(row.weaponBonus)}</p>
     <div className="grid grid-cols-2 gap-2"><label className="text-xs text-muted-foreground">Caratteristica<select aria-label={"Caratteristica "+row.name} className="block w-full min-h-10 bg-input border border-border text-sm" disabled={disabled} value={config.weapons[row.card_id]?.ability||""} onChange={e=>changeWeapon(row.card_id,"ability",e.target.value)}><option value="">Scegli</option><option value="for">Forza</option><option value="des">Destrezza</option></select></label>
     <label className="text-xs text-muted-foreground">Competenza<select aria-label={"Competenza "+row.name} className="block w-full min-h-10 bg-input border border-border text-sm" disabled={disabled} value={String(config.weapons[row.card_id]?.proficient??"")} onChange={e=>changeWeapon(row.card_id,"proficient",e.target.value===""?null:e.target.value==="true")}><option value="">Scegli</option><option value="true">Sì</option><option value="false">No</option></select></label></div>
     <div className="grid grid-cols-2 gap-2"><p className="border border-gold-deep/40 p-2 text-sm">Attacco <strong className="block text-xl text-gold">{signed(row.attack)}</strong></p><p className="border border-gold-deep/40 p-2 text-sm">Danno base <strong className="block text-xl text-gold">{row.dice&&row.damageBonus!==null?row.dice+(row.damageBonus?" "+signed(row.damageBonus):""):"—"}</strong>{typeof row.damageType==="string"&&row.damageType}</p></div>
    </>}
   </article>)}
   {dynamic.resistances.length>0&&<p className="text-sm">Resistenze dalle carte: <strong className="text-gold">{dynamic.resistances.join(", ")}</strong></p>}
   {dynamic.notices.map((notice,i)=><p key={i} className="text-xs text-muted-foreground">{notice}</p>)}
   <details className="border-t border-border pt-3"><summary className="text-sm text-gold cursor-pointer">Sintonia ({config.attuned.length}/3) e CA base</summary><div className="space-y-2 mt-3">
    {config.attuned.map(r=><div key={r.id} className="flex items-center justify-between gap-2"><span className="text-sm break-words">{r.name}</span><button type="button" className="text-xs underline text-gold shrink-0" disabled={disabled} onClick={()=>{if(window.confirm("Interrompere la sintonia?"))patch({attuned:config.attuned.filter(x=>x.id!==r.id)})}}>Interrompi</button></div>)}
    <label className="text-xs text-muted-foreground block" htmlFor="base-ac-change">Modifica CA senza carte</label><div className="flex gap-2"><input id="base-ac-change" type="number" inputMode="numeric" min="0" max="50" value={base} onChange={e=>setBase(e.target.value)} placeholder={String(config.baseAc??"")} className="w-24 bg-input border border-border px-2" disabled={disabled}/><Button type="button" variant="outline" disabled={disabled||!validBase} onClick={()=>{patch({baseAc:Number(base)});setBase("");}}>AGGIORNA</Button></div>
   </div></details>
   <p className="text-xs text-muted-foreground">Si calcolano solo gli effetti permanenti riconosciuti. Danni extra, magie, condizioni, PF e regole speciali restano manuali. Salva la sessione per conservare le impostazioni.</p>
  </>}
 </section>;
}
