import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {gameNumber,gameVitals,changeVitals} from "./characterPlay";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
// Only mechanics with a specific implemented trigger and verified subclass
// progression become buttons. External target rolls and positioning remain
// table facts, not guessed combat outcomes.
const registry=[
 {key:"life",classId:"cleric",sub:["dominio della vita","vita","life domain"],aliases:["preservare vita","preservare la vita"],label:"Preservare Vita",action:"action",mode:"life"},
 {key:"light",classId:"cleric",sub:["dominio della luce","luce","light domain"],aliases:["splendore dell alba","splendore dell'alba","radiosita dell'alba","radiosita dell alba"],label:"Splendore dell’Alba",action:"action",mode:"light"},
 {key:"tempest",classId:"cleric",sub:["dominio della tempesta","tempesta","tempest domain"],aliases:["collera distruttiva","ira distruttiva"],label:"Collera Distruttiva",mode:"max-damage"},
 {key:"war",classId:"cleric",sub:["dominio della guerra","guerra","war domain"],aliases:["colpo guidato","attacco guidato"],label:"Colpo Guidato",mode:"attack"},
 {key:"war-ally",classId:"cleric",sub:["dominio della guerra","guerra","war domain"],aliases:["benedizione del dio della guerra","benedizione del dio guerriero"],label:"Benedizione del Dio della Guerra",action:"reaction",mode:"attack"},
 {key:"devotion-turn",classId:"paladin",sub:["giuramento di devozione","devozione","oath of devotion"],aliases:["scacciare i sacrileghi","scacciare l'empieta","scacciare l empieta"],label:"Scacciare i Sacrileghi",action:"action",mode:"external"},
 {key:"vengeance-vow",classId:"paladin",sub:["giuramento di vendetta","vendetta","oath of vengeance"],aliases:["voto di inimicizia","voto di inimicizia"],label:"Voto di Inimicizia",action:"bonus",mode:"external"},
 {key:"vengeance-abjure",classId:"paladin",sub:["giuramento di vendetta","vendetta","oath of vengeance"],aliases:["abiurare nemico","abiurare il nemico"],label:"Abiurare Nemico",action:"action",mode:"external"},
];
const words=s=>norm(s).replace(/[’']/g," ");
export function channelOptions(a,catalog,refs=[]){
 if(catalog?.edition!=="2014")return [];
 return gameClassContexts(a,refs).flatMap(c=>{
  const sub=(catalog.subclasses||[]).find(r=>r.source?.edition==="2014"&&norm(r.parent)===norm(c.name)&&words(r.name)===words(c.sub));
  if(!sub)return [];
  return registry.filter(r=>r.classId===c.id&&r.sub.some(s=>words(s)===words(c.sub))&&sub.progression?.some(p=>p.level<=c.level&&r.aliases.some(s=>words(p.label).includes(words(s))))).map(r=>({...r,level:c.level}));
 });
}
export function channelBlock(a,r,refs=[]){
 if(classIncapacitated(a))return "Personaggio incapacitato.";
 const f=classFeatures(a,refs).find(x=>x.id==="channel");
 if(!f)return "Incanalare Divinità non disponibile.";
 if(featurePool(a,f).available<1)return "Utilizzi di Incanalare Divinità esauriti.";
 return r.action?actionBlock(a,r.action):"";
}
export function applyDomainChannel(a,catalog,key,input={},refs=[]){
 const r=channelOptions(a,catalog,refs).find(r=>r.key===key);
 if(!r)throw Error("Privilegio del dominio o giuramento non verificato per questo livello.");
 const block=channelBlock(a,r,refs);if(block)throw Error(block);
 const f=classFeatures(a,refs).find(x=>x.id==="channel");
 let patch=r.action?consumeTurnAction(a,r.action):{},message="";
 if(r.mode==="life"){
  const amount=gameNumber(input.amount,5*r.level);
  if(!amount)throw Error("Indica i punti da distribuire (massimo "+5*r.level+").");
  const self=gameNumber(input.self??0,amount),hp=gameVitals(a);
  if(self===null||self>0&&(!hp.max||hp.current===null||self>Math.max(0,Math.floor(hp.max/2)-hp.current)))throw Error("I PF del bersaglio non possono superare metà del massimo.");
  if(self>0)Object.assign(patch,changeVitals({...a,...patch},"heal",self));
  message="Cura distribuita: "+amount+" PF (di cui "+self+" a te). Per gli alleati vale lo stesso limite di metà PF.";
 }else if(r.mode==="light"){
  const roll=gameNumber(input.roll,20);if(roll===null||roll<2)throw Error("Inserisci il totale dei due d10.");
  message="Danno radioso: "+(roll+r.level)+"; TS COS riuscito: "+Math.floor((roll+r.level)/2)+".";
 }else if(r.mode==="max-damage"){
  const count=gameNumber(input.dice,40),sides=gameNumber(input.sides,20);
  if(!count||![4,6,8,10,12,20].includes(sides)||!["Fulmine","Tuono"].includes(input.type))throw Error("Indica il danno da fulmine o tuono e i dadi effettivi.");
  message="Dadi massimizzati: "+count*sides+" danni "+input.type.toLowerCase()+" (modificatori separati).";
 }else if(r.mode==="attack")message="+10 al tiro per colpire registrato al tavolo.";
 else message=r.label+" attivato; registra il bersaglio e la risoluzione al tavolo.";
 Object.assign(patch,adjustClassPool(a,f,1));
 return {patch,message};
}
