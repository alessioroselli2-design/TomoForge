import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {gameSlots,gameVitals,changeVitals} from "./characterPlay";
import {attackLedger} from "./combatActions";
import {combatArmorClass} from "./warMagic";
import {liveCheckScore} from "./wildChecks";
// Owner Tasha physical 61–64. External positions and rolls are table facts.
export const watcherPaladin=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="paladin"&&c.edition==="2014"&&c.level>=3&&["giuramento delle sentinelle","oath of the watchers"].includes(c.sub))??null;
export const gloryPaladin=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="paladin"&&c.edition==="2014"&&c.level>=3&&["giuramento di gloria","oath of glory"].includes(c.sub))??null;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
const pb=a=>{const n=int(a.livello,1,20);return n===null?null:2+Math.floor((n-1)/4);};
const cha=(a,dynamic)=>{const n=int(liveCheckScore(a,"car",dynamic),1,30);return n===null?null:Math.floor((n-10)/2);};
export const extraplanarKinds=["aberrazione","celestiale","elementale","folletto","immondo"];
export const bulwarkKinds=extraplanarKinds.filter(k=>k!=="elementale");
export const oathDC=(a,dynamic)=>pb(a)===null||cha(a,dynamic)===null?null:8+pb(a)+cha(a,dynamic);
export function tashaOathPool(a,id,refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
const empty=()=>({version:1,wills:null,turned:[],athleteUntil:0,capstoneUntil:0,banishImmunity:[],counter:null,last:null});
export function tashaOathState(a){const s=a.giuramenti_tasha_gioco;if(s==null)return empty();if(s.version!==1||!Array.isArray(s.turned)||!Array.isArray(s.banishImmunity)||!Number.isInteger(s.athleteUntil)||!Number.isInteger(s.capstoneUntil)||s.athleteUntil<0||s.capstoneUntil<0||s.wills!=null&&(!Number.isInteger(s.wills.until)||typeof s.wills.self!=="boolean"||!Array.isArray(s.wills.targets))||s.counter!=null&&(!text(s.counter.attacker)||!Number.isInteger(s.counter.round)||!Number.isFinite(s.counter.distance)||s.counter.distance<0))throw Error("Registro Giuramenti di Tasha non riconosciuto.");return s;}
const patch=s=>({giuramenti_tasha_gioco:s});
const active=(a,field)=>tashaOathState(a)[field]>turnState(a).round;
export function channelTasha(a,kind,refs=[]){const f=tashaOathPool(a,"channel",refs);if(!able(a)||!f?.pool.available||actionBlock(a,kind))throw Error("Incanalare Divinità e azione disponibile necessari.");return {...consumeTurnAction(a,kind),...adjustClassPool(a,f.feature,1)};}
export function watcherWill(a,{targets=[]}={},refs=[],dynamic){
 const mod=cha(a,dynamic),s=tashaOathState(a),r=turnState(a).round;
 if(!watcherPaladin(a,refs)||mod===null||!Array.isArray(targets)||targets.length>Math.max(1,mod)||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!text(t.name)||!dist(t.distance,9)||t.visible!==true))throw Error("Volontà delle Sentinelle: scegli creature visibili entro 9 m fino al modificatore Carisma (minimo una).");
 return {...channelTasha(a,"action",refs),...patch({...s,wills:{self:true,targets:targets.map(t=>t.name.trim()),until:r+10},last:{kind:"will",self:true,targets:targets.map(t=>t.name.trim())}})};
}
export const watcherSaveAdvantage=(a,kind,key,refs=[])=>Boolean(watcherPaladin(a,refs)&&kind==="save"&&["int","sag","car"].includes(key)&&tashaOathState(a).wills?.self&&tashaOathState(a).wills.until>turnState(a).round);
export const watcherInitiative=(a,refs=[])=>watcherPaladin(a,refs)?.level>=7&&able(a)?pb(a):0;
export const watcherAuraRange=(a,refs=[])=>watcherPaladin(a,refs)?.level>=18?9:watcherPaladin(a,refs)?.level>=7?3:0;
export function abjureExtraplanar(a,{targets=[]}={},refs=[],dynamic){
 const s=tashaOathState(a),r=turnState(a).round,dc=oathDC(a,dynamic);
 if(!watcherPaladin(a,refs)||dc===null||!Array.isArray(targets)||targets.length<1||targets.length>40||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!text(t.name)||!extraplanarKinds.includes(t.kind)||!dist(t.distance,9)||t.hears!==true||int(t.save,-30,99)===null))throw Error("Abiurare Entità Extraplanari: creature ammesse entro 9 m che ti sentono, TS SAG effettivo.");
 const rows=targets.map(t=>({name:t.name.trim(),save:Number(t.save),dc,success:Number(t.save)>=dc})),names=new Set(rows.map(t=>norm(t.name)));
 return {...channelTasha(a,"action",refs),...patch({...s,turned:[...s.turned.filter(x=>!names.has(norm(x.name))),...rows.filter(x=>!x.success).map(x=>({name:x.name,until:r+10}))],last:{kind:"abjure",targets:rows}})};
}
export function breakWatcherTurn(a,name,refs=[]){const s=tashaOathState(a);if(!watcherPaladin(a,refs)||!s.turned.some(t=>norm(t.name)===norm(name)&&t.until>turnState(a).round))throw Error("Il bersaglio non è scacciato.");return patch({...s,turned:s.turned.filter(t=>norm(t.name)!==norm(name)),last:{kind:"abjure-break",name}});}
export function vigilantRebuke(a,{victim,source,distance,ability,succeeded,visible=true,rolls}={},refs=[],dynamic){
 const mod=cha(a,dynamic),s=tashaOathState(a);
 if(watcherPaladin(a,refs)?.level<15||!watcherPaladin(a,refs)||!able(a)||actionBlock(a,"reaction")||!text(victim)||!text(source)||!dist(distance,9)||visible!==true||!["int","sag","car"].includes(ability)||succeeded!==true||mod===null||!Array.isArray(rolls)||rolls.length!==2||rolls.some(x=>int(x,1,8)===null))throw Error("Punizione Solerte: TS mentale riuscito da te o creatura entro 9 m, reazione e due d8 effettivi.");
 return {...consumeTurnAction(a,"reaction"),...patch({...s,last:{kind:"rebuke",name:source.trim(),damage:Math.max(0,rolls.reduce((n,x)=>n+Number(x),0)+mod),type:"forza"}})};
}
export const peerlessAthlete=(a,refs=[])=>Boolean(gloryPaladin(a,refs)&&able(a)&&active(a,"athleteUntil"));
export function activatePeerless(a,refs=[]){if(!gloryPaladin(a,refs))throw Error("Giuramento di Gloria necessario.");return {...channelTasha(a,"bonus",refs),...patch({...tashaOathState(a),athleteUntil:turnState(a).round+100})};}
export const glorySpeed=(a,refs=[])=>gloryPaladin(a,refs)?.level>=7&&!activePolymorph(a)&&!activeWildForm(a)?3:0;
export const gloryAuraRange=(a,refs=[])=>gloryPaladin(a,refs)?.level>=18?3:gloryPaladin(a,refs)?.level>=7?1.5:0;
export function inspiringSmite(a,{attack,rolls,targets=[]}={},refs=[]){
 const c=gloryPaladin(a,refs),s=tashaOathState(a),t=turnState(a),hit=attackLedger(a)[Number(attack)];
 if(!c||Number(attack)!==attackLedger(a).length-1||!hit?.smite||hit.outcome==="miss"||hit.channel!=="action"&&hit.channel!=="bonus"||!Array.isArray(rolls)||rolls.length!==2||rolls.some(x=>int(x,1,8)===null)||!Array.isArray(targets)||!targets.length||targets.length>40||new Set(targets.map(x=>x.self?"self":norm(x.name))).size!==targets.length||targets.some(x=>typeof x.self!=="boolean"||!x.self&&(!text(x.name)||!dist(x.distance,9))||int(x.amount,1,99)===null))throw Error("Punizione Ispiratrice: subito dopo una Punizione Divina, 2d8 e distribuzione dei PF temporanei entro 9 m.");
 const total=rolls.reduce((n,x)=>n+Number(x),0)+c.level,sum=targets.reduce((n,x)=>n+Number(x.amount),0);
 if(total!==sum)throw Error("Distribuisci tutti i "+total+" PF temporanei, senza superarli.");
 const spend=channelTasha(a,"bonus",refs),self=targets.find(x=>x.self),current=gameVitals(a).temporary;
 return {...spend,...(self&&Number(self.amount)>current?changeVitals({...a,...spend},"temporary",Number(self.amount),{sourceRefs:refs}):{}),...patch({...s,last:{kind:"inspiring",round:t.round,total,targets:targets.map(x=>({name:x.self?"Te stesso":x.name.trim(),amount:Number(x.amount)}))}})};
}
export function gloriousDefense(a,{self=false,target,attacker,distance,attackTotal,targetAC,visible,attackerDistance,critical=false,decline=false}={},refs=[],dynamic){
 const c=gloryPaladin(a,refs),f=tashaOathPool(a,"glorious-defense",refs),mod=cha(a,dynamic),s=tashaOathState(a),ac=self?combatArmorClass(a,refs,dynamic):int(targetAC,1,99),total=int(attackTotal,1,99);
 if(!c||c.level<15||!able(a)||!f?.pool.available||actionBlock(a,"reaction")||!text(attacker)||!self&&(!text(target)||!dist(distance,3)||visible!==true)||ac===null||total===null||total<ac||mod===null||typeof critical!=="boolean"||!dist(attackerDistance,1000))throw Error("Difesa Gloriosa: attacco effettivamente riuscito, bersaglio visibile entro 3 m, reazione e uso disponibile.");
 const adjusted=ac+Math.max(1,mod),miss=!critical&&total<adjusted,counter=miss&&!decline?{attacker:attacker.trim(),distance:Number(attackerDistance),round:turnState(a).round}:null;
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,f.feature,1),...patch({...s,counter,last:{kind:"defense",name:self?"Te stesso":target.trim(),attackTotal:total,ac,adjusted,miss,attacker:attacker.trim()}})};
}
export const gloryCounter=(a,refs=[])=>{const s=tashaOathState(a);return gloryPaladin(a,refs)?.level>=15&&s.counter?.round===turnState(a).round?s.counter:null;};
export function gloryCounterRange(weapon,mode,band="normal"){
 if(!weapon)return 0;
 if(mode==="melee")return norm(weapon.properties).includes("portata")?3:1.5;
 const match=String(weapon.properties??"").match(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/);
 const range=match?Number(match[band==="long"?2:1].replace(",",".")):Number(band==="long"?weapon.longRange:weapon.normalRange??weapon.range);
 return Number.isFinite(range)?range:0;
}
export function consumeGloryCounter(a,{name,distance,weapon,mode,rangeBand="normal"}={},refs=[]){
 const pending=gloryCounter(a,refs);
 if(!pending||!weapon||norm(name)!==norm(pending.attacker)||Number(distance)!==pending.distance||!dist(distance,gloryCounterRange(weapon,mode,rangeBand)))throw Error("Contrattacco di Difesa Gloriosa: stessa creatura nella portata effettiva dell’arma.");
 return patch({...tashaOathState(a),counter:null});
}
export function tashaCapstone(a,{slot=""}={},refs=[]){
 const c=watcherPaladin(a,refs)||gloryPaladin(a,refs),f=tashaOathPool(a,"tasha-oath-capstone",refs),s=tashaOathState(a);
 if(!c||c.level<20||!f||!able(a)||actionBlock(a,"bonus")||active(a,"capstoneUntil"))throw Error("Trasformazione del Giuramento: livello 20 e azione bonus.");
 let resource;if(f.pool.available&&slot==="")resource=adjustClassPool(a,f.feature,1);else{const selected=gameSlots(a).find(r=>String(r.index)===String(slot)&&Number(r.level)===5&&r.total>r.used);if(!selected)throw Error("Serve l’uso gratuito o uno slot di 5° livello.");resource={slot_incantesimi:a.slot_incantesimi.map((r,i)=>i===selected.index?{...r,usati:selected.used+1}:r)};}
 return {...consumeTurnAction(a,"bonus"),...resource,...patch({...s,capstoneUntil:turnState(a).round+10})};
}
export const mortalBulwark=(a,refs=[])=>Boolean(watcherPaladin(a,refs)?.level>=20&&able(a)&&active(a,"capstoneUntil"));
export const livingLegend=(a,refs=[])=>Boolean(gloryPaladin(a,refs)?.level>=20&&able(a)&&active(a,"capstoneUntil"));
export function legendHitAvailable(a,outside=false,refs=[]){return livingLegend(a,refs)&&!attackLedger(a).some(x=>x.legendHit&&Boolean(x.reactionOutside)===outside);}
export function mortalBanish(a,{name,native,save,hit,damage}={},refs=[],dynamic){
 const s=tashaOathState(a),round=turnState(a).round,dc=oathDC(a,dynamic);
 if(!mortalBulwark(a,refs)||!text(name)||typeof native!=="boolean"||hit!==true||int(damage,1,9999)===null||dc===null||int(save,-30,99)===null||s.banishImmunity.some(x=>norm(x.name)===norm(name)&&x.until>round))throw Error("Baluardo dei Mortali: attacco riuscito che infligge danni effettivi e TS Carisma.");
 const success=Number(save)>=dc,banished=!success&&!native;
 return patch({...s,banishImmunity:[...s.banishImmunity.filter(x=>x.until>round&&norm(x.name)!==norm(name)),...(success?[{name:name.trim(),until:round+14400}]:[])],last:{kind:"banish",name:name.trim(),save:Number(save),dc,success,banished}});
}
