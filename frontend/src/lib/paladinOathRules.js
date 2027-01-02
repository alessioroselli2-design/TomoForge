import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool,spellClassCandidates} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {changeVitals,gameVitals} from "./characterPlay";
import {ownedWeapons} from "./classPlayCatalog";
const oathNames={vengeance:["giuramento di vendetta","oath of vengeance"],devotion:["giuramento di dedizione","giuramento di devozione","oath of devotion"],ancients:["giuramento degli antichi","oath of the ancients"]};
export function oathContext(a,key,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="paladin"&&c.edition==="2014"&&c.level>=3&&oathNames[key]?.includes(c.sub))??null;}
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const fiendUndead=["fiend","undead"],feyFiend=["fey","fiend"];
export function oathState(a){
 const s=a.giuramento_gioco;if(s==null)return {version:1,vow:null,abjure:[],turned:[],weapon:null,angel:null,nimbus:null,wrath:null,elder:null};
 if(s.version!==1||!Array.isArray(s.abjure)||!Array.isArray(s.turned)||s.abjure.length>50||s.turned.length>100||s.vow!==null&&(!text(s.vow.target)||int(s.vow.rounds,1,10)===null)||s.weapon!==null&&(!text(s.weapon.name)||typeof s.weapon.id!=="string"||!s.weapon.id||int(s.weapon.rounds,1,10)===null)||s.angel!==null&&(int(s.angel.rounds,1,600)===null||!Array.isArray(s.angel.fear)||!Array.isArray(s.angel.seen))||s.nimbus!==null&&(int(s.nimbus.rounds,1,10)===null||!Array.isArray(s.nimbus.hits)))throw Error("Registro Giuramento del Paladino non riconosciuto.");
 return s;
}
export function oathDC(a,refs=[]){const cha=int(a.car,1,30),level=int(a.livello,1,20);return cha!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((cha-10)/2):null;}
export function oathPool(a,id="channel",refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
function spend(a,oath,id,kind,refs){
 const info=oathPool(a,id,refs);if(!oathContext(a,oath,refs)||!able(a)||!info?.pool.available||actionBlock(a,kind))throw Error("Giuramento, azione o utilizzo non disponibile.");
 return {...consumeTurnAction(a,kind),...adjustClassPool(a,info.feature,1)};
}
export function vowEnmity(a,{target,distance,visible}={},refs=[]){
 const s=oathState(a);
 if(!text(target)||!meters(distance,3)||visible!==true||s.vow)throw Error("Voto di Inimicizia: creatura visibile entro 3 m, nessun altro voto attivo.");
 return {...spend(a,"vengeance","channel","bonus",refs),giuramento_gioco:{...s,vow:{target:target.trim(),rounds:10}}};
}
export function vowAdvantage(a,target,refs=[]){const s=oathState(a);return Boolean(oathContext(a,"vengeance",refs)&&!activePolymorph(a)&&s.vow&&text(target)&&norm(target)===norm(s.vow.target));}
export function endVow(a,{target,incapacitated,zeroHP}={},refs=[]){
 const s=oathState(a);if(!vowAdvantage(a,target,refs)||incapacitated!==true&&zeroHP!==true)throw Error("Il voto termina quando la creatura scende a 0 PF o è incapacitata.");
 return {giuramento_gioco:{...s,vow:null}};
}
export function abjureEnemy(a,{target,distance,visible,kind,immune,first,second="",externalMode="normal"}={},refs=[]){
 const s=oathState(a),dc=oathDC(a,refs),x=int(first,-30,99),y=int(second,-30,99);
 const disadvantage=fiendUndead.includes(kind)||externalMode==="disadvantage",advantage=externalMode==="advantage",mode=disadvantage&&advantage?"normal":disadvantage?"disadvantage":advantage?"advantage":"normal";
 if(!text(target)||!meters(distance,18)||visible!==true||!["other",...fiendUndead].includes(kind)||typeof immune!=="boolean"||dc===null||!["normal","advantage","disadvantage"].includes(externalMode)||x===null||mode!=="normal"&&y===null)throw Error("Abiurare Nemico: creatura visibile entro 18 m, TS Saggezza reale (immondi/non morti svantaggio).");
 const total=mode==="disadvantage"?Math.min(x,y):mode==="advantage"?Math.max(x,y):x,success=total>=dc,rows=s.abjure.filter(r=>norm(r.target)!==norm(target));
 if(!immune)rows.push({target:target.trim(),rounds:10,frightened:!success,speed:success?"half":"zero"});
 return {...spend(a,"vengeance","channel","action",refs),giuramento_gioco:{...s,abjure:rows,lastAbjure:{target:target.trim(),dc,total,success,immune,mode}}};
}
export function endOathFearByDamage(a,{target,amount}={},refs=[]){
 const s=oathState(a);if(!text(target)||int(amount,1,9999)===null)throw Error("Registra il danno effettivo alla creatura.");
 return {giuramento_gioco:{...s,abjure:s.abjure.filter(r=>norm(r.target)!==norm(target)),turned:s.turned.filter(r=>norm(r.target)!==norm(target)),angel:s.angel?{...s.angel,fear:s.angel.fear.filter(r=>norm(r.target)!==norm(target))}:null}};
}
export function relentlessAvenger(a,{index,speed,movement}={},refs=[]){
 const s=oathState(a),c=oathContext(a,"vengeance",refs),r=turnState(a).attacks?.[int(index,0,99)],used=s.lastRelentless?.round===turnState(a).round;
 if(!(c?.level>=7)||!r||r.channel!=="reaction"||!["leave","enter","disengage"].includes(r.reactionTrigger)||r.outcome==="miss"||used||!meters(speed,300)||!meters(movement,Number(speed)/2))throw Error("Vendicatore Implacabile: attacco di opportunità riuscito, movimento immediato fino a metà velocità senza opportunità.");
 return {giuramento_gioco:{...s,lastRelentless:{round:turnState(a).round,speed:Number(speed),movement:Number(movement)}}};
}
export function soulVengeanceAvailable(a,refs=[]){return Boolean(oathContext(a,"vengeance",refs)?.level>=15&&oathState(a).vow&&able(a)&&!actionBlock(a,"reaction"));}
export function soulVengeanceAttack(a,{target,distance,reach,attacked}={},refs=[]){
 if(!soulVengeanceAvailable(a,refs)||!vowAdvantage(a,target,refs)||attacked!==true||!meters(reach,9)||!meters(distance,Number(reach)))throw Error("Anima di Vendetta: il bersaglio del voto ha effettuato un attacco ed è entro portata dell’arma da mischia.");
 return {target:target.trim()};
}
export function avengingAngel(a,refs=[]){
 if(oathContext(a,"vengeance",refs)?.level!==20||oathState(a).angel)throw Error("Angelo Vendicatore non disponibile.");
 return {...spend(a,"vengeance","avenging-angel","action",refs),giuramento_gioco:{...oathState(a),angel:{rounds:600,fear:[],seen:[]}}};
}
export function angelFear(a,{target,distance,trigger,hostile,immune=false,save}={},refs=[]){
 const s=oathState(a),d=oathDC(a,refs),n=int(save,-30,99);
 if(!s.angel||!oathContext(a,"vengeance",refs)||!text(target)||!meters(distance,9)||!["enter","start"].includes(trigger)||hostile!==true||typeof immune!=="boolean"||!immune&&n===null||s.angel.seen.some(r=>norm(r.target)===norm(target))||s.angel.seen.length>=100)throw Error("Angelo Vendicatore: nemico effettivo nell’aura di 9 m, ingresso o inizio turno; TS Saggezza reale.");
 const success=immune||n>=d,fear=s.angel.fear.filter(r=>norm(r.target)!==norm(target));if(!success)fear.push({target:target.trim(),rounds:10});
 return {giuramento_gioco:{...s,angel:{...s.angel,fear,seen:[...s.angel.seen,{target:target.trim(),round:turnState(a).round,trigger}]},lastAngelFear:{target:target.trim(),dc:d,save:n,success,immune}}};
}
export function resetAngelBattle(a){if(a.giuramento_gioco==null)return {};const s=oathState(a);return s.angel?{giuramento_gioco:{...s,angel:{...s.angel,seen:[]}}}:{};}
export function angelAdvantage(a,target,refs=[]){return Boolean(oathContext(a,"vengeance",refs)&&oathState(a).angel?.fear.some(r=>norm(r.target)===norm(target)));}
export function sacredWeapon(a,{weaponId,holding}={},catalog,refs=[]){
 const s=oathState(a),c=oathContext(a,"devotion",refs),w=c?ownedWeapons(a,catalog,c).find(x=>x.id===weaponId):null;
 if(!w||holding!==true||s.weapon)throw Error("Arma Consacrata: scegli un’arma verificata che impugni effettivamente.");
 return {...spend(a,"devotion","channel","action",refs),giuramento_gioco:{...s,weapon:{id:w.id,name:w.name,rounds:10}}};
}
export function sacredWeaponBonus(a,w,refs=[]){
 const s=oathState(a),cha=int(a.car,1,30);return oathContext(a,"devotion",refs)&&s.weapon?.id===w?.id&&cha!==null&&!activePolymorph(a)?Math.max(1,Math.floor((cha-10)/2)):0;
}
export function endSacredWeapon(a,refs=[]){const s=oathState(a);if(!s.weapon||!oathContext(a,"devotion",refs))throw Error("Arma Consacrata non attiva.");return {giuramento_gioco:{...s,weapon:null}};}
export function turnOath(a,oath,{targets}={},refs=[]){
 const s=oathState(a),allowed=oath==="devotion"?fiendUndead:feyFiend,dc=oathDC(a,refs);
 if(!["devotion","ancients"].includes(oath)||dc===null||!Array.isArray(targets)||!targets.length||targets.length>100||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(r=>!text(r.name)||!meters(r.distance,9)||!allowed.includes(r.kind)||r.hearsOrSees!==true||int(r.save,-30,99)===null))throw Error("Scacciare: creature del tipo previsto entro 9 m che ti vedono o sentono, TS Saggezza reali.");
 const results=targets.map(r=>({target:r.name.trim(),save:Number(r.save),dc,success:Number(r.save)>=dc})),names=new Set(results.map(r=>norm(r.target))),turned=[...s.turned.filter(r=>!names.has(norm(r.target))),...results.filter(r=>!r.success).map(r=>({target:r.target,rounds:10}))];
 return {...spend(a,oath,"channel","action",refs),giuramento_gioco:{...s,turned,lastTurn:results}};
}
export function purityProtection(a,kind,refs=[]){return Boolean(oathContext(a,"devotion",refs)?.level>=15&&["aberration","celestial","elemental","fey","fiend","undead"].includes(kind));}
export function holyNimbus(a,refs=[]){
 if(oathContext(a,"devotion",refs)?.level!==20||oathState(a).nimbus)throw Error("Nube Sacra non disponibile.");
 return {...spend(a,"devotion","holy-nimbus","action",refs),giuramento_gioco:{...oathState(a),nimbus:{rounds:10,hits:[]}}};
}
export function nimbusDamage(a,{target,distance,hostile,startsTurn,turnNumber}={},refs=[]){
 const s=oathState(a),n=int(turnNumber,1,999999);
 if(!s.nimbus||!oathContext(a,"devotion",refs)||!text(target)||!meters(distance,9)||hostile!==true||startsTurn!==true||n===null||s.nimbus.hits.some(r=>norm(r.target)===norm(target)&&r.turnNumber===n)||s.nimbus.hits.length>=100)throw Error("Nube Sacra: nemico che inizia effettivamente il proprio turno nella luce intensa entro 9 m.");
 return {giuramento_gioco:{...s,nimbus:{...s.nimbus,hits:[...s.nimbus.hits,{target:target.trim(),turnNumber:n}]},lastNimbus:{target:target.trim(),damage:10,type:"radioso"}}};
}
export function elapseOath(a,rounds,unconscious=false){
 if(a.giuramento_gioco==null)return {};const s=oathState(a),timed=r=>r&&r.rounds>rounds?{...r,rounds:r.rounds-rounds}:null;
 const angel=timed(s.angel);if(angel){angel.fear=angel.fear.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds}));}
 return {giuramento_gioco:{...s,vow:timed(s.vow),weapon:unconscious?null:timed(s.weapon),abjure:s.abjure.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),turned:s.turned.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),angel,nimbus:timed(s.nimbus),elder:timed(s.elder)}};
}
export function ancientsAura(a,refs=[]){const c=oathContext(a,"ancients",refs);return c?.level>=7?{distance:c.level>=18?9:3}:null;}
export function oathAuraProtection(a,{target,distance,spellDamage,damage}={},refs=[]){
 const aura=ancientsAura(a,refs),n=int(damage,0,9999);
 if(!aura||!text(target)||!meters(distance,aura.distance)||spellDamage!==true||n===null)throw Error("Aura di Interdizione: alleato effettivo entro l’aura e danno causato da incantesimo.");
 return {target:target.trim(),damage:Math.floor(n/2)};
}
export function natureWrath(a,{target,distance,visible,ability,save}={},refs=[]){
 const s=oathState(a),dc=oathDC(a,refs),n=int(save,-30,99);
 if(!text(target)||!meters(distance,3)||visible!==true||!["for","des"].includes(ability)||dc===null||n===null||s.wrath)throw Error("Collera della Natura: creatura visibile entro 3 m, TS Forza o Destrezza a sua scelta; nessuna presa già registrata.");
 return {...spend(a,"ancients","channel","action",refs),giuramento_gioco:{...s,wrath:n<dc?{target:target.trim()}:null,lastWrath:{target:target.trim(),ability,save:n,dc,success:n>=dc}}};
}
export function natureWrathSave(a,{target,ability,save,endTurn}={},refs=[]){
 const s=oathState(a),dc=oathDC(a,refs),n=int(save,-30,99);
 if(!s.wrath||norm(s.wrath.target)!==norm(target)||!["for","des"].includes(ability)||n===null||endTurn!==true||dc===null)throw Error("Registra il TS effettivo alla fine del turno della creatura trattenuta.");
 return {giuramento_gioco:{...s,wrath:n>=dc?null:s.wrath,lastWrath:{target:s.wrath.target,ability,save:n,dc,success:n>=dc}}};
}

