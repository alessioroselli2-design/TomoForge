import {requireFreeConcentration} from "./concentrationGuard";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {exhaustionLevelPatch} from "./exhaustionRules";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {activeEffects} from "./characterLivingCards";
import {gameVitals,changeVitals} from "./characterPlay";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const pb=a=>2+Math.floor((Number(a.livello)-1)/4);
const mod=(a,k)=>{const n=int(a[k],1,30);return n===null?null:Math.floor((n-10)/2);};
export const undeadPatron=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["il non morto","undead","the undead"].includes(c.sub))??null;
export const undyingPatron=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["l'imperituro","l’imperituro","undying","the undying"].includes(c.sub))??null;
const emptyUndead=()=>({version:1,dreadUsed:0,dread:0,fears:[],huskWait:0,projectionUsed:false,projectionPending:false,last:null});
const projectionId="tf:spirit-projection";
export function undeadState(a){
 const s=a.patrono_non_morto_gioco;if(s==null)return emptyUndead();
 if(s.version!==1||int(s.dreadUsed,0,6)===null||int(s.dread,0,10)===null||int(s.huskWait,0,4)===null||typeof s.projectionUsed!=="boolean"||typeof s.projectionPending!=="boolean"||!Array.isArray(s.fears)||s.fears.length>100||s.fears.some(r=>!text(r.target)||int(r.remaining,1,2)===null))throw Error("Registro Patrono Non Morto non riconosciuto.");return s;
}
export function dreadActive(a,refs=[]){return Boolean(undeadPatron(a,refs)&&!activePolymorph(a)&&undeadState(a).dread>0);}
export function projectionActive(a,refs=[]){return Boolean(undeadPatron(a,refs)?.level>=14&&!activePolymorph(a)&&a.effetti_attivi?.some(r=>r.id===projectionId&&r.name==="Proiezione dello Spirito"&&r.concentration===true&&r.mode==="rounds"&&int(r.remaining_rounds,1,600)!==null));}
export function undeadInfo(a,refs=[]){
 const c=undeadPatron(a,refs);if(!c)return null;const s=undeadState(a);
 return {level:c.level,state:s,available:Math.max(0,pb(a)-s.dreadUsed),dc:mod(a,"car")===null?null:8+pb(a)+mod(a,"car"),active:dreadActive(a,refs),projection:projectionActive(a,refs)};
}
export function formOfDread(a,{roll,replace}={},refs=[]){
 const p=undeadInfo(a,refs),n=int(roll,1,10);
 if(!p||!p.available||!able(a)||actionBlock(a,"bonus")||n===null)throw Error("Forma Terrificante: azione bonus, d10 effettivo e utilizzo disponibile.");
 const temp=n+p.level,current=gameVitals(a).temporary;
 const rows=activeEffects(a),effects=rows.filter(r=>!(r.kind==="condition"&&["spaventato","spaventata","frightened"].includes(norm(r.name))));
 return {...consumeTurnAction(a,"bonus"),...(replace===true||current<=temp?changeVitals(a,"temporary",temp):{}),...(effects.length!==rows.length?{effetti_attivi:effects}:{}),patrono_non_morto_gioco:{...p.state,dreadUsed:p.state.dreadUsed+1,dread:10,last:{kind:"dread",temporary:temp}}};
}
export function undeadHitChoices(a,refs=[]){
 if(!undeadPatron(a,refs))return [];const t=turnState(a),items=(t.attacks??[]).flatMap((r,i)=>!r.foregone&&r.targetCreature!==false&&["hit","critical"].includes(r.outcome)&&!(r.channel==="reaction"&&r.reactionOutside===true)?[{id:"weapon:"+i,label:r.weapon,target:r.undeadHitTarget??null,damageType:r.weaponDamageType,damage:r.resolvedWeaponDamage??null}]:[]);
 const s=t.lastSpellDamage;if(s&&["hit","critical"].includes(s.outcome)&&!s.outsideOwnTurn)items.push({id:"spell",label:s.name,target:s.undeadHitTarget??null,damageType:s.damageType,damage:s.total});
 return items;
}
export function dreadFear(a,{hit,target,save,modifier,advantage="normal",second,immune=false}={},refs=[]){
 const p=undeadInfo(a,refs),t=turnState(a),h=undeadHitChoices(a,refs).find(r=>r.id===hit),d1=int(save,1,20),d2=int(second,1,20),bonus=int(modifier,-30,30);
 if(!p?.active||p.dc===null||!h||h.target&&norm(h.target)!==norm(target)||!text(target)||t.dreadFearUsed||!able(a)||typeof immune!=="boolean"||!immune&&(d1===null||bonus===null||!["normal","advantage","disadvantage"].includes(advantage)||advantage!=="normal"&&d2===null))throw Error("Forma Terrificante: colpo effettivo nel tuo turno, creatura e TS Saggezza (una volta per turno).");
 const total=immune?null:(advantage==="advantage"?Math.max(d1,d2):advantage==="disadvantage"?Math.min(d1,d2):d1)+bonus,frightened=!immune&&total<p.dc;
 const fears=p.state.fears.filter(r=>norm(r.target)!==norm(target));
 if(frightened)fears.push({target:target.trim(),remaining:2});if(fears.length>100)throw Error("Troppi bersagli spaventati.");
 return {turno_gioco:{...t,dreadFearUsed:true},patrono_non_morto_gioco:{...p.state,fears,last:{kind:"fear",target:target.trim(),total,dc:p.dc,frightened,immune}}};
}
export function graveTouchAvailable(a,refs=[]){return Boolean(undeadPatron(a,refs)?.level>=6&&able(a)&&!turnState(a).graveTouchUsed);}
export function graveTouchPlan(a,{selected,outcome,outside=false,creature=true,die,conflicting=false}={},refs=[]){
 if(!selected)return null;
 if(!graveTouchAvailable(a,refs)||outside||creature===false||conflicting||!["hit","critical"].includes(outcome))throw Error("Contaminazione Tombale: un attacco riuscito nel tuo turno, una sola volta, senza altra conversione del danno.");
 const count=dreadActive(a,refs)&&int(die,2,100)!==null?(outcome==="critical"?2:1):0;return {type:"necrotico",extraDice:count};
}
export function huskAvailable(a,refs=[]){const p=undeadInfo(a,refs);return Boolean(p?.level>=10&&!p.state.huskWait&&able(a)&&!actionBlock(a,"reaction"));}
export function necroticHusk(a,{roll,wait,targets=[]}={},refs=[]){
 const p=undeadInfo(a,refs),n=int(roll,2,20),cooldown=int(wait,1,4),exhaustion=int(a.indebolimento??a.livello_indebolimento??0,0,6);
 if(!huskAvailable(a,refs)||n===null||cooldown===null||exhaustion===null||exhaustion>=6||!Array.isArray(targets)||targets.length>30||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(r=>!text(r.name)||!dist(r.distance,9)))throw Error("Guscio Necrotico: reazione alla caduta a 0 PF, 2d10, d4 riposi lunghi, creature distinte entro 9 m.");
 return {patch:{...consumeTurnAction(a,"reaction"),...exhaustionLevelPatch(a,exhaustion+1,refs),patrono_non_morto_gioco:{...p.state,huskWait:cooldown,last:{kind:"husk",damage:n+p.level,targets:targets.map(r=>r.name.trim()),exhaustion:exhaustion+1}}},lethalExhaustion:exhaustion===5,damage:n+p.level};
}
export function startProjection(a,refs=[]){
 requireFreeConcentration(a);
 const p=undeadInfo(a,refs);if(!p||p.level<14||p.state.projectionUsed||!able(a)||actionBlock(a,"action"))throw Error("Proiezione dello Spirito: azione, una volta per riposo lungo.");
 const rows=[...activeEffects(a),{id:projectionId,kind:"spell",name:"Proiezione dello Spirito",concentration:true,mode:"rounds",remaining_rounds:600,note:"Corpo inerte; corpo e spirito condividono PF.",duration_label:"Concentrazione, fino a 1 ora"}];
 activeEffects({effetti_attivi:rows});
 return {...consumeTurnAction(a,"action"),effetti_attivi:rows,prove_concentrazione:[],patrono_non_morto_gioco:{...p.state,projectionUsed:true,projectionPending:true,last:{kind:"projection"}}};
}
export function endProjection(a,{destination}={},refs=[]){
 const p=undeadInfo(a,refs);
 if(!p?.state.projectionPending||!["body","spirit"].includes(destination))throw Error("Scegli il ricongiungimento dello spirito e del corpo.");
 return {effetti_attivi:activeEffects(a).filter(r=>r.id!==projectionId),...(projectionActive(a,refs)?{prove_concentrazione:[]}:{}),patrono_non_morto_gioco:{...p.state,projectionPending:false,last:{kind:"return",destination}}};
}
export function projectionWall(a,roll,refs=[]){
 const p=undeadInfo(a,refs),n=int(roll,1,10),t=turnState(a);
 if(!p?.projection||n===null||t.projectionWall)throw Error("Proiezione dello Spirito: termina il turno all’interno di un oggetto, 1d10 forza.");
 return {...changeVitals(a,"damage",n,{sourceRefs:refs}),turno_gioco:{...t,projectionWall:true}};
}
export function projectionHealingSources(a,refs=[]){
 if(!projectionActive(a,refs)||!dreadActive(a,refs)||turnState(a).projectionHeal)return [];
 // A verified spell damage ledger may contain saving-throw damage too.
 const rows=undeadHitChoices(a,refs).filter(r=>norm(r.damageType)==="necrotico");
 const spell=turnState(a).lastSpellDamage;if(spell&&!spell.outsideOwnTurn&&norm(spell.damageType)==="necrotico"&&spell.total>0&&!rows.some(r=>r.id==="spell"))rows.push({id:"spell",label:spell.name,damage:spell.total});
 return rows;
}
export function projectionHeal(a,{hit,actualDamage}={},refs=[]){
 const p=undeadInfo(a,refs),h=projectionHealingSources(a,refs).find(r=>r.id===hit),n=int(actualDamage,1,9999);
 if(!p?.projection||!h||n===null||h.damage!==null&&n>h.damage)throw Error("Proiezione dello Spirito: danno necrotico realmente inflitto a una creatura nel tuo turno.");
 const healing=Math.floor(n/2);
 return {...changeVitals(a,"heal",healing),turno_gioco:{...turnState(a),projectionHeal:true},patrono_non_morto_gioco:{...p.state,last:{kind:"projection-heal",healing}}};
}
export function elapseUndead(a,rounds,rest=""){
 if(a.patrono_non_morto_gioco==null)return {};const s=undeadState(a);
 return {patrono_non_morto_gioco:{...s,dreadUsed:rest==="lungo"?0:s.dreadUsed,dread:Math.max(0,s.dread-rounds),fears:s.fears.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds})),huskWait:Math.max(0,s.huskWait-(rest==="lungo"?1:0)),projectionUsed:rest==="lungo"?false:s.projectionUsed}};
}
const emptyUndying=()=>({version:1,defyUsed:false,lifeUsed:false,immune:[],last:null});
export function undyingState(a){
 const s=a.patrono_imperituro_gioco;if(s==null)return emptyUndying();
 if(s.version!==1||typeof s.defyUsed!=="boolean"||typeof s.lifeUsed!=="boolean"||!Array.isArray(s.immune)||s.immune.length>100||s.immune.some(r=>!text(r.target)||int(r.remaining,1,14400)===null)||new Set(s.immune.map(r=>norm(r.target))).size!==s.immune.length)throw Error("Registro Patrono Imperituro non riconosciuto.");return s;
}
export function undyingInfo(a,refs=[]){const c=undyingPatron(a,refs);return c?{level:c.level,state:undyingState(a),dc:mod(a,"car")===null?null:8+pb(a)+mod(a,"car")}:null;}
const immuneTarget=(s,target)=>s.immune.some(r=>norm(r.target)===norm(target));
const addImmune=(s,target)=>{const rows=[...s.immune.filter(r=>norm(r.target)!==norm(target)),{target:target.trim(),remaining:14400}];if(rows.length>100)throw Error("Limite creature immuni raggiunto.");return rows;};
export function amongDead(a,{target,undead,targeted,save,modifier,advantage="normal",second}={},refs=[]){
 const p=undyingInfo(a,refs),d1=int(save,1,20),d2=int(second,1,20),bonus=int(modifier,-30,30);
 if(!p||p.dc===null||!text(target)||undead!==true||targeted!==true)throw Error("In Mezzo ai Morti: non morto che tenta di bersagliarti direttamente con attacco o incantesimo dannoso.");
 if(immuneTarget(p.state,target))return {patrono_imperituro_gioco:{...p.state,last:{kind:"ward",target:target.trim(),immune:true}}};
 if(d1===null||bonus===null||!["normal","advantage","disadvantage"].includes(advantage)||advantage!=="normal"&&d2===null)throw Error("Indica il TS Saggezza del non morto.");
 const total=(advantage==="advantage"?Math.max(d1,d2):advantage==="disadvantage"?Math.min(d1,d2):d1)+bonus,success=total>=p.dc;
 return {patrono_imperituro_gioco:{...p.state,immune:success?addImmune(p.state,target):p.state.immune,last:{kind:"ward",target:target.trim(),total,dc:p.dc,success,immune:false}}};
}
export function undyingAggression(a,target,refs=[]){const p=undyingInfo(a,refs);if(!p||!text(target))return {};return {patrono_imperituro_gioco:{...p.state,immune:addImmune(p.state,target)}};}
export function undyingSpareKnown(a,card,options={}){
 return Boolean(undyingPatron(a,options.sourceRefs)&&["salvare i morenti","risparmiare i morenti","spare the dying"].includes(norm(card?.name))&&["0","trucchetto"].includes(norm(String(card?.attributes?.livello??"")))&&reviewedSpellCandidates(card,options.catalog).length);
}
export function defyDeathAvailable(a,refs=[]){const p=undyingInfo(a,refs);return Boolean(p?.level>=6&&!p.state.defyUsed);}
export function defyDeath(a,{roll,trigger,successful}={},refs=[]){
 const p=undyingInfo(a,refs),n=giftEverLiving(a,refs)?8:int(roll,1,8),con=mod(a,"cos");if(!defyDeathAvailable(a,refs)||!["save","spare"].includes(trigger)||successful!==true||n===null||con===null)throw Error("Sfidare la Morte: TS contro morte riuscito o stabilizzazione effettiva con Salvare i Morenti; d8, 1 uso per riposo lungo.");
 const healing=Math.max(1,n+con);
 return {...changeVitals(a,"heal",healing),patrono_imperituro_gioco:{...p.state,defyUsed:true,last:{kind:"defy",healing}}};
}
export function indestructibleLife(a,{roll,rejoin=false}={},refs=[]){
 const p=undyingInfo(a,refs),n=giftEverLiving(a,refs)?8:int(roll,1,8);if(!p||p.level<14||p.state.lifeUsed||!able(a)||actionBlock(a,"bonus")||n===null||typeof rejoin!=="boolean")throw Error("Vita Indistruttibile: azione bonus, d8, una volta per riposo breve o lungo.");
 const healing=n+p.level;return {...consumeTurnAction(a,"bonus"),...changeVitals(a,"heal",healing),patrono_imperituro_gioco:{...p.state,lifeUsed:true,last:{kind:"life",healing,rejoin}}};
}
export function elapseUndying(a,rounds,rest=""){
 if(a.patrono_imperituro_gioco==null)return {};const s=undyingState(a);return {patrono_imperituro_gioco:{...s,defyUsed:rest==="lungo"?false:s.defyUsed,lifeUsed:rest?false:s.lifeUsed,immune:s.immune.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))}};
}
