import {exhaustionLevelPatch} from "./exhaustionRules";
import {gameClassContexts,classIncapacitated,classSpellcasting,classIncapacityPatch} from "./classFeatures";
import {turnState,consumeTurnAction,actionBlock} from "./turnActions";
// Explorer's Guide to Wildemount, printed pp.184–185. Use the actual
// creature, roll, modifiers and DC at the table, never an estimated outcome.
const integer=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const distance=(v,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
const name=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export const chronurgy=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["magia della cronurgia","chronurgy magic"].includes(c.sub))??null;
export function chronurgyState(a){
 const s=a.cronurgia_gioco;if(s==null)return {version:1,shiftUsed:0,stasisUsed:0,stasis:[],fatigue:0,beadUsed:false,bead:null};
 if(s.version!==1||!Number.isInteger(s.shiftUsed)||s.shiftUsed<0||s.shiftUsed>2||!Number.isInteger(s.stasisUsed)||s.stasisUsed<0||s.stasisUsed>10||!Array.isArray(s.stasis)||s.stasis.length>10||s.stasis.some(r=>!name(r.target)||!Number.isInteger(r.until)||r.until<1||r.until>999999)||new Set(s.stasis.map(r=>r.target.toLowerCase())).size!==s.stasis.length||!Number.isInteger(s.fatigue)||s.fatigue<0||s.fatigue>6||typeof s.beadUsed!=="boolean"||s.bead!=null&&(!name(s.bead.name)||typeof s.bead.id!=="string"||!s.bead.id||integer(s.bead.slot,1,4)===null||integer(s.bead.level,1,s.bead.slot)===null||integer(s.bead.remaining,1,600)===null||integer(s.bead.dc,1,30)===null||integer(s.bead.attack,-5,20)===null))throw Error("Registro Cronurgia non riconosciuto.");
 return s;
}
export function chronurgyInfo(a,refs=[]){
 const c=chronurgy(a,refs),cast=classSpellcasting(a,refs).find(x=>x.id==="wizard"),int=integer(a.int,1,30);if(!c||!cast||int===null)return null;
 const mod=Math.floor((int-10)/2),s=chronurgyState(a),maximum=Math.max(1,mod);
 return {level:c.level,mod,dc:cast.dc,attack:cast.attack,state:s,shiftAvailable:2-s.shiftUsed,maximum,stasisAvailable:Math.max(0,maximum-s.stasisUsed)};
}
export const temporalAwareness=(a,refs=[])=>chronurgyInfo(a,refs)?.mod??0;
const patch=s=>({cronurgia_gioco:s});
const rollKind=k=>["attack","ability","save"].includes(k);
const hit=(kind,roll,bonus,dc)=>kind==="attack"?roll===20||roll!==1&&roll+bonus>=dc:roll+bonus>=dc;
export function chronalShiftAvailable(a,refs=[]){return Boolean(chronurgyInfo(a,refs)?.shiftAvailable&&!classIncapacitated(a)&&!actionBlock(a,"reaction"));}
export function convergentAvailable(a,refs=[]){const p=chronurgyInfo(a,refs);return Boolean(p?.level>=14&&!classIncapacitated(a)&&!actionBlock(a,"reaction")&&integer(a.indebolimento??a.livello_indebolimento??0,0,5)!==null);}
export function chronalShift(a,{kind,target,self,visible,dist,original,reroll,bonus,dc,afterOutcome}={},refs=[]){
 const p=chronurgyInfo(a,refs),x=integer(original,1,20),y=integer(reroll,1,20),b=integer(bonus,-30,99),d=integer(dc,1,99);
 if(!chronalShiftAvailable(a,refs)||!rollKind(kind)||typeof self!=="boolean"||!self&&(!name(target)||visible!==true||distance(dist,9)===null)||x===null||y===null||b===null||d===null||afterOutcome!==true)throw Error("Deviazione Cronale: dopo l’esito di un tiro effettivo, su di te o creatura visibile entro 9 m, usa il nuovo d20.");
 const result={kind,target:self?"Te stesso":target.trim(),original:x,reroll:y,bonus:b,dc:d,previous:hit(kind,x,b,d)?"success":"failure",outcome:hit(kind,y,b,d)?"success":"failure",total:y+b};
 return {result,patch:{...consumeTurnAction(a,"reaction"),...patch({...p.state,shiftUsed:p.state.shiftUsed+1,lastShift:result})}};
}
export function convergentFuture(a,{kind,target,self,visible,dist,original,bonus,dc,choice}={},refs=[]){
 const p=chronurgyInfo(a,refs),x=integer(original,1,20),b=integer(bonus,-30,99),d=integer(dc,1,99);
 if(!convergentAvailable(a,refs)||!rollKind(kind)||typeof self!=="boolean"||!self&&(!name(target)||visible!==true||distance(dist,18)===null)||x===null||b===null||d===null||!["success","failure"].includes(choice))throw Error("Futuro Convergente: tiro reale tuo o di creatura visibile entro 18 m, reazione e un livello di indebolimento.");
 // Limit this numerical automation to achievable outcomes on an actual d20,
 // including the automatic miss/hit on natural 1/20 for attack rolls.
 const success=Array.from({length:20},(_,i)=>i+1).find(n=>hit(kind,n,b,d));
 const replacement=choice==="success"?success:success===undefined?20:success-1;
 if(replacement===undefined||replacement<1||replacement>20||hit(kind,replacement,b,d)!==(choice==="success"))throw Error("La soglia è fuori dal d20: risolvi questa eccezione al tavolo.");
 const fatigue=integer(a.indebolimento??a.livello_indebolimento??0,0,5)+1,result={kind,target:self?"Te stesso":target.trim(),original:x,die:replacement,bonus:b,dc:d,total:replacement+b,outcome:choice};
 let out={...consumeTurnAction(a,"reaction"),...exhaustionLevelPatch(a,fatigue,refs),...patch({...p.state,fatigue:p.state.fatigue+1,lastConvergence:result})};
 if(fatigue===6){Object.assign(out,classIncapacityPatch({...a,...out}),{pf_attuali:"0",pf_temporanei:"0",effetti_attivi:(a.effetti_attivi??[]).filter(r=>!r.concentration),prove_concentrazione:[],trasformazione_attiva:null,tiri_salvezza_morte:{version:1,status:"dead",successes:0,failures:3,lastRound:turnState(a).round,cause:"instant"}});}
 return {result,patch:out};
}
export function momentaryStasis(a,{target,size,dist,visible,saveTotal}={},refs=[]){
 const p=chronurgyInfo(a,refs),save=integer(saveTotal,-20,99);
 if(!p||p.level<6||!p.stasisAvailable||classIncapacitated(a)||!name(target)||!["tiny","small","medium","large"].includes(size)||distance(dist,18)===null||visible!==true||save===null||p.state.stasis.some(r=>r.target.toLowerCase()===target.trim().toLowerCase()))throw Error("Stasi Momentanea: creatura Grande o inferiore visibile entro 18 m, TS Costituzione e utilizzo disponibile.");
 const round=turnState(a).round;if(round>=999998)throw Error("Limite turni.");
 const success=save>=p.dc,event={target:target.trim(),dc:p.dc,save,success,until:round+1};
 return {...consumeTurnAction(a,"action"),...patch({...p.state,stasisUsed:p.state.stasisUsed+1,lastStasis:event,stasis:success?p.state.stasis:[...p.state.stasis,{target:event.target,until:event.until}]})};
}
export function damageStasis(a,target,amount,refs=[]){
 const p=chronurgyInfo(a,refs),r=p?.state.stasis.find(r=>r.target===target);if(!r||integer(amount,1,9999)===null)throw Error("Stasi attiva e danno effettivo richiesti.");
 return patch({...p.state,stasis:p.state.stasis.filter(x=>x!==r)});
}
// The bead contains the slot and the original caster's actual DC/attack;
// no spell resolves when stored. Release/destruction are separate events.
export function storeChronurgyBead(a,{id,spell,level,slot,dc,attack},refs=[]){
 const p=chronurgyInfo(a,refs);if(!p||p.level<10||p.state.beadUsed||p.state.bead||typeof id!=="string"||!id||!name(spell)||integer(level,1,4)===null||integer(slot,level,4)===null||integer(dc,1,30)===null||integer(attack,-5,20)===null)throw Error("Sospensione Arcana: incantesimo reale tramite slot fino al 4° livello.");
 return patch({...p.state,beadUsed:true,bead:{id,name:spell.trim(),level,slot,dc,attack,remaining:600}});
}
export function releaseChronurgyBead(a,{holder,self,held,action,damage,destroyed}={},refs=[]){
 const p=chronurgyInfo(a,refs),b=p?.state.bead;if(!b)throw Error("Nessuna perla presente.");
 if(destroyed===true){if(damage!==undefined&&integer(damage,1,9999)===null)throw Error("Danno effettivo alla perla richiesto.");return patch({...p.state,bead:null,lastBead:{kind:"destroyed",spell:b.name}});}
 if(typeof self!=="boolean"||!self&&!name(holder)||held!==true||action!==true)throw Error("La creatura che impugna la perla deve usare la propria azione.");
 const caster=self?"Te stesso":holder.trim();
 return {...(self?consumeTurnAction(a,"action"):{}),...patch({...p.state,bead:null,lastBead:{kind:"released",spell:b.name,slot:b.slot,dc:b.dc,attack:b.attack,caster}})};
}
export function elapseChronurgy(a,rounds=1){
 if(a.cronurgia_gioco==null)return {};const s=chronurgyState(a),next=turnState(a).round+rounds;
 return patch({...s,stasis:s.stasis.filter(r=>r.until>=next),bead:s.bead&&s.bead.remaining>rounds?{...s.bead,remaining:s.bead.remaining-rounds}:null});
}
export function restChronurgy(a,rest,foodAndWater){
 if(a.cronurgia_gioco==null)return {};const s=chronurgyState(a);
 return patch({...s,stasis:[],bead:null,beadUsed:false,...(rest==="lungo"?{shiftUsed:0,stasisUsed:0,fatigue:Math.max(0,s.fatigue-(foodAndWater===true?1:0))}:{})});
}
