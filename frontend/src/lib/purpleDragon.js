import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {turnState} from "./turnActions";
import {permanentSkillKeys} from "./proficiencyRules";
// Sword Coast Adventurer's Guide, Italian owner edition, printed p.128.
// The three ally privileges are tied to the already-consumed Fighter event.
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=v=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=18;
const int=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export const purpleDragon=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=3&&["cavaliere dei draghi purpurei","purple dragon knight","banneret"].includes(c.sub))??null;
export const royalOptions=["Addestrare Animali","Intimidire","Intrattenere","Intuizione"];
export function purpleState(a){
 const s=a.draghi_purpurei_gioco;if(s==null)return {version:1,royal:null,rally:null,surge:null,bulwark:null};
 if(s.version!==1||s.royal!=null&&!royalOptions.includes(s.royal)||["rally","surge","bulwark"].some(k=>s[k]!=null&&(!Number.isInteger(s[k].round)||s[k].round<1||s[k].round>999999||typeof s[k].used!=="boolean")))throw Error("Registro Draghi Purpurei non riconosciuto.");
 return s;
}
const patch=s=>({draghi_purpurei_gioco:s});
export function royalSkills(a,refs=[]){
 if(a._tfIgnoreRoyal===true||!(purpleDragon(a,refs)?.level>=7))return [];
 const s=purpleState(a);return ["Persuasione",...(s.royal?[s.royal]:[])];
}
export const royalPersuasion=(a,skill,refs=[])=>purpleDragon(a,refs)?.level>=7&&norm(skill)==="persuasione";
export function envoyChoices(a,refs=[]){
 const c=purpleDragon(a,refs),s=purpleState(a),known=permanentSkillKeys({...a,_tfIgnoreRoyal:true});
 return c?.level>=7&&!s.royal&&known.includes("persuasione")?royalOptions.filter(v=>!known.includes(norm(v))):[];
}
export function chooseRoyalSkill(a,choice,refs=[]){
 if(!envoyChoices(a,refs).includes(choice))throw Error("Inviato Reale: scegli una competenza alternativa non posseduta se eri già competente in Persuasione.");
 return patch({...purpleState(a),royal:choice});
}
export function recordPurpleFeature(a,id,refs=[]){
 const c=purpleDragon(a,refs),s=purpleState(a),round=turnState(a).round;
 if(!c||!["second-wind","surge"].includes(id)||id==="surge"&&c.level<10)return {};
 const key=id==="second-wind"?"rally":"surge";return patch({...s,[key]:{round,used:false}});
}
const allyList=(rows,max)=>Array.isArray(rows)&&rows.length>=1&&rows.length<=max&&rows.every(r=>r&&text(r.name)&&dist(r.distance)&&r.ally===true&&r.sense===true)&&new Set(rows.map(r=>norm(r.name))).size===rows.length;
export function rallyingCry(a,allies,refs=[]){
 const c=purpleDragon(a,refs),s=purpleState(a),event=s.rally;
 if(!c||classIncapacitated(a)||!event||event.used||event.round!==turnState(a).round||!allyList(allies,3))throw Error("Grido di Incoraggiamento: dopo Recuperare Energie, fino a tre alleati entro 18 m che vedono o sentono il Guerriero.");
 return patch({...s,rally:{...event,used:true,allies:allies.map(r=>({name:r.name.trim(),healing:c.level}))}});
}
export function inspiringSurge(a,allies,refs=[]){
 const c=purpleDragon(a,refs),s=purpleState(a),event=s.surge;
 if(!c||c.level<10||classIncapacitated(a)||!event||event.used||event.round!==turnState(a).round||!allyList(allies,c.level>=17?2:1)||allies.some(r=>r.reaction!==true||!["melee","ranged"].includes(r.mode)))throw Error("Ispirazione Impetuosa: dopo Azione Impetuosa, alleato entro 18 m che vede/sente il Guerriero, con reazione e attacco con arma effettivi.");
 return patch({...s,surge:{...event,used:true,allies:allies.map(r=>({name:r.name.trim(),mode:r.mode,reactionSpent:true}))}});
}
export function recordPurpleIndomitable(a,{ability,original,reroll,bonus,dc},refs=[]){
 const c=purpleDragon(a,refs);if(!c||c.level<15||!["int","sag","car"].includes(ability)||classIncapacitated(a))return {};
 return patch({...purpleState(a),bulwark:{round:turnState(a).round,used:false,ability,original,reroll,bonus,dc}});
}
export function purpleBulwark(a,{name,distance,ally,sense,sameEffect,original,reroll,bonus,dc}={},refs=[]){
 const c=purpleDragon(a,refs),s=purpleState(a),event=s.bulwark,x=int(original,1,20),y=int(reroll,1,20),b=int(bonus,-30,99),d=int(dc,1,99);
 if(!c||c.level<15||classIncapacitated(a)||!event||event.used||event.round!==turnState(a).round||!allyList([{name,distance,ally,sense}],1)||sameEffect!==true||x===null||y===null||b===null||d===null||d!==event.dc||x+b>=d)throw Error("Baluardo: alleato entro 18 m, vede/sente il Guerriero, stesso effetto e TS fallito; usa il nuovo d20.");
 return patch({...s,bulwark:{...event,used:true,ally:{name:name.trim(),original:x,reroll:y,bonus:b,dc:d,total:y+b,success:y+b>=d}}});
}
export function restPurple(a){
 if(a.draghi_purpurei_gioco==null)return {};
 return patch({...purpleState(a),rally:null,surge:null,bulwark:null});
}
