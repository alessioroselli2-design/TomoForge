import {giftEverLiving} from "./warlockInvocationFeatures";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from './classFeatures';
import {ownedWeapons} from './classPlayCatalog';
import {weaponProficient} from './combatFeats';
import {turnState,actionBlock,consumeTurnAction} from './turnActions';
import {gameVitals,changeVitals} from './characterPlay';
import {activePolymorph} from './shapechanger';
import {normalizeRuleName as norm} from './transformationState';

// Italian Tasha pp.55–56 (physical pp.56–57), independent campaign options.
const mins={dedicated:2,fueled:3,healing:4,aim:5};
const monk=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==='monk'&&c.edition==='2014');
const int=(v,min,max)=>['string','number'].includes(typeof v)&&String(v).trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function monkOptionsState(a){
 const s=a.monaco_opzioni_gioco;if(s==null)return {version:1,dedicated:false,fueled:false,healing:false,aim:false,weapon:null};
 if(s.version!==1||Object.keys(mins).some(k=>typeof s[k]!=='boolean')||s.weapon!==null&&(!s.weapon||typeof s.weapon.id!=='string'||!s.weapon.id||s.weapon.id.length>160||typeof s.weapon.name!=='string'||!s.weapon.name||s.weapon.name.length>100))throw Error('Registro opzioni Monaco non riconosciuto.');
 return s;
}
export function monkOption(a,k,refs=[]){try{return Object.hasOwn(mins,k)&&(monk(a,refs)?.level??0)>=mins[k]&&monkOptionsState(a)[k]===true;}catch{return false;}}
export function monkOptionalInfo(a,refs=[]){const c=monk(a,refs);if(!c)return null;const feature=classFeatures(a,refs).find(f=>f.id==='ki');return {level:c.level,state:monkOptionsState(a),die:c.level>=17?10:c.level>=11?8:c.level>=5?6:4,ki:feature,pool:feature?featurePool(a,feature):null};}
export function setMonkOption(a,k,enabled,refs=[]){if(!Object.hasOwn(mins,k)||(monk(a,refs)?.level??0)<mins[k]||typeof enabled!=='boolean')throw Error('Opzione Monaco non disponibile a questo livello di classe.');return {monaco_opzioni_gioco:{...monkOptionsState(a),[k]:enabled}};}
const validWeapon=w=>w?.source?.edition==='2014'&&/^(semplice|guerra)_(mischia|distanza)$/.test(w.category)&&!w.heavy&&!w.special&&!/\b(?:pesante|heavy|speciale|special)\b/.test(norm(w.properties));
export function dedicatedWeapon(a,w,refs=[]){
 if(!monkOption(a,'dedicated',refs))return false;
 const selected=monkOptionsState(a).weapon;
 return Boolean(selected&&w&&selected.id===w.id&&norm(selected.name)===norm(w.name)&&validWeapon(w)&&weaponProficient(a,w,refs));
}
export function dedicatedWeaponChoices(a,catalog,refs=[]){
 const c=monk(a,refs);if(!monkOption(a,'dedicated',refs)||catalog?.edition!=='2014'||!c)return [];
 const rows=ownedWeapons(a,catalog,c);
 return rows.filter(w=>validWeapon(w)&&catalog.weapons?.some(r=>r.id===w.id)&&weaponProficient(a,w,refs));
}
export function dedicatedWeaponRest(a,rest,catalog,choice={},refs=[]){
 if(!choice?.weaponId)return {};
 if(!['breve','lungo'].includes(rest)||choice.touched!==true||activePolymorph(a)||classIncapacitated(a))throw Error('Arma Personalizzata: completa il riposo e tocca l’arma scelta.');
 const w=dedicatedWeaponChoices(a,catalog,refs).find(r=>r.id===choice.weaponId);
 if(!w)throw Error('Arma Personalizzata richiede un’arma posseduta, semplice o da guerra, competente e senza proprietà pesante o speciale.');
 return {monaco_opzioni_gioco:{...monkOptionsState(a),weapon:{id:w.id,name:w.name}}};
}
// Infer actual Ki expenditure only after a successful action patch has been
// built. Manual resource corrections and bonus actions/reactions never count.
export function kiActionPatch(a,patch,channel,refs=[]){
 if(channel!=='action'||!monkOption(a,'fueled',refs)||!patch.risorse_gioco)return {};
 const working={...a,...patch},f=classFeatures(a,refs).find(r=>r.id==='ki');
 if(!f||!turnState(working).action||featurePool(working,f).used<=featurePool(a,f).used)return {};
 return {turno_gioco:{...turnState(working),kiActionSpent:true}};
}
export function kiFueledAvailable(a,refs=[]){return monkOption(a,'fueled',refs)&&turnState(a).kiActionSpent===true&&turnState(a).action===true&&!actionBlock(a,'bonus')&&!classIncapacitated(a)&&!activePolymorph(a);}
export function quickenedHealing(a,roll,refs=[]){
 if(!monkOption(a,'healing',refs)||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,'action'))throw Error('Guarigione Accelerata richiede un’azione disponibile.');
 const p=monkOptionalInfo(a,refs),d=giftEverLiving(a,refs)?p.die:int(roll,1,p.die),total=int(a.livello,1,20),hp=gameVitals(a);
 if(!p.ki||p.pool.available<2||d===null||total===null||hp.current===null||hp.max===null||hp.current>=hp.max)throw Error('Guarigione Accelerata: due Ki, dado di Arti Marziali e PF mancanti.');
 const amount=d+2+Math.floor((total-1)/4),patch={...consumeTurnAction(a,'action'),...adjustClassPool(a,p.ki,2),...changeVitals(a,'heal',amount,{sourceRefs:refs}),monaco_opzioni_gioco:{...p.state,lastHealing:{die:d,amount:Math.min(amount,hp.max-hp.current)}}};
 return {...patch,...kiActionPatch(a,patch,'action',refs)};
}
export function focusedAimPlan(a,{points,natural,modifier,ac,initialOutcome}={},refs=[]){
 const p=monkOptionalInfo(a,refs),n=int(natural,1,20),m=int(modifier,-30,60),target=int(ac,1,99),spend=int(points,1,3);
 if(!monkOption(a,'aim',refs)||!p?.ki||spend===null||p.pool.available<spend||classIncapacitated(a)||activePolymorph(a)||initialOutcome!=='miss'||n===null||m===null||target===null||n===20||n!==1&&n+m>=target)throw Error('Mira Focalizzata richiede un attacco realmente fallito, CA reale e 1–3 punti Ki disponibili.');
 const before=n+m,bonus=2*spend,after=before+bonus,outcome=n===1||after<target?'miss':'hit';
 return {points:spend,natural:n,ac:target,before,bonus,after,outcome};
}
export function validFocusedAim(r){return Boolean(r&&int(r.points,1,3)!==null&&int(r.natural,1,19)!==null&&int(r.ac,1,99)!==null&&Number.isInteger(r.before)&&r.bonus===2*r.points&&r.after===r.before+r.bonus&&(r.natural===1||r.before<r.ac)&&r.outcome===(r.natural===1||r.after<r.ac?'miss':'hit'));}
