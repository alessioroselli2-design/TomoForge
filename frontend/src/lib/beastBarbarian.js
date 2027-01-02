import {clearVigorIfHigher} from "./vigorTempHp";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {gameVitals,changeVitals} from "./characterPlay";
export const beastBarbarian=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014"&&["cammino della bestia","path of the beast"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const raging=a=>Boolean(a.privilegi_classe_gioco?.active?.rage&&!activePolymorph(a));
const forms={bite:{name:"Morso della Bestia",damageDice:"1d8",damageType:"perforante",properties:""},claws:{name:"Artigli della Bestia",damageDice:"1d6",damageType:"tagliente",properties:""},tail:{name:"Coda della Bestia",damageDice:"1d8",damageType:"perforante",properties:"portata"}};
export function beastState(a){
 const s=a.bestia_barbaro_gioco;if(s==null)return {version:1,form:null,adaptation:null,adaptationPending:true,biteRound:null,furyHits:[],huntPending:null,hunt:[]};
 if(s.version!==1||s.form!==null&&!forms[s.form]||s.adaptation!==null&&!["swim","climb","jump"].includes(s.adaptation)||typeof s.adaptationPending!=="boolean"||s.biteRound!==null&&int(s.biteRound,1,999999)===null||!Array.isArray(s.furyHits)||s.furyHits.length>100||!Array.isArray(s.hunt)||s.hunt.length>10||s.hunt.some(r=>!text(r.target)||!Array.isArray(r.used)||r.used.length>100))throw Error("Registro Cammino della Bestia non riconosciuto.");
 return s;
}
export function beastForm(a,refs=[]){return beastBarbarian(a,refs)&&raging(a)?beastState(a).form:null;}
export function beastRageStart(a,form,refs=[]){
 const c=beastBarbarian(a,refs);if(!c)return {};
 if(!forms[form])throw Error("Forma della Bestia: scegli Morso, Artigli o Coda per questa Ira.");
 const s=beastState(a);
 return {bestia_barbaro_gioco:{...s,form,biteRound:null,furyHits:[],huntPending:c.level>=14?turnState(a).round:null,hunt:[]}};
}
export function beastWeapon(a,refs=[]){
 const form=beastForm(a,refs),c=beastBarbarian(a,refs);if(!form||!c)return null;
 return {id:"tf:beast-"+form,...forms[form],source:{edition:"2014"},category:"semplice_mischia",beastWeapon:form,magical:c.level>=6};
}
export function beastAdaptation(a,refs=[]){return beastBarbarian(a,refs)?.level>=6?beastState(a).adaptation:null;}
export function chooseBeastAdaptation(a,choice,refs=[]){
 const s=beastState(a);
 if(!(beastBarbarian(a,refs)?.level>=6)||!s.adaptationPending||!["swim","climb","jump"].includes(choice))throw Error("Anima Bestiale: scegli un adattamento dopo il riposo breve o lungo.");
 return {bestia_barbaro_gioco:{...s,adaptation:choice,adaptationPending:false}};
}
export function beastJump(a,{athleticsTotal}={},refs=[]){
 const s=beastState(a),n=int(athleticsTotal,0,99),round=turnState(a).round;
 if(beastAdaptation(a,refs)!=="jump"||n===null||s.lastJump?.round===round||classIncapacitated(a))throw Error("Anima Bestiale: salto potenziato una volta per turno; registra il totale effettivo della prova di Atletica.");
 return {bestia_barbaro_gioco:{...s,lastJump:{round,feet:n,meters:n*0.3}}};
}
const ownHit=r=>r?.beastWeapon&&r.outcome!=="miss"&&r.targetCreature!==false&&!(r.channel==="reaction"&&r.reactionOutside===true);
export function beastBiteHeal(a,{index,damage}={},refs=[]){
 const s=beastState(a),r=turnState(a).attacks?.[int(index,0,99)],hp=gameVitals(a),round=turnState(a).round,level=int(a.livello,1,20);
 if(beastForm(a,refs)!=="bite"||!ownHit(r)||r.beastWeapon!=="bite"||int(damage,1,9999)===null||hp.current===null||hp.current>=hp.max/2||s.biteRound===round||level===null)throw Error("Morso: una volta nel tuo turno, danno reale a una creatura mentre hai meno della metà dei PF massimi.");
 return {...changeVitals(a,"heal",2+Math.floor((level-1)/4),{sourceRefs:refs}),bestia_barbaro_gioco:{...s,biteRound:round}};
}
export function beastTailDefense(a,{target,distance,hit,visible,attackTotal,ac,die,natural}={},refs=[]){
 const s=beastState(a),d=int(die,1,8),n=int(natural,1,20),total=int(attackTotal,1,99),armor=int(ac,1,99);
 if(beastForm(a,refs)!=="tail"||classIncapacitated(a)||actionBlock(a,"reaction")||!text(target)||!meters(distance,3)||hit!==true||visible!==true||d===null||n===null||n===1||total===null||armor===null||n!==20&&total<armor)throw Error("Coda: reazione dopo colpo reale da creatura visibile entro 3 m, CA effettiva, d20 e d8 reali.");
 return {...consumeTurnAction(a,"reaction"),bestia_barbaro_gioco:{...s,lastTail:{target:target.trim(),die:d,ac:armor+d,hit:n===20||total>=armor+d}}};
}
export function beastInfo(a,id,refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
export function infectiousFury(a,{index,target,save,mode,dice=[],otherTarget="",reactionAvailable=false}={},refs=[]){
 const c=beastBarbarian(a,refs),s=beastState(a),i=int(index,0,99),r=turnState(a).attacks?.[i],info=beastInfo(a,"infectious-fury",refs),con=int(a.cos,1,30),level=int(a.livello,1,20),n=int(save,-30,99),key=turnState(a).round+":"+i;
 if(!c||!beastForm(a,refs)||classIncapacitated(a)||!info?.pool.available||!r?.beastWeapon||r.outcome==="miss"||r.targetCreature===false||!text(target)||s.furyHits.includes(key)||con===null||level===null||n===null||!["attack","psychic"].includes(mode))throw Error("Furia Contagiosa: colpo effettivo di arma naturale, utilizzo disponibile e TS Saggezza reale.");
 const dc=8+2+Math.floor((level-1)/4)+Math.floor((con-10)/2),success=n>=dc;
 if(!success&&mode==="psychic"&&(dice.length!==2||dice.some(v=>int(v,1,12)===null))||!success&&mode==="attack"&&(!text(otherTarget)||norm(otherTarget)===norm(target)||reactionAvailable!==true))throw Error("TS fallito: registra 2d12 reali oppure il bersaglio dell’attacco in mischia e la reazione disponibile della creatura.");
 return {...adjustClassPool(a,info.feature,1),bestia_barbaro_gioco:{...s,furyHits:[...s.furyHits,key],lastFury:{target:target.trim(),save:n,dc,success,...(!success&&mode==="psychic"?{damage:dice.reduce((x,v)=>x+Number(v),0),type:"psichico"}:!success?{forcedAttack:otherTarget.trim()}: {})}}};
}
export function callHunt(a,{targets}={},refs=[]){
 const c=beastBarbarian(a,refs),s=beastState(a),info=beastInfo(a,"call-hunt",refs),con=int(a.cos,1,30),limit=con===null?0:Math.max(1,Math.floor((con-10)/2));
 if(!c||!beastForm(a,refs)||s.huntPending!==turnState(a).round||!info?.pool.available||!Array.isArray(targets)||!targets.length||targets.length>limit||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(r=>!text(r.name)||!meters(r.distance,9)||r.willing!==true||r.otherCreature!==true||r.visible!==true))throw Error("Richiamo della Caccia: quando entri in Ira, altre creature consenzienti visibili entro 9 m, massimo modificatore di Costituzione.");
 return {...adjustClassPool(a,info.feature,1),pf_temporanei:String(Math.max(Number(a.pf_temporanei)||0,5*targets.length)),...clearVigorIfHigher(a,5*targets.length),bestia_barbaro_gioco:{...s,huntPending:null,hunt:targets.map(r=>({target:r.name.trim(),used:[]}))}};
}
export function huntDamage(a,{target,turnOwner,turnNumber,hit,die}={},refs=[]){
 const s=beastState(a),row=s.hunt.find(r=>norm(r.target)===norm(target)),t=int(turnNumber,1,999999),d=int(die,1,6),key=norm(turnOwner)+":"+t;
 if(!beastForm(a,refs)||!row||!text(turnOwner)||norm(turnOwner)!==norm(target)||t===null||d===null||hit!==true||row.used.includes(key)||row.used.length>=100)throw Error("Richiamo della Caccia: una volta per ciascun turno di quella creatura, colpo effettivo e d6 reale.");
 return {bestia_barbaro_gioco:{...s,hunt:s.hunt.map(r=>r===row?{...r,used:[...r.used,key]}:r),lastHunt:{target:row.target,damage:d}}};
}
export function elapseBeast(a,rounds,rest=false){
 if(a.bestia_barbaro_gioco==null)return {};const s=beastState(a);
 return {bestia_barbaro_gioco:{...s,huntPending:rounds>0?null:s.huntPending,furyHits:rounds>0?[]:s.furyHits,...(rest?{form:null,adaptationPending:true,hunt:[]}: {})}};
}
