import {normalizeRuleName as norm} from './transformationState';
import {familiarInvestmentActive} from './pactFamiliarInvestment';
// Mechanical fields checked in the owner's PHB 2014 pp.305–311 and MM
// pp.321–334. HP defaults to printed average, not a random roll.
const stat=(book,page,ac,hp,walk,others={},senses={},extra={})=>({book,page,ac,hp,speeds:{walk,...others},senses,...extra});
const profiles=Object.freeze({
 'cavalluccio marino':stat('MM',321,11,1,0,{swim:6}),
 corvo:stat('PHB',305,12,1,3,{fly:15}),faina:stat('MM',324,13,1,9),falco:stat('PHB',305,13,1,3,{fly:18}),gatto:stat('PHB',305,12,2,12,{climb:9}),
 granchio:stat('MM',325,11,2,6,{swim:6},{blindsight:9}),gufo:stat('PHB',305,11,1,1.5,{fly:18},{darkvision:36}),lucertola:stat('MM',327,10,2,6,{climb:6},{darkvision:9}),
 'pesce (quipper)':stat('MM',332,13,1,0,{swim:12},{darkvision:18}),piovra:stat('MM',330,12,3,1.5,{swim:9},{darkvision:9}),pipistrello:stat('PHB',308,12,1,1.5,{fly:9},{blindsight:18},{echolocation:true}),ragno:stat('MM',332,12,1,6,{climb:6},{darkvision:9}),
 'rana (rospo)':stat('PHB',309,11,1,6,{swim:6},{darkvision:9}),'serpente velenoso':stat('PHB',310,13,2,9,{swim:9},{blindsight:3}),topo:stat('PHB',311,10,1,6,{}, {darkvision:9}),
 imp:stat('PHB',306,13,10,6,{fly:12},{darkvision:36},{resist:['freddo'],immune:['fuoco','veleno'],weaponResistance:'nonmagical-nonsilver',magicResistance:true,devilSight:true}),
 pseudodrago:stat('PHB',308,13,7,4.5,{fly:18},{darkvision:18,blindsight:3},{magicResistance:true}),
 quasit:stat('PHB',309,13,7,12,{}, {darkvision:36},{resist:['freddo','fulmine','fuoco'],immune:['veleno'],weaponResistance:'nonmagical',magicResistance:true}),
 spiritello:stat('PHB',310,15,2,3,{fly:12}),
});
export const familiarDamageTypes=['acido','contundente','freddo','fulmine','fuoco','forza','necrotico','perforante','psichico','radioso','tagliente','tuono','veleno'];
const physical=['contundente','perforante','tagliente'];
export const pactFamiliarStats=form=>profiles[norm(form)]??null;
export function pactFamiliarLiveStats(a,f,refs=[]){
 const p=pactFamiliarStats(f?.form);if(!p)return null;
 const invested=familiarInvestmentActive(a,refs),speeds={...p.speeds};if(invested)speeds[f.movement]=Math.max(speeds[f.movement]??0,12);
 const hp=f.hp??p.hp;if(!Number.isInteger(hp)||hp<1||hp>p.hp)throw Error('Registro dei PF del famiglio non riconosciuto.');
 return {...p,maxHP:p.hp,hp,speeds,invested};
}
export function resolveFamiliarDamage(p,{amount,type,weapon=false,magical=false,silvered=false,investmentReaction=false}={}){
 const n=Number(amount);if(String(amount??'').trim()===''||!Number.isInteger(n)||n<1||n>9999||!familiarDamageTypes.includes(type))throw Error('Registra il danno effettivo e il suo tipo.');
 const immune=(p.immune??[]).includes(type),weaponResistance=physical.includes(type)&&weapon===true&&magical===false&&Boolean(p.weaponResistance)&&(p.weaponResistance!=='nonmagical-nonsilver'||silvered===false),resisted=Boolean((p.resist??[]).includes(type)||weaponResistance||investmentReaction);
 return {amount:n,type,immune,resisted,damage:immune?0:resisted?Math.floor(n/2):n};
}
