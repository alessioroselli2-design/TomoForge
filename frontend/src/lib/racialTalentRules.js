import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {hitDicePools} from "./hitDice";
import {changeVitals,gameVitals} from "./characterPlay";
const keys={"costituzione infernale":"infernal-constitution","infernal constitution":"infernal-constitution","tempra nanica":"dwarven-fortitude","dwarven fortitude":"dwarven-fortitude","precisione elfica":"elven-accuracy","elven accuracy":"elven-accuracy","seconda possibilita":"second-chance","second chance":"second-chance","agilita tarchiata":"squat-nimbleness","squat nimbleness":"squat-nimbleness","prodigio":"prodigy","prodigy":"prodigy"};
export const racialTalentKey=name=>keys[norm(name)]??null;
const raceName=a=>norm(a.razza??a.race).replace(/[’']/g," ");
const isElf=v=>/^elf[oa](?:\s|$)|^elf(?:\s|$)|^drow(?:\s|$)|^mezzelf[oa](?:\s|$)|^half[ -]?elf(?:\s|$)/.test(v);
const isDwarf=v=>/^nan[oa](?:\s|$)|^dwarf(?:\s|$)|^duergar(?:\s|$)/.test(v);
const isTiefling=v=>/^tiefling(?:\s|$)/.test(v);
const isHalfling=v=>/^halfling(?:\s|$)|^hobbit(?:\s|$)/.test(v);
export function racialFeatEligible(a,key){
 const v=raceName(a),small=["piccola","piccolo","small"].includes(norm(a.taglia));
 if(key==="infernal-constitution")return isTiefling(v);
 if(key==="dwarven-fortitude")return isDwarf(v);
 if(key==="elven-accuracy")return isElf(v);
 if(key==="second-chance")return isHalfling(v);
 if(key==="squat-nimbleness")return isDwarf(v)||small||isHalfling(v)||/^gnom[oa](?:\s|$)|^gnome(?:\s|$)|^goblin(?:\s|$)|^cobold[oa](?:\s|$)|^kobold(?:\s|$)/.test(v);
 if(key==="prodigy")return /^uman[oa](?:\s|$)|^human(?:\s|$)|^mezzelf[oa](?:\s|$)|^half[ -]?elf(?:\s|$)|^mezz[ -]?orc[oa](?:\s|$)|^half[ -]?orc(?:\s|$)/.test(v);
 return true;
}
export function racialTalent(a,key,refs=[]){
 const list=Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
 return gameRuleset(a,refs)==="2014"&&racialFeatEligible(a,key)&&list.some(t=>racialTalentKey(typeof t==="string"?t:t?.nome??t?.name)===key);
}
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
export function elvenAccuracy(a,{ability,mode,first,second,replacement,which="lower"}={},refs=[]){
 const x=int(first,1,20),y=int(second,1,20),z=int(replacement,1,20);
 if(!racialTalent(a,"elven-accuracy",refs)||!["des","int","sag","car"].includes(ability)||mode!=="advantage"||x===null||y===null||z===null||!["lower","first","second"].includes(which))throw Error("Precisione Elfica: tiro per colpire con vantaggio e DES/INT/SAG/CAR; registra entrambi i d20 e un ritirato.");
 const replaced=which==="first"?0:which==="second"?1:x<=y?0:1,remaining=replaced===0?y:x;
 return {dice:[x,y],replaced,extra:z,initial:Math.max(x,y),selected:Math.max(remaining,z)};
}
export function dwarvenDodge(a,{classId,roll},refs=[]){
 const pool=hitDicePools(a,refs).find(r=>r.id===classId),hp=gameVitals(a),con=int(a.cos,1,30),die=int(roll,1,pool?.die??0);
 if(!racialTalent(a,"dwarven-fortitude",refs)||classIncapacitated(a)||actionBlock(a,"action")||!pool||pool.used>=pool.total||con===null||die===null||hp.current===null||hp.max===null||hp.current>=hp.max)throw Error("Tempra Nanica: azione Schivare in combattimento, Dado Vita di una classe disponibile e PF da recuperare.");
 const mod=Math.floor((con-10)/2),durable=(Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[]).some(t=>["tenace","durable"].includes(norm(typeof t==="string"?t:t?.nome??t?.name)));
 const healing=Math.max(0,die+mod,durable?Math.max(2,2*mod):0);
 return {...consumeTurnAction(a,"action"),...changeVitals(a,"heal",healing),dadi_vita_spesi:{...a.dadi_vita_spesi,[pool.id]:pool.used+1},tempra_nanica_gioco:{healing,round:turnState(a).round}};
}
export function secondChanceInfo(a,refs=[]){
 if(!racialTalent(a,"second-chance",refs))return null;
 const feature=classFeatures(a,refs).find(r=>r.id==="second-chance");
 return feature?{feature,pool:featurePool(a,feature)}:null;
}
export function secondChance(a,{target,visible,hit,raw,bonus,ac}={},refs=[]){
 const info=secondChanceInfo(a,refs),die=int(raw,1,20),mod=int(bonus,-30,50),armor=int(ac,1,99);
 if(!info?.pool.available||classIncapacitated(a)||actionBlock(a,"reaction")||!text(target)||visible!==true||hit!==true||die===null||mod===null||armor===null)throw Error("Seconda Possibilità: creatura visibile ti colpisce, reazione, nuovo d20 obbligatorio con modificatore e CA reali.");
 const total=die+mod,outcome=die===1?"miss":die===20?"critical":total>=armor?"hit":"miss";
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,info.feature,1),seconda_possibilita_gioco:{target:target.trim(),die,total,ac:armor,outcome,round:turnState(a).round}};
}
