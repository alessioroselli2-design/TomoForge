import {survivorEligible,championTurnStart} from "@/lib/advancedClassRules";
import React from "react";
import {Button} from "@/components/ui/button";
import {Swords,Shield} from "lucide-react";
import {toast} from "sonner";
import CombatAttackPanel from "@/components/CombatAttackPanel";
import {actionBlock,turnState,consumeTurnAction,gameRuleset,recordDashAction} from "@/lib/turnActions";
import {classIncapacitated} from "@/lib/classFeatures";
import {nextRound,spellCastBlock,activeEffects} from "@/lib/characterLivingCards";

// Choose a concrete action performed at the table, never an action-budget checkbox.
const commonActions=["Scatto","Disimpegno","Schivata","Aiuto","Nascondersi","Cercare","Preparare","Usare un oggetto"];
export default function TurnActionsPanel({attributes,sourceRefs,disabled,onChange,catalog,dynamic,compact=false,showAttack=true}){
 const [notice,setNotice]=React.useState("");
 let turn,concentration,incapacity="",error="";
 try{turn=turnState(attributes);concentration=activeEffects(attributes).find(r=>r.concentration);incapacity=spellCastBlock(attributes);}catch(e){error=e.message;}
 const apply=(fn,message="")=>{if(disabled||error)return;try{onChange(fn(attributes));setNotice(message);}catch(e){toast.error(e.message);}};
 const unavailable=disabled||Boolean(error)||classIncapacitated(attributes);
 const actionUnavailable=unavailable||Boolean(turn&&actionBlock(attributes,"action"));
 const reactionUnavailable=unavailable||Boolean(turn&&actionBlock(attributes,"reaction"));
 return <section className={compact?"space-y-2 border border-gold-deep/65 bg-obsidian/50 p-2.5":"space-y-3 border border-gold-deep/65 bg-obsidian/50 p-3 sm:p-4"} data-testid="turn-actions">
  <div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-heading text-base sm:text-lg text-gold"><Swords className="h-4 w-4"/> Turno{turn?" "+turn.round:""}</h3><span className="text-xs text-muted-foreground">5e {gameRuleset(attributes,sourceRefs)}</span></div>
  {error?<p role="alert" className="text-sm text-amber-200">{error}</p>:<>
   <div hidden={!showAttack} className="space-y-2">
    <CombatAttackPanel key={turn.round} attributes={attributes} sourceRefs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>
    <details className="border border-gold-deep/30 p-2">
     <summary className="cursor-pointer text-sm text-gold">Altre azioni</summary>
     <div className="mt-2 grid grid-cols-2 gap-1.5">
      {commonActions.map(label=><Button type="button" key={label} variant="outline" className="min-h-11 whitespace-normal px-1.5 text-xs" disabled={actionUnavailable} onClick={()=>apply(a=>label==="Scatto"?recordDashAction(a):consumeTurnAction(a,"action"),label+" registrato")}>{label}</Button>)}
     </div>
    </details>
   </div>
   {survivorEligible(attributes,sourceRefs)&&!turn.survivorStarted&&<Button type="button" className="w-full" variant="outline" disabled={disabled||Boolean(dynamic?.enabled&&dynamic.status!=="ready")} onClick={()=>apply(a=>championTurnStart(a,sourceRefs,dynamic),"Inizio turno registrato")}>INIZIA TURNO</Button>}
   {incapacity&&<p className="text-sm text-amber-200">{incapacity}</p>}
   {notice&&<p role="status" className="text-xs text-gold">{notice}</p>}
   <div className="flex items-center justify-between gap-2 border-t border-gold-deep/30 pt-2">
    <div className="min-w-0 text-xs sm:text-sm"><span className="text-gold">Concentrazione: </span>{concentration?concentration.name:"Libera"}</div>
    <Button type="button" data-testid="turn-reaction" variant="outline" title="Registra una reazione effettuata al tavolo" aria-label="Registra reazione al tavolo" className="shrink-0 min-h-11 px-2 text-xs" disabled={reactionUnavailable} onClick={()=>apply(a=>consumeTurnAction(a,"reaction"),"Reazione registrata")}><Shield className="w-4 h-4 mr-1"/>{turn.reaction?"Reazione usata":"Reazione"}</Button>
   </div>
   <Button type="button" data-testid="turn-next-round" variant={compact?"default":"outline"} className={compact?"w-full min-h-11 bg-gold text-obsidian":"w-full"} disabled={disabled} onClick={()=>apply(a=>nextRound(a,sourceRefs,dynamic))}>{compact?"TERMINA TURNO":"AVANZA DI UN ROUND"}</Button>
  </>}
 </section>;
}
