import {requireFreeConcentration} from "./concentrationGuard";
import {currentWalkingSpeed} from "./effectiveMovement";
import {gameClassContexts,classIncapacitated,classSpellBlock,classState} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {attackLedger} from "./combatActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activeEffects} from "./characterLivingCards";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,used:0,recovery:false,movement:false,leap:false,bulwark:false,master:false,cover:null});
export function psiWarrior(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=3&&["guerriero psionico","psi warrior"].includes(c.sub))??null;}
export function psiWarriorState(a){
 const s=a.guerriero_psionico_gioco;if(s==null)return empty();
 if(s.version!==1||int(s.used,0,12)===null||["recovery","movement","leap","bulwark","master"].some(k=>typeof s[k]!=="boolean")||s.cover!==null&&(int(s.cover.rounds,1,10)===null||!Array.isArray(s.cover.targets)||s.cover.targets.length>10||s.cover.targets.some(t=>!text(t.name)||typeof t.self!=="boolean")))throw Error("Registro Guerriero Psionico non riconosciuto.");
 return s;
}
export function psiWarriorInfo(a,refs=[]){const c=psiWarrior(a,refs),level=int(a.livello,1,20),intScore=int(a.int,1,30);if(!c||level===null||intScore===null)return null;const pb=2+Math.floor((level-1)/4),s=psiWarriorState(a),mod=Math.floor((intScore-10)/2);return {level:c.level,pb,total:pb*2,available:Math.max(0,pb*2-s.used),die:c.level>=17?12:c.level>=11?10:c.level>=5?8:6,modifier:mod,dc:8+pb+mod};}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
function use(a,key,kind,refs=[]){
 const p=psiWarriorInfo(a,refs),s=psiWarriorState(a),free=Boolean(key&&!s[key]);
 if(!p||!able(a)||kind&&actionBlock(a,kind)||!free&&!p.available)throw Error("Potere Psionico: economia o dadi psionici non disponibili.");
 return {...(kind?consumeTurnAction(a,kind):{}),guerriero_psionico_gioco:{...s,...(free?{[key]:true}:{used:s.used+1})}};
}
export function recoverPsiWarrior(a,refs=[]){
 const p=psiWarriorInfo(a,refs),s=psiWarriorState(a);if(!p||!able(a)||s.recovery||!s.used||actionBlock(a,"bonus"))throw Error("Recupero psionico: un dado speso, azione bonus, una volta per riposo.");
 return {...consumeTurnAction(a,"bonus"),guerriero_psionico_gioco:{...s,used:s.used-1,recovery:true}};
}
export function psiField(a,{target,self,distance,visible,damage,roll,received}={},refs=[]){
 const p=psiWarriorInfo(a,refs),d=int(damage,1,9999),die=int(roll,1,p?.die??0);
 if(!p||typeof self!=="boolean"||!self&&(!text(target)||!dist(distance,9)||visible!==true)||d===null||die===null||received!==true)throw Error("Campo Protettivo: danno in arrivo a te o creatura visibile entro 9 m, dado psionico effettivo.");
 const q=use(a,null,"reaction",refs),reduction=Math.min(d,Math.max(1,die+p.modifier));
 return {patch:{...q,guerriero_psionico_gioco:{...q.guerriero_psionico_gioco,lastField:{target:self?"Me stesso":target.trim(),before:d,reduction,damage:d-reduction}}},damage:d-reduction};
}
export function psiStrikeCandidates(a,refs=[]){
 if(!psiWarriorInfo(a,refs)?.available||turnState(a).psiWarriorStrike)return [];
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>["hit","critical"].includes(r.outcome)&&r.targetCreature!==false&&!r.foregone&&(r.meleeWeapon||r.rangedWeapon)).filter(r=>!(r.channel==="reaction"&&r.reactionOutside===true));
}
export function psiStrike(a,{index,target,distance,roll,damageDealt}={},refs=[]){
 const p=psiWarriorInfo(a,refs),r=psiStrikeCandidates(a,refs).find(x=>x.index===int(index,0,99)),n=int(roll,1,p?.die??0);
 if(!p||!r||!text(target)||!dist(distance,9)||n===null||damageDealt!==true)throw Error("Colpo Psionico: creatura colpita e danneggiata da arma nel tuo turno entro 9 m.");
 const q=use(a,null,null,refs),damage=Math.max(0,n+p.modifier),event={target:target.trim(),type:"forza",damage,index:r.index};
 return {...q,turno_gioco:{...turnState(a),psiWarriorStrike:event}};
}
export function telekineticThrust(a,{target,save,choice,distance}={},refs=[]){
 const p=psiWarriorInfo(a,refs),t=turnState(a),r=t.psiWarriorStrike,ts=int(save,-30,99);
 if(!(p?.level>=7)||!r||t.psiWarriorThrust||norm(r.target)!==norm(target)||ts===null||!["prone","move"].includes(choice)||choice==="move"&&!dist(distance,3))throw Error("Spinta Telecinetica: bersaglio appena danneggiato dal Colpo Psionico, TS Forza, prono o spostato orizzontalmente fino a 3 m.");
 const success=ts>=p.dc;
 return {turno_gioco:{...t,psiWarriorThrust:{target:r.target,dc:p.dc,save:ts,success,prone:!success&&choice==="prone",moved:!success&&choice==="move"?Number(distance):0}}};
}
export function telekineticMovement(a,{target,type,size,distance,move,visible,loose,willing,space}={},refs=[]){
 if(!text(target)||!["object","creature"].includes(type)||!dist(distance,9)||!dist(move,9)||visible!==true||space!==true||type==="object"&&(!["tiny","small","medium","large"].includes(size)||loose!==true)||type==="creature"&&willing!==true)throw Error("Movimento Telecinetico: oggetto libero Grande o inferiore o altra creatura consenziente, entro 9 m e destinazione libera visibile fino a 9 m.");
 const q=use(a,"movement","action",refs);
 return {...q,guerriero_psionico_gioco:{...q.guerriero_psionico_gioco,lastMovement:{target:target.trim(),type,move:Number(move)}}};
}
export function psiLeap(a,refs=[],dynamic,catalog){
 const p=psiWarriorInfo(a,refs),speed=currentWalkingSpeed(a,refs,dynamic,catalog);
 if(!(p?.level>=7)||speed===null||speed<=0)throw Error("Balzo Psionico: velocità verificata, dal 7° livello.");
 const q=use(a,"leap","bonus",refs);return {...q,turno_gioco:{...q.turno_gioco,psiWarriorLeap:2*speed}};
}
export function guardedMind(a,refs=[]){
 const p=psiWarriorInfo(a,refs),rows=activeEffects(a),conditions=rows.filter(r=>r.kind==="condition"&&["affascinato","affascinata","charmed","spaventato","spaventata","frightened"].includes(norm(r.name))),t=turnState(a);
 if(!(p?.level>=10)||!conditions.length||t.action||t.bonus||t.reaction)throw Error("Scudo Mentale: all’inizio del tuo turno, effetti di charme o paura effettivi.");
 const q=use(a,null,null,refs);return {...q,effetti_attivi:rows.filter(r=>!conditions.includes(r))};
}
export function bulwarkOfForce(a,{targets}={},refs=[]){
 const p=psiWarriorInfo(a,refs);if(!(p?.level>=15)||!Array.isArray(targets)||!targets.length||targets.length>Math.max(1,p.modifier)||new Set(targets.map(t=>t.self?"self":norm(t.name))).size!==targets.length||targets.some(t=>typeof t.self!=="boolean"||!t.self&&(!text(t.name)||!dist(t.distance,9)||t.visible!==true)))throw Error("Baluardo della Forza: creature scelte visibili entro 9 m, massimo modificatore INT (minimo una).");
 const q=use(a,"bulwark","bonus",refs);return {...q,guerriero_psionico_gioco:{...q.guerriero_psionico_gioco,cover:{rounds:10,targets:targets.map(t=>({name:t.self?"Me stesso":t.name.trim(),self:t.self}))}}};
}
export function psiWarriorCover(a,refs=[]){return psiWarrior(a,refs)?.level>=15&&able(a)&&psiWarriorState(a).cover?.targets.some(t=>t.self)?2:0;}
export function telekineticMaster(a,catalog,refs=[]){
 requireFreeConcentration(a);
 const p=psiWarriorInfo(a,refs),card=(catalog?.baseSpells??[]).find(r=>["telecinesi","telekinesis"].includes(norm(r.name))&&String(r.attributes?.livello)==="5"&&reviewedSpellCandidates(r,catalog).length);
 if(!(p?.level>=18)||!card||classSpellBlock(a)||classState(a).active.wild||actionBlock(a,"action",{spell:true,cantrip:false,spendsSlot:false,ruleset:"2014"}))throw Error("Maestro della Telecinesi: incantesimo verificato e azione disponibile.");
 const q=use(a,"master","action",refs),rows=activeEffects(a),t=consumeTurnAction(a,"action",{spell:true,cantrip:false,spendsSlot:false,ruleset:"2014"});
 return {...q,...t,effetti_attivi:[...rows,{id:"tf:psi-warrior-telekinesis",name:card.name,kind:"spell",concentration:true,mode:"rounds",remaining_rounds:100,note:"Maestro della Telecinesi · CD "+p.dc,duration_label:"10 minuti"}],prove_concentrazione:[]};
}
export function psiMasterPending(a,refs=[]){return Boolean(psiWarrior(a,refs)?.level>=18&&!turnState(a).bonus&&activeEffects(a).some(r=>r.id==="tf:psi-warrior-telekinesis"&&r.concentration));}
export function elapsePsiWarrior(a,rounds,rest=""){
 if(a.guerriero_psionico_gioco==null)return {};
 const s=psiWarriorState(a),cover=s.cover&&s.cover.rounds>rounds?{...s.cover,rounds:s.cover.rounds-rounds}:null;
 return {guerriero_psionico_gioco:{...s,cover,...(rest?{recovery:false,movement:false,leap:false}:{}),...(rest==="lungo"?{used:0,bulwark:false,master:false}:{})}};
}
export function endPsiBulwark(a){if(a.guerriero_psionico_gioco==null)return {};return {guerriero_psionico_gioco:{...psiWarriorState(a),cover:null}};}
