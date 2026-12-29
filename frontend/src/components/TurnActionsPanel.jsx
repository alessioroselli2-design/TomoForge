import React from "react";
import {Button} from "@/components/ui/button";
import {Swords, CheckCircle2, Circle} from "lucide-react";
import {toast} from "sonner";
import {ACTION_LABELS,turnState,consumeTurnAction,gameRuleset,recordAttackAction} from "@/lib/turnActions";
import {classContext,classIncapacitated} from "@/lib/classFeatures";
import {nextRound,spellCastBlock,activeEffects} from "@/lib/characterLivingCards";

export default function TurnActionsPanel({attributes,sourceRefs,disabled,onChange}){
 let turn,concentration,incapacity="",error="";
 try{turn=turnState(attributes);concentration=activeEffects(attributes).find(r=>r.concentration);incapacity=spellCastBlock(attributes);}catch(e){error=e.message;}
 const monk=classContext(attributes,sourceRefs)?.id==="monk";
 const apply=fn=>{if(disabled||error)return;try{onChange(fn(attributes));}catch(e){toast.error(e.message);}};
 return <section className="space-y-3 border border-gold-deep/65 bg-obsidian/50 p-3 sm:p-4" data-testid="turn-actions">
  <div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-heading text-xl text-gold"><Swords className="h-5 w-5"/> Turno personale{turn?" "+turn.round:""}</h3><span className="text-xs text-muted-foreground">5e {gameRuleset(attributes,sourceRefs)}</span></div>
  {error?<p role="alert" className="text-sm text-amber-200">{error}</p>:<>
   <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
    {Object.entries(ACTION_LABELS).map(([kind,label])=>{const used=turn[kind]&&!(kind==="action"&&turn.extraAction);return <button type="button" key={kind} aria-label={used?label+" già usata":"Usa "+label.toLowerCase()} data-testid={"turn-"+kind} disabled={disabled||classIncapacitated(attributes)||used} onClick={()=>apply(a=>consumeTurnAction(a,kind))} className={"min-w-0 border p-2 text-center disabled:cursor-default "+(used?"border-red-900/60 bg-red-950/20":"border-gold-deep/50 bg-card hover:border-gold")}>{used?<CheckCircle2 className="mx-auto mb-1 h-5 w-5 text-amber-300"/>:<Circle className="mx-auto mb-1 h-5 w-5 text-gold"/>}<span className="block text-xs sm:text-sm text-gold">{label}</span><strong className="mt-1 block text-xs">{used?"Usata":kind==="action"&&turn.extraAction?"Azione extra":"Disponibile"}</strong></button>;})}
   </div>
   {monk&&<div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" disabled={disabled||classIncapacitated(attributes)||turn.action&&!turn.extraAction} onClick={()=>apply(a=>recordAttackAction(a,false))}>AZIONE ATTACCO</Button><Button type="button" variant="outline" disabled={disabled||classIncapacitated(attributes)||turn.action&&!turn.extraAction} onClick={()=>apply(a=>recordAttackAction(a,true))}>ATTACCO SENZ’ARMI</Button></div>}
   {incapacity&&<p className="text-sm text-amber-200">{incapacity}</p>}
   <p className="text-sm text-muted-foreground">Indica qui le azioni svolte al tavolo; incantesimi e privilegi interattivi le consumano automaticamente.</p>
   <div className="border-t border-gold-deep/30 pt-2 text-sm"><span className="text-gold">Concentrazione: </span>{concentration?concentration.name:"Libera"}</div>
   <Button type="button" data-testid="turn-next-round" variant="outline" className="w-full" disabled={disabled} onClick={()=>apply(nextRound)}>AVANZA DI UN ROUND</Button>
  </>}
 </section>;
}
