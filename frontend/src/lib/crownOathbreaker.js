import {giftEverLiving} from "./warlockInvocationFeatures";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {subclassEligibilityError} from "./subclassEligibility";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {consumeTurnAction,turnState} from "./turnActions";
import {changeVitals,gameVitals} from "./characterPlay";
// SCAG Italian p.137 and DMG Italian p.97, original owner manual sections.
// These archetypes share the actual Paladin Channel Divinity resource.
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max=10000)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
const crOf=v=>({"1/8":.125,"1/4":.25,"1/2":.5}[String(v).trim()]??dist(v,30));
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const paladin=(a,names,refs)=>gameClassContexts(a,refs).find(c=>c.id==="paladin"&&c.edition==="2014"&&c.level>=3&&names.includes(key(c.sub))&&!subclassEligibilityError(a,c.name,c.sub))??null;
export const crownPaladin=(a,refs=[])=>paladin(a,["giuramento della corona","oath of the crown"],refs);
export const oathbreakerPaladin=(a,refs=[])=>{const c=paladin(a,["paladino apostata","oathbreaker"],refs);return c&&!subclassEligibilityError(a,c.name,"Paladino Apostata")?c:null;};
function info(a,c,refs){const cha=int(a.car,1,30),level=int(a.livello,1,20);if(!c||cha===null||level===null)return null;const mod=Math.floor((cha-10)/2),pb=2+Math.floor((level-1)/4),f=classFeatures(a,refs).find(r=>r.id==="channel");return {level:c.level,mod,pb,dc:8+pb+mod,attack:pb+mod,channel:f,uses:f?featurePool(a,f).available:0};}
const distinct=rows=>new Set(rows.map(r=>key(r.target))).size===rows.length;
const validTargets=(rows,max=50)=>Array.isArray(rows)&&rows.length>=1&&rows.length<=max&&rows.every(r=>r&&text(r.target))&&distinct(rows);
function spend(a,p,kind){if(!p?.channel||!p.uses||!able(a))throw Error("Incanalare Divinità non disponibile.");return {...consumeTurnAction(a,kind),...adjustClassPool(a,p.channel,1)};}
export function crownState(a){
 const s=a.corona_gioco;if(s==null)return {version:1,challenges:[],championUsed:false,champion:null};
 if(s.version!==1||!Array.isArray(s.challenges)||s.challenges.length>50||s.challenges.some(r=>!text(r.target))||!distinct(s.challenges)||typeof s.championUsed!=="boolean"||s.champion!=null&&(!Number.isInteger(s.champion.remaining)||s.champion.remaining<1||s.champion.remaining>600))throw Error("Registro Giuramento della Corona non riconosciuto.");return s;
}
const cp=s=>({corona_gioco:s});
export function crownInfo(a,refs=[]){const p=info(a,crownPaladin(a,refs),refs);return p?{...p,state:crownState(a)}:null;}
export function championChallenge(a,{targets}={},refs=[]){
 const p=crownInfo(a,refs);if(!p||!validTargets(targets)||targets.some(r=>dist(r.distance,9)===null||r.visible!==true||int(r.saveTotal,-20,99)===null))throw Error("Sfida del Campione: creature scelte visibili entro 9 m, TS Saggezza.");
 const results=targets.map(r=>({target:r.target.trim(),save:Number(r.saveTotal),dc:p.dc,success:Number(r.saveTotal)>=p.dc})),fail=new Set(results.filter(r=>!r.success).map(r=>key(r.target))),challenges=[...p.state.challenges.filter(r=>!fail.has(key(r.target))),...results.filter(r=>!r.success).map(r=>({target:r.target}))];
 if(challenges.length>50)throw Error("Troppi bersagli vincolati.");
 return {...spend(a,p,"action"),...cp({...p.state,challenges,lastChallenge:results})};
}
export function breakCrownChallenge(a,{target,distance,forced}={},refs=[]){
 const p=crownInfo(a,refs);if(!p||!p.state.challenges.some(r=>key(r.target)===key(target))||dist(distance)===null||Number(distance)<=9||forced!==true)throw Error("Sfida del Campione termina per una creatura spostata involontariamente oltre 9 m.");
 return cp({...p.state,challenges:p.state.challenges.filter(r=>key(r.target)!==key(target))});
}
export function turnTheTide(a,{targets,roll}={},refs=[]){
 const p=crownInfo(a,refs),maxSelf=giftEverLiving(a,refs)&&Array.isArray(targets)&&targets.some(r=>r?.self===true),onlySelf=maxSelf&&targets.every(r=>r?.self===true),die=onlySelf?6:int(roll,1,6);
 if(!p||die===null||!validTargets(targets)||targets.filter(r=>r.self===true).length>1||targets.some(r=>typeof r.self!=="boolean"||!r.self&&(dist(r.distance,9)===null||r.hears!==true)))throw Error("Sovvertire l’Andamento: d6 effettivo, creature scelte entro 9 m che possono sentire il Paladino.");
 const amount=Math.max(1,die+p.mod),hp=gameVitals(a),events=targets.map(r=>{const current=r.self?hp.current:int(r.current,0,9999),max=r.self?hp.max:int(r.max,1,9999);if(current===null||max===null||current<0||max<1||current>max||current>max/2)throw Error("Solo creature a metà dei PF massimi o meno.");return {target:r.self?"Te stesso":r.target.trim(),self:r.self,amount:Math.min(r.self&&maxSelf?Math.max(1,6+p.mod):amount,max-current)};});
 const healing=events.find(r=>r.self)?.amount??0;return {...spend(a,p,"bonus"),...(healing?changeVitals(a,"heal",healing,{sourceRefs:refs}):{}),...cp({...p.state,lastTide:{die,amount,events}})};
}
export function divineAllegiance(a,{target,distance,other,damage}={},refs=[]){
 const p=crownInfo(a,refs),n=int(damage,1,9999);
 if(!p||p.level<7||!able(a)||!text(target)||other!==true||dist(distance,1.5)===null||n===null)throw Error("Affiliazione Divina: un’altra creatura entro 1,5 m subirebbe danni effettivi; usi la reazione per riceverli al suo posto.");
 const action=consumeTurnAction(a,"reaction"),v=changeVitals({...a,...action},"damage",n,{sourceRefs:refs,skipArcaneWard:true,unpreventable:true});
 return {...action,...v,...cp({...crownState({...a,...v}),lastAllegiance:{target:target.trim(),damage:n,round:turnState(a).round}})};
}
export function crownSteadfast(a,against,refs=[]){return Boolean(crownPaladin(a,refs)?.level>=15&&!activePolymorph(a)&&["paralysis","stun","paralyzed","stunned"].includes(against));}
export function crownChampionActive(a,refs=[]){return Boolean(crownPaladin(a,refs)?.level>=20&&able(a)&&crownState(a).champion);}
export function crownActivateChampion(a,refs=[]){
 const p=crownInfo(a,refs);if(!p||p.level<20||p.state.championUsed||!able(a))throw Error("Campione Esemplare: azione, una volta per riposo lungo.");
 return {...consumeTurnAction(a,"action"),...cp({...p.state,championUsed:true,champion:{remaining:600}})};
}
export function crownAllySave(a,{target,ally,distance,kind,roll,second,otherDisadvantage,bonus,dc}={},refs=[]){
 const p=crownInfo(a,refs),first=int(roll,1,20),extra=int(second,1,20),b=int(bonus,-30,99),d=kind==="death"?10:int(dc,1,99);
 if(!p||!crownChampionActive(a,refs)||!text(target)||ally!==true||dist(distance,9)===null||!["wisdom","death"].includes(kind)||typeof otherDisadvantage!=="boolean"||first===null||!otherDisadvantage&&extra===null||otherDisadvantage&&String(second??"").trim()!==""||b===null||d===null)throw Error("Campione Esemplare: alleato entro 9 m, TS Saggezza o morte, registra i dadi effettivi.");
 const selected=otherDisadvantage?first:Math.max(first,extra),total=selected+b,outcome=kind==="death"&&selected===20?"one-hp":kind==="death"&&selected===1?"two-failures":total>=d?"success":"failure";
 return cp({...p.state,lastAllySave:{target:target.trim(),kind,selected,total,dc:d,outcome}});
}
export function endCrownOnIncapacity(a){if(a.corona_gioco==null)return {};return cp({...crownState(a),challenges:[],champion:null});}
export function elapseCrown(a,rounds=1,rest=null){if(a.corona_gioco==null)return {};const s=crownState(a);return cp({...s,...(!able(a)?{challenges:[],champion:null}:{champion:s.champion&&s.champion.remaining>rounds?{remaining:s.champion.remaining-rounds}:null}),...(rest==="lungo"?{championUsed:false}:{})});}
export function oathbreakerState(a){
 const s=a.apostata_gioco;if(s==null)return {version:1,controlled:null,fears:[],dreadUsed:false,dread:null};
 if(s.version!==1||s.controlled!=null&&(!text(s.controlled.target)||!Number.isInteger(s.controlled.remaining)||s.controlled.remaining<1||s.controlled.remaining>14400)||!Array.isArray(s.fears)||s.fears.length>50||s.fears.some(r=>!text(r.target)||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>10)||!distinct(s.fears)||typeof s.dreadUsed!=="boolean"||s.dread!=null&&(!Number.isInteger(s.dread.remaining)||s.dread.remaining<1||s.dread.remaining>10||!Array.isArray(s.dread.protected)||s.dread.protected.length>50||s.dread.protected.some(r=>!text(r.target))||!distinct(s.dread.protected)||!Array.isArray(s.dread.events)||s.dread.events.length>100||s.dread.events.some(r=>!text(r.target)||int(r.turn,1,999999)===null)))throw Error("Registro Paladino Apostata non riconosciuto.");return s;
}
const op=s=>({apostata_gioco:s});
export function oathbreakerInfo(a,refs=[]){const p=info(a,oathbreakerPaladin(a,refs),refs);return p?{...p,state:oathbreakerState(a),radius:p.level>=18?9:3,hate:Math.max(1,p.mod)}:null;}
export function controlUndead(a,{target,distance,visible,kind,cr,saveTotal}={},refs=[]){
 const p=oathbreakerInfo(a,refs),rating=crOf(cr),save=int(saveTotal,-20,99);
 if(!p||!text(target)||kind!=="undead"||dist(distance,9)===null||visible!==true||rating===null||rating>=p.level||save===null)throw Error("Controllare Non Morti: non morto visibile entro 9 m, GS inferiore al livello da Paladino, TS Saggezza.");
 const success=save>=p.dc,event={target:target.trim(),dc:p.dc,save,success,cr:rating};
 return {...spend(a,p,"action"),...op({...p.state,controlled:success?null:{target:event.target,remaining:14400},lastControl:event})};
}
export function dreadfulAspect(a,{targets}={},refs=[]){
 const p=oathbreakerInfo(a,refs);if(!p||!validTargets(targets)||targets.some(r=>dist(r.distance,9)===null||r.sees!==true||r.immune!==true&&int(r.saveTotal,-20,99)===null))throw Error("Aspetto Terrificante: creature scelte entro 9 m che vedono il Paladino, TS Saggezza.");
 const results=targets.map(r=>({target:r.target.trim(),dc:p.dc,save:r.immune?null:Number(r.saveTotal),success:r.immune===true||Number(r.saveTotal)>=p.dc,immune:r.immune===true})),fail=new Set(results.filter(r=>!r.success).map(r=>key(r.target))),fears=[...p.state.fears.filter(r=>!fail.has(key(r.target))),...results.filter(r=>!r.success).map(r=>({target:r.target,remaining:10}))];
 if(fears.length>50)throw Error("Troppi bersagli spaventati.");
 return {...spend(a,p,"action"),...op({...p.state,fears,lastAspect:results})};
}
export function dreadfulRepeat(a,{target,distance,endTurn,saveTotal}={},refs=[]){
 const p=oathbreakerInfo(a,refs),r=p?.state.fears.find(r=>key(r.target)===key(target)),save=int(saveTotal,-20,99);if(!p||!r||dist(distance)===null||Number(distance)<=9||endTurn!==true||save===null)throw Error("Aspetto Terrificante: nuovo TS Saggezza se la creatura termina il turno oltre 9 m.");
 const success=save>=p.dc;return op({...p.state,fears:success?p.state.fears.filter(x=>x!==r):p.state.fears,lastRepeat:{target:r.target,dc:p.dc,save,success}});
}
export function auraHateBonus(a,refs=[],dynamic){const c=oathbreakerPaladin(a,refs),cha=int(dynamic?.status==="ready"?dynamic.scores?.car??a.car:a.car,1,30);return c?.level>=7&&cha!==null&&!activePolymorph(a)&&a.tiri_salvezza_morte?.status!=="dead"?Math.max(1,Math.floor((cha-10)/2)):0;}
export function auraHateEvent(a,{target,kind,distance,meleeWeapon,hit,anotherAura,baseDamage}={},refs=[]){
 const p=oathbreakerInfo(a,refs),base=int(baseDamage,0,9999);if(!p||!auraHateBonus(a,refs)||!text(target)||!["fiend","undead"].includes(kind)||dist(distance,p.radius)===null||meleeWeapon!==true||hit!==true||typeof anotherAura!=="boolean"||base===null)throw Error("Aura di Odio: immondo o non morto entro il raggio, attacco in mischia con arma realmente a segno; non cumula altre aure.");
 return op({...p.state,lastHate:{target:target.trim(),kind,base,bonus:anotherAura?0:p.hate,total:base+(anotherAura?0:p.hate)}});
}
export function oathbreakerResistance(a,refs=[]){return Boolean(oathbreakerPaladin(a,refs)?.level>=15&&!activePolymorph(a));}
export function dreadLord(a,{protectedTargets=[]}={},refs=[]){
 const p=oathbreakerInfo(a,refs);if(!p||p.level<20||p.state.dreadUsed||!able(a)||!Array.isArray(protectedTargets)||protectedTargets.length>50||protectedTargets.some(r=>!text(r.target)||dist(r.distance,9)===null)||!distinct(protectedTargets))throw Error("Signore del Terrore: azione, una volta per riposo lungo; creature scelte realmente entro 9 m.");
 return {...consumeTurnAction(a,"action"),...op({...p.state,dreadUsed:true,dread:{remaining:10,protected:protectedTargets.map(r=>({target:r.target.trim()})),events:[]}})};
}
export function dreadEnemyStart(a,{target,distance,enemy,frightenedByPaladin,started,turn,rolls}={},refs=[]){
 const p=oathbreakerInfo(a,refs),t=int(turn,1,999999);
 if(!p?.state.dread||!text(target)||dist(distance,9)===null||enemy!==true||frightenedByPaladin!==true||started!==true||t===null||!Array.isArray(rolls)||rolls.length!==4||rolls.some(v=>int(v,1,10)===null)||p.state.dread.events.some(r=>key(r.target)===key(target)&&r.turn>=t)||p.state.dread.events.length>=100)throw Error("Signore del Terrore: nemico spaventato dal Paladino all’inizio del suo turno entro 9 m; 4d10 psichici.");
 const event={target:target.trim(),turn:t,damage:rolls.map(Number).reduce((x,y)=>x+y,0),type:"psichico"};
 return op({...p.state,dread:{...p.state.dread,events:[...p.state.dread.events,event]},lastDreadDamage:event});
}
export function dreadShadowDefense(a,{target,self,distance,visionRelied,otherAdvantage,roll,second,bonus,ac}={},refs=[]){
 const p=oathbreakerInfo(a,refs),x=int(roll,1,20),y=int(second,1,20),b=int(bonus,-30,99),armor=int(ac,1,99);
 if(!p?.state.dread||typeof self!=="boolean"||!self&&(!text(target)||!p.state.dread.protected.some(r=>key(r.target)===key(target))||dist(distance,9)===null)||visionRelied!==true||typeof otherAdvantage!=="boolean"||x===null||!otherAdvantage&&y===null||otherAdvantage&&String(second??"").trim()!==""||b===null||armor===null)throw Error("Ombre del Signore del Terrore: bersaglio avvolto nell’aura, aggressore si affida alla vista, svantaggio sul tiro.");
 const natural=otherAdvantage?x:Math.min(x,y),total=natural+b,outcome=natural===20?"critical":natural===1||total<armor?"miss":"hit";
 return op({...p.state,lastDefense:{target:self?"Te stesso":target.trim(),natural,total,ac:armor,outcome,roll:otherAdvantage?"normal":"disadvantage"}});
}
export function dreadShadowAttack(a,{target,distance,roll,second,mode,ac,rolls}={},refs=[]){
 const p=oathbreakerInfo(a,refs),x=int(roll,1,20),y=int(second,1,20),armor=int(ac,1,99);
 if(!p?.state.dread||!able(a)||!text(target)||dist(distance,9)===null||x===null||armor===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&y===null||mode==="normal"&&String(second??"").trim()!=="")throw Error("Ombre: attacco in mischia con incantesimo, creatura entro l’aura e azione bonus.");
 const natural=mode==="normal"?x:mode==="advantage"?Math.max(x,y):Math.min(x,y),total=natural+p.attack,outcome=natural===20?"critical":natural===1||total<armor?"miss":"hit",count=outcome==="critical"?6:outcome==="hit"?3:0;
 if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,10)===null))throw Error("Dadi effettivi dell’attacco: "+count+"d10.");
 const damage=count?Math.max(0,rolls.map(Number).reduce((v,r)=>v+r,0)+p.mod):0;
 return {...consumeTurnAction(a,"bonus"),...op({...p.state,lastShadowAttack:{target:target.trim(),natural,total,ac:armor,outcome,dice:count,damage,type:"necrotico"}})};
}
export function elapseOathbreaker(a,rounds=1,rest=null){if(a.apostata_gioco==null)return {};const s=oathbreakerState(a);return op({...s,controlled:s.controlled&&s.controlled.remaining>rounds?{...s.controlled,remaining:s.controlled.remaining-rounds}:null,fears:s.fears.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds})),dread:s.dread&&s.dread.remaining>rounds&&a.tiri_salvezza_morte?.status!=="dead"?{...s.dread,remaining:s.dread.remaining-rounds}:null,...(rest==="lungo"?{dreadUsed:false}:{})});}
