import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {skillAbilities,knownToolKeys,permanentSkillKeys} from "./proficiencyRules";
import {attackLedger} from "./combatActions";
import {resolveDamageEvent} from "./advancedClassRules";
export const phantom=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["fantasma","phantom"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const pb=a=>{const l=int(a.livello,1,20);return l===null?null:2+Math.floor((l-1)/4);};
export function phantomState(a){
 const s=a.fantasma_gioco;if(s==null)return {version:1,training:null,trainingReady:false,tokens:[],nextToken:1,ghost:null};
 if(s.version!==1||typeof s.trainingReady!=="boolean"||s.training!==null&&(!["skill","tool"].includes(s.training.kind)||!text(s.training.name)||!text(s.training.key))||!Array.isArray(s.tokens)||s.tokens.length>6||s.tokens.some(t=>!text(t.name)||int(t.id,1,999999)===null)||new Set(s.tokens.map(t=>t.id)).size!==s.tokens.length||int(s.nextToken,1,999999)===null||s.tokens.some(t=>t.id>=s.nextToken)||s.ghost!==null&&int(s.ghost.rounds,1,100)===null)throw Error("Registro Fantasma non riconosciuto.");return s;
}
export function phantomTraining(a,refs=[]){return phantom(a,refs)&&a.fantasma_gioco?.training?phantomState(a).training:null;}
export function phantomTrainingOptions(a,catalog,refs=[]){
 if(!phantom(a,refs))return [];
 const learned=permanentSkillKeys(a),tools=knownToolKeys(a,refs),current=phantomTraining(a,refs);
 return [...Object.keys(skillAbilities).filter(k=>!learned.includes(norm(k))&&!(current?.kind==="skill"&&current.key===norm(k))).map(name=>({kind:"skill",id:norm(name),name,key:norm(name)})),...(catalog?.edition==="2014"?catalog.tools??[]:[]).filter(r=>r.id&&r.name&&r.source?.edition==="2014"&&!tools.includes(norm(r.key??r.name))).map(r=>({kind:"tool",id:r.id,name:r.name,key:norm(r.key??r.name)}))];
}
export function choosePhantomTraining(a,{kind,id}={},catalog,refs=[]){
 const s=phantomState(a),r=phantomTrainingOptions(a,catalog,refs).find(x=>x.kind===kind&&x.id===id);
 if(!phantom(a,refs)||!s.trainingReady||!r)throw Error("Sussurri dei Morti: dopo un riposo scegli una competenza nuova in un’abilità o strumento.");
 return {fantasma_gioco:{...s,training:{kind:r.kind,name:r.name,key:r.key},trainingReady:false}};
}
export function phantomPool(a,id,refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
export function phantomTokenAdvantage(a,refs=[]){return Boolean(phantom(a,refs)?.level>=9&&a.fantasma_gioco?.tokens?.length&&phantomState(a).tokens.length>0);}
export function createSoulToken(a,{target,distance,visible,died,freeHand}={},refs=[]){
 const c=phantom(a,refs),s=phantomState(a),limit=pb(a);
 if(!(c?.level>=9)||!able(a)||!text(target)||!meters(distance,9)||visible!==true||died!==true||freeHand!==true||!limit||s.tokens.length>=limit||s.nextToken>=999999||actionBlock(a,"reaction"))throw Error("Pegni dei Defunti: creatura visibile entro 9 m effettivamente morta, mano libera, capienza e reazione disponibile.");
 return {...consumeTurnAction(a,"reaction"),fantasma_gioco:{...s,tokens:[...s.tokens,{id:s.nextToken,name:target.trim()}],nextToken:s.nextToken+1}};
}
function consumeToken(s,id){const t=s.tokens.find(r=>r.id===int(id,1,999999));if(!t)throw Error("Scegli un pegno effettivamente posseduto.");return {...s,tokens:s.tokens.filter(r=>r.id!==t.id)};}
export function discardSoulToken(a,id,refs=[]){if(!(phantom(a,refs)?.level>=9))throw Error("Pegni dei Defunti non disponibili.");return {fantasma_gioco:consumeToken(phantomState(a),id)};}
export function questionSoulToken(a,{id,question,answer=""}={},refs=[]){
 if(!(phantom(a,refs)?.level>=9)||!able(a)||!text(question)||typeof answer!=="string"||answer.length>500||actionBlock(a,"action"))throw Error("Scegli un pegno e registra una domanda effettiva, con azione disponibile.");
 const s=phantomState(a),token=s.tokens.find(r=>r.id===int(id,1,999999)),next=consumeToken(s,id);
 return {...consumeTurnAction(a,"action"),fantasma_gioco:{...next,lastQuestion:{target:token.name,question:question.trim(),answer:answer.trim()}}};
}
export function wailsCandidates(a,refs=[]){
 if(!phantom(a,refs))return [];
 const round=turnState(a).round,s=phantomState(a);return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.sneakApplied==="sneak"&&text(r.phantomTarget)&&!r.phantomWails&&!(s.lastWails?.round===round&&s.lastWails?.index===r.index));
}
export function wailsDice(a,refs=[]){const c=phantom(a,refs);return c?Math.ceil(Math.ceil(c.level/2)/2):0;}
export function wailsFromGrave(a,{index,target,distance,visible,rolls,tokenId="",alsoPrimary=true}={},refs=[]){
 const c=phantom(a,refs),p=phantomPool(a,"wails-grave",refs),hit=wailsCandidates(a,refs).find(r=>r.index===int(index,0,99)),count=wailsDice(a,refs),s=phantomState(a);
 if(!c||!able(a)||!hit||!text(target)||norm(hit.phantomTarget)===norm(target)||!meters(distance,9)||visible!==true||!Array.isArray(rolls)||rolls.length!==count||rolls.some(r=>int(r,1,6)===null))throw Error("Lamenti dalla Tomba: dopo Attacco Furtivo nel tuo turno, altra creatura visibile entro 9 m dal primo bersaglio e dadi effettivi.");
 const spend=String(tokenId??"").trim()!=="",next=spend&&c.level>=9?consumeToken(s,tokenId):s;
 if(spend&&c.level<9||!spend&&!p?.pool.available)throw Error("Utilizzi dei Lamenti dalla Tomba esauriti.");
 const damage=rolls.reduce((sum,r)=>sum+Number(r),0),event={index:hit.index,round:turnState(a).round,target:target.trim(),primary:hit.phantomTarget,damage,primaryDamage:c.level>=17&&alsoPrimary===true?damage:0,type:"necrotico"};
 return {...(!spend?adjustClassPool(a,p.feature,1):{}),turno_gioco:{...turnState(a),attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,phantomWails:true}:r)},fantasma_gioco:{...next,lastWails:event}};
}
export function ghostWalkActive(a,refs=[]){return Boolean(phantom(a,refs)?.level>=13&&a.fantasma_gioco?.ghost&&phantomState(a).ghost&&!activePolymorph(a));}
export function ghostWalk(a,{tokenId=""}={},refs=[]){
 const c=phantom(a,refs),s=phantomState(a),p=phantomPool(a,"ghost-walk",refs),token=String(tokenId??"").trim()!=="";
 if(!(c?.level>=13)||!able(a)||s.ghost||actionBlock(a,"bonus")||!token&&!p?.pool.available)throw Error("Cammino Fantasma: azione bonus e utilizzo o pegno disponibile.");
 const next=token?consumeToken(s,tokenId):s;
 return {...consumeTurnAction(a,"bonus"),...(!token?adjustClassPool(a,p.feature,1):{}),fantasma_gioco:{...next,ghost:{rounds:100}}};
}
export function endGhostWalk(a,refs=[]){
 if(!ghostWalkActive(a,refs)||!able(a)||actionBlock(a,"bonus"))throw Error("Cammino Fantasma non attivo o azione bonus già utilizzata.");
 return {...consumeTurnAction(a,"bonus"),fantasma_gioco:{...phantomState(a),ghost:null}};
}
export function ghostObjectDamage(a,{inside,endTurn,d10}={},refs=[],dynamic,catalog){
 const s=phantomState(a),damage=int(d10,1,10),round=turnState(a).round;
 if(!ghostWalkActive(a,refs)||inside!==true||endTurn!==true||damage===null||s.lastGhostDamage?.round===round)throw Error("Cammino Fantasma: 1d10 forza alla fine del tuo turno se effettivamente dentro un oggetto.");
 const event=resolveDamageEvent(a,{amount:damage,kind:"other",type:"Forza"},refs,dynamic,catalog);return {...event.patch,fantasma_gioco:{...s,lastGhostDamage:{damage:event.damage,raw:damage,round}}};
}
export function ghostIncomingAttack(a,{first,second,modifier,ac,advantage=false}={},refs=[]){
 const x=int(first,1,20),y=int(second,1,20),mod=int(modifier,-20,40),armor=int(ac,1,99);
 if(!ghostWalkActive(a,refs)||x===null||advantage!==true&&y===null||mod===null||armor===null)throw Error("Cammino Fantasma: registra i d20 effettivi, modificatore del tiro e CA.");
 const selected=advantage===true?x:Math.min(x,y),total=selected+mod;return {selected,total,hit:selected===20||selected!==1&&total>=armor,critical:selected===20,mode:advantage===true?"normal":"disadvantage"};
}
export function elapsePhantom(a,rounds,rest="",refs=[]){
 const c=phantom(a,refs);if(!c||!a.fantasma_gioco&&!rest)return {};
 const s=phantomState(a);let next={...s,ghost:s.ghost&&s.ghost.rounds>rounds?{rounds:s.ghost.rounds-rounds}:null};
 if(rest){next.trainingReady=true;if(rest==="lungo"&&c.level>=17&&!next.tokens.length&&next.nextToken<999999){next.tokens=[{id:next.nextToken,name:"Pegno dei Defunti"}];next.nextToken++;}}
 return {fantasma_gioco:next};
}
