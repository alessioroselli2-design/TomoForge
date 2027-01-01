import {clearVigorIfHigher} from "./vigorTempHp";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
const talents=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
const name=r=>norm(typeof r==="string"?r:r?.nome??r?.name);
export const skillExpertise=a=>talents(a).filter(r=>["abilita impeccabile","skill expert","prodigio","prodigy"].includes(name(r))&&typeof r?.maestria==="string").map(r=>r.maestria);
export const chefFeat=a=>talents(a).some(r=>["cuoco","chef"].includes(name(r)));
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const spentDice=a=>Object.values(a.dadi_vita_spesi??{}).reduce((n,v)=>n+(int(v,0,20)??0),0);
const pb=a=>int(a.livello,1,20)===null?null:2+Math.floor((Number(a.livello)-1)/4);
export function chefState(a){
 const s=a.cuoco_gioco;if(s==null)return {version:1,groups:[],treats:[],shortReady:false};
 if(s.version!==1||!Array.isArray(s.groups)||s.groups.length>10||!Array.isArray(s.treats)||s.treats.length>20||s.treats.some(r=>int(r.remaining,1,4800)===null||int(r.count,1,6)===null)||typeof s.shortReady!=="boolean")throw Error("Registro Cuoco non riconosciuto.");
 return s;
}
export function chefRest(a,rest){
 if(!chefFeat(a)&&a.cuoco_gioco==null)return {};
 const s=chefState(a),rounds=rest==="lungo"?4800:600;
 return {cuoco_gioco:{...s,treats:s.treats.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds})),groups:[],shortReady:rest==="breve",longReady:rest==="lungo",shortHitDice:spentDice(a)}};
}
export function elapseChef(a,rounds){
 if(a.cuoco_gioco==null)return {};const s=chefState(a);
 return {cuoco_gioco:{...s,shortReady:false,longReady:false,treats:s.treats.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))}};
}
export function chefMeal(a,{targets,ingredients,tools}={},refs=[]){
 const s=chefState(a),p=pb(a);
 if(!chefFeat(a)||gameRuleset(a,refs)!=="2014"||!s.shortReady||p===null||ingredients!==true||tools!==true||!Array.isArray(targets)||!targets.length||targets.length>4+p||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.filter(r=>r.self===true).length>1||targets.some(r=>!text(r.name)||typeof r.self!=="boolean"||r.ate!==true||r.hitDieSpent!==true||!(r.self&&giftEverLiving(a,refs))&&int(r.roll,1,8)===null))throw Error("Cuoco: durante il riposo breve, strumenti e ingredienti, fino a 4 + competenza creature che mangiano e spendono almeno un Dado Vita. Registra d8 reale.");
 const own=targets.find(r=>r.self),hp=int(a.pf_attuali,0,9999),max=int(a.punti_ferita,1,9999);
 if(own&&spentDice(a)<=(s.shortHitDice??spentDice(a)))throw Error("Spendi prima almeno un Dado Vita di questo personaggio dopo il riposo breve.");
 if(own&&(hp===null||max===null||hp===0))throw Error("PF attuali non validi per la cura.");
 return {...(own?{pf_attuali:String(Math.min(max,hp+(giftEverLiving(a,refs)?8:Number(own.roll))))}:{}),cuoco_gioco:{...s,shortReady:false,groups:targets.map(r=>({name:r.name.trim(),healing:r.self&&giftEverLiving(a,refs)?8:Number(r.roll)}))}};
}
export function chefTreats(a,{hourCompleted,ingredients,tools}={},refs=[]){
 const s=chefState(a),p=pb(a);
 if(!chefFeat(a)||gameRuleset(a,refs)!=="2014"||p===null||ingredients!==true||tools!==true||!s.longReady&&hourCompleted!==true||s.treats.length>=20)throw Error("Cuoco: al termine di un riposo lungo o dopo un’ora di lavoro effettiva, con strumenti e ingredienti.");
 return {cuoco_gioco:{...s,longReady:false,treats:[...s.treats,{count:p,remaining:4800}]}};
}
export function chefEat(a,{index,target,self,eats,usesBonus}={},refs=[]){
 const s=chefState(a),p=pb(a),i=int(index,0,19),row=s.treats[i];
 if(!chefFeat(a)||gameRuleset(a,refs)!=="2014"||p===null||!row||!text(target)||typeof self!=="boolean"||eats!==true||usesBonus!==true||self&&actionBlock(a,"bonus"))throw Error("Cuoco: dolcetto ancora fresco, creatura che lo mangia con la propria azione bonus.");
 return {...(self?{...consumeTurnAction(a,"bonus"),pf_temporanei:String(Math.max(Number(a.pf_temporanei)||0,p)),...clearVigorIfHigher(a,p)}:{}),cuoco_gioco:{...s,treats:s.treats.flatMap((r,n)=>n!==i?[r]:r.count>1?[{...r,count:r.count-1}]:[]),lastTreat:{target:target.trim(),temporary:p,round:turnState(a).round}}};
}
