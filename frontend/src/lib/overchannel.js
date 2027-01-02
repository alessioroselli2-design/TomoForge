import {scorchingRayPlan,resolveScorchingRays,verifiedScorchingRay} from "./scorchingRays";
import {magicMissilePlan,resolveMagicMissiles,verifiedMagicMissile} from "./magicMissileRules";
import {spellDamagePlan} from "./spellDamageRules";
import {gameVitals,changeVitals} from "./characterPlay";
import {survivalDamageOptions,resolveSurvivalChoice} from "./survivalRules";
const die=v=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=1&&Number(v)<=12?Number(v):null;
export function overchannelRecoil(a,plan,rolls,refs=[],dynamic){
 if(!plan)return null;
 const values=Array.isArray(rolls)?rolls:[];
 if(values.length!==plan.recoilDice||values.some(v=>die(v)===null))throw Error("Registra tutti i "+plan.recoilDice+"d12 effettivi del contraccolpo.");
 const damage=values.reduce((sum,v)=>sum+Number(v),0);
 return {damage,offer:damage?survivalDamageOptions(a,{damage,type:"Necrotico",critical:false,hp:gameVitals(a)},refs,dynamic):{options:[]}};
}
export function resolveOverchannelEvent(a,card,castLevel,options={}){
 if(options.overchannel!==true)return null;
 const missile=verifiedMagicMissile(card,options.catalog),ray=verifiedScorchingRay(card,options.catalog),p=missile?magicMissilePlan(a,card,castLevel,options):ray?scorchingRayPlan(a,card,castLevel,options):spellDamagePlan(a,card,castLevel,options);
 if(!p?.maximized||!p.overchannel?.validCaster||(missile?!resolveMagicMissiles(a,card,castLevel,options):ray?!resolveScorchingRays(a,card,castLevel,options):!p.outcomes?.includes(p.outcome)))throw Error("Saturazione Magica richiede un lancio da Mago verificato e il suo esito effettivo.");
 const recoil=overchannelRecoil(a,p.overchannel,options.overchannelRolls??[],options.sourceRefs,options.dynamic);
 const survival=options.overchannelSurvival??{};
 if(recoil.offer.options.length&&!survival.choice)throw Error("Il contraccolpo porta a 0 PF: scegli se utilizzare un privilegio di sopravvivenza.");
 const resolved=resolveSurvivalChoice(a,recoil.offer,{survivalChoice:survival.choice==="none"?"":survival.choice,survivalRoll:survival.roll,survivalSecond:survival.second,survivalExternal:survival.external,survivalBonus:survival.bonus,survivalFallback:survival.fallback},options.sourceRefs,options.dynamic,options.catalog);
 return {uses:p.overchannel.uses+1,damage:recoil.damage,resolved};
}
// Damage expressly ignores personal resistance and immunity. Other actual
// survival mechanics, temporary HP, concentration and death rules still apply.
export function applyOverchannelEvent(a,card,castLevel,options={}){
 const event=resolveOverchannelEvent(a,card,castLevel,options);
 if(!event)return null;
 const patch={saturazione_magica_gioco:{version:1,uses:event.uses},...event.resolved.patch};
 if(event.damage)Object.assign(patch,changeVitals({...a,...patch},"damage",event.damage,{preserveOne:event.resolved.survives,sourceRefs:options.sourceRefs}));
 return {patch,damage:event.damage,uses:event.uses,survivedBy:event.resolved.survives};
}
