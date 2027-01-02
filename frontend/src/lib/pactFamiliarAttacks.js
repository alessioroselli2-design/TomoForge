import {familiarInvestmentActive} from './pactFamiliarInvestment';
import {classSpellcasting} from './classFeatures';
import {normalizeRuleName as norm} from './transformationState';
// Owner PHB 2014, Italian printed pp.305–311. Mechanical fields only.
// Attack bonuses are the familiar's stat block, not the caster's bonus.
const melee=(id,name,bonus,count,sides,fixed,type,page,poison=null)=>({id,name,bonus,count,sides,fixed,type,page,mode:'melee',normal:1.5,max:1.5,poison});
const fixed=(id,name,bonus,type,page)=>melee(id,name,bonus,0,0,1,type,page);
const profiles=Object.freeze({
 imp:[melee('sting','Pungiglione',5,1,4,3,'perforante',306,{dc:11,count:3,sides:6,half:true})],
 quasit:[melee('claws','Artigli',4,1,4,3,'perforante',309,{dc:10,count:2,sides:4,half:false,poisonedRounds:10,repeatSave:true})],
 pseudodrago:[melee('bite','Morso',4,1,4,2,'perforante',308),melee('sting','Pungiglione',4,1,4,2,'perforante',308,{dc:11,count:0,sides:0,poisonedRounds:600,unconsciousMargin:5})],
 spiritello:[fixed('sword','Spada Lunga',2,'tagliente',310),{id:'bow',name:'Arco Corto',bonus:6,count:0,sides:0,fixed:1,type:'perforante',page:310,mode:'ranged',normal:12,max:48,poison:{dc:10,count:0,sides:0,poisonedRounds:10,unconsciousFixed:5}}],
 corvo:[fixed('beak','Becco',4,'perforante',305)],falco:[fixed('talons','Speroni',5,'tagliente',305)],gatto:[fixed('claws','Artigli',0,'tagliente',305)],gufo:[fixed('talons','Speroni',3,'tagliente',306)],pipistrello:[fixed('bite','Morso',0,'perforante',308)],topo:[fixed('bite','Morso',0,'perforante',311)],
 'serpente velenoso':[melee('bite','Morso',5,0,0,1,'perforante',310,{dc:10,count:2,sides:4,half:true})],
 // Owner Monster Manual 2014, Italian printed pp.321–334, Appendix A.
 faina:[{...fixed('bite','Morso',5,'perforante',324),book:'MM'}],granchio:[{...fixed('claw','Chela',0,'contundente',325),book:'MM'}],lucertola:[{...fixed('bite','Morso',0,'perforante',327),book:'MM'}],
 piovra:[{...fixed('tentacles','Tentacoli',4,'contundente',330),book:'MM',grappleDC:10}],
 'pesce (quipper)':[ {...fixed('bite','Morso',5,'perforante',332),book:'MM',bloodFrenzy:true}],
 ragno:[{...melee('bite','Morso',4,0,0,1,'perforante',332,{dc:9,count:1,sides:4,half:false}),book:'MM'}],
});
const int=(v,min,max)=>String(v??'').trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const distance=(v,max)=>String(v??'').trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const rollSum=(values,count,sides)=>{if(!Array.isArray(values)||values.length!==count||values.some(v=>int(v,1,sides)===null))throw Error('Registra tutti i risultati effettivi dei dadi di questo attacco.');return values.reduce((n,v)=>n+Number(v),0);};
export const pactFamiliarAttackProfiles=form=>profiles[norm(form)]??[];
export const pactFamiliarFormHasNoAttack=form=>['rana (rospo)','rana','rospo','cavalluccio marino'].includes(norm(form));
function profileFor(form,id){const list=pactFamiliarAttackProfiles(form);return list.find(r=>r.id===id)??(!id&&list.length===1?list[0]:null);}
export function pactFamiliarAttackHint(a,form,input={},refs=[]){
 const p=profileFor(form,input.attackId),cover=input.cover??'none';if(!p||!distance(input.distance,p.max)||!['none','half','three-quarters'].includes(cover))return null;
 const mode=input.mode??'normal';if(!['normal','advantage','disadvantage'].includes(mode))return null;
 const adv=Boolean(mode==='advantage'||input.targetCannotSeeFamiliar===true||p.bloodFrenzy&&input.targetCreature!==false&&input.targetBelowMax===true),dis=Boolean(mode==='disadvantage'||input.unseenTarget===true||p.mode==='ranged'&&(Number(input.distance)>p.normal||input.adjacentThreat===true)),rollMode=adv===dis?'normal':adv?'advantage':'disadvantage';
 const first=int(input.first,1,20),second=int(input.second,1,20),ac=int(input.ac,1,99),investment=familiarInvestmentActive(a,refs);
 const dc=p.poison?(investment?classSpellcasting(a,refs).find(c=>c.id==='warlock')?.dc??null:p.poison.dc):null;
 const natural=first===null||rollMode!=='normal'&&second===null?null:rollMode==='advantage'?Math.max(first,second):rollMode==='disadvantage'?Math.min(first,second):first;
 const effectiveAC=ac===null?null:ac+(cover==='half'?2:cover==='three-quarters'?5:0),total=natural===null?null:natural+p.bonus,outcome=natural===null||effectiveAC===null?null:natural===1?'miss':natural===20?'critical':total>=effectiveAC?'hit':'miss';
 return {profile:p,rollMode,dc,magical:investment,natural,total,effectiveAC,outcome,count:outcome&&outcome!=='miss'?p.count*(outcome==='critical'?2:1):0,poison:outcome&&outcome!=='miss'&&input.targetCreature!==false?p.poison:null};
}
const defenses=['normal','resistant','immune','vulnerable','nonmagical-resistant','nonmagical-immune'];
const actualDamage=(n,d,magical=false)=>d==='immune'||d==='nonmagical-immune'&&!magical?0:d==='resistant'||d==='nonmagical-resistant'&&!magical?Math.floor(n/2):d==='vulnerable'?n*2:n;
export function pactFamiliarAttackResult(a,form,input={},refs=[]){
 if(pactFamiliarFormHasNoAttack(form))throw Error('La forma registrata non ha un attacco nel profilo verificato.');
 if(!pactFamiliarAttackProfiles(form).length)throw Error('Indica la forma effettiva del famiglio prima di risolverne l’attacco.');
 const h=pactFamiliarAttackHint(a,form,input,refs);if(!h?.outcome)throw Error('Famiglio: scegli attacco, distanza, CA effettiva e d20 richiesti.');
 const p=h.profile,physicalDefense=input.physicalDefense??'normal',poisonDefense=input.poisonDefense??'normal',poisonConditionImmune=input.poisonConditionImmune??false;
 if(!defenses.includes(physicalDefense)||!defenses.slice(0,4).includes(poisonDefense)||typeof poisonConditionImmune!=='boolean')throw Error('Indica le difese effettive del bersaglio.');
 const rawPhysical=h.outcome==='miss'?0:Math.max(0,rollSum(input.rolls??[],h.count,p.sides)+p.fixed),physical=actualDamage(rawPhysical,physicalDefense,h.magical);let poison=null;
 if(h.poison){const s=h.poison,total=int(input.saveTotal,-20,80);if(h.dc===null||total===null)throw Error('Registra il totale effettivo del TS Costituzione della creatura.');const success=total>=h.dc;
  const rolled=s.count&&(!success||s.half)?rollSum(input.poisonRolls??[],s.count,s.sides):0,condition=!success&&!poisonConditionImmune,rawDamage=success?Math.floor(rolled/2):rolled;
  poison={dc:h.dc,total,success,damage:actualDamage(rawDamage,poisonDefense),rawDamage,defense:poisonDefense,conditionImmune:poisonConditionImmune,type:'veleno',poisonedRounds:condition?s.poisonedRounds??0:0,repeatSave:condition&&s.repeatSave===true,unconscious:condition&&(s.unconsciousMargin!=null&&h.dc-total>=s.unconsciousMargin||s.unconsciousFixed!=null&&total<=s.unconsciousFixed)};
 }
 return {form,attack:p.id,attackName:p.name,sourceBook:p.book??"PHB",sourcePage:p.page,rollMode:h.rollMode,natural:h.natural,total:h.total,effectiveAC:h.effectiveAC,outcome:h.outcome,physical,rawPhysical,physicalDefense,type:p.type,magical:h.magical,poison,...(p.grappleDC&&h.outcome!=="miss"&&input.targetCreature!==false?{grappleDC:p.grappleDC}:{})};
}
