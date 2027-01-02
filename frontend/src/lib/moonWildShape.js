import {giftEverLiving} from "./warlockInvocationFeatures";
import {activeWildForm,moonContext,validMoonHealing,wildLimits} from "./wildShapeRules";
import {classSlotRows,gameClassContexts,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {changeVitals,gameVitals} from "./characterPlay";
export function moonHealingPlan(a,refs=[],catalog=null){
 const ctx=gameClassContexts(a,refs).find(moonContext),wild=activeWildForm(a);
 if(!ctx||!wild)return null;
 let rule=wild.moonHealing;
 if(!validMoonHealing(rule)&&catalog){try{rule=wildLimits(ctx,catalog).healing;}catch{}}
 if(!validMoonHealing(rule))return null;
 const hp=gameVitals(a);return {current:hp.current,max:hp.max,slots:classSlotRows(a).filter(r=>r.used<r.total),blocked:classIncapacitated(a)?"Personaggio incapacitato.":actionBlock(a,"bonus")};
}
export function moonCombatHeal(a,{slot,dice,catalog}={},refs=[]){
 const plan=moonHealingPlan(a,refs,catalog);
 if(!plan)throw Error("Cura in Forma Selvatica da Combattimento non verificata o forma non attiva.");
 if(plan.blocked)throw Error(plan.blocked);
 if(plan.current>=plan.max)throw Error("La forma è già ai PF massimi.");
 const row=plan.slots.find(r=>String(r.i)===String(slot));
 if(row&&giftEverLiving(a,refs))dice=Array(row.level).fill(8);
 if(!row||!Array.isArray(dice)||dice.length!==row.level||dice.some(v=>!/^\d+$/.test(String(v??""))||!Number.isInteger(Number(v))||Number(v)<1||Number(v)>8))throw Error("Scegli uno slot disponibile e registra un d8 per livello dello slot.");
 const total=dice.reduce((n,v)=>n+Number(v),0);
 return {amount:Math.min(plan.max-plan.current,total),patch:{...changeVitals(a,"heal",total),...consumeTurnAction(a,"bonus"),slot_incantesimi:a.slot_incantesimi.map((r,i)=>i===row.i?{...r,usati:row.used+1}:r)}};
}