export function elderChampion(a,refs=[]){
 if(oathContext(a,"ancients",refs)?.level!==20||oathState(a).elder)throw Error("Campione degli Antichi non disponibile.");
 return {...spend(a,"ancients","elder-champion","action",refs),giuramento_gioco:{...oathState(a),elder:{rounds:10}}};
}
export function elderTurnStart(a,refs=[]){
 if(!oathContext(a,"ancients",refs)||!oathState(a).elder||a.tiri_salvezza_morte?.status==="dead")return {};
 const hp=gameVitals(a);if(hp.current===null||hp.max===null||hp.current>=hp.max)return {};
 return changeVitals(a,"heal",10,{sourceRefs:refs});
}
export function elderSpellPlan(a,card,level,options={},time){
 if(!oathContext(a,"ancients",options.sourceRefs)||!oathState(a).elder||time?.kind!=="action"||options.ritual||options.specialCast||options.arcanum||options.invocation||options.bladesingerCantrip)return null;
 const candidates=spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level);
 if(!candidates.some(c=>c.id==="paladin"))return null;
 const chosen=options.elderCaster??(candidates.length===1?"paladin":"");
 if(chosen&&!candidates.some(c=>c.id===chosen))throw Error("Scegli una classe che conosce l’incantesimo.");
 return {candidates,chosen,bonus:chosen==="paladin"};
}
export function elderDisadvantage(a,{distance,hostile,source}={},refs=[]){
 return Boolean(oathContext(a,"ancients",refs)?.level===20&&oathState(a).elder&&hostile===true&&meters(distance,3)&&["paladin-spell","channel"].includes(source));
}
export function holyNimbusSaveAdvantage(a,kind,refs=[]){return Boolean(oathContext(a,"devotion",refs)&&oathState(a).nimbus&&fiendUndead.includes(kind));}
