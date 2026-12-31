import {conjurer,conjurationCastReference} from "./conjurationRules";
import {normalizeRuleName as norm} from "./transformationState";

const profiles={
 "evoca animali":{key:"animals",level:3,type:"bestia",lifetime:"ordinary"},
 "conjure animals":{key:"animals",level:3,type:"bestia",lifetime:"ordinary"},
 "evoca creature boschive":{key:"woodland",level:4,type:"folletto",lifetime:"ordinary"},
 "conjure woodland beings":{key:"woodland",level:4,type:"folletto",lifetime:"ordinary"},
 "evoca elementali minori":{key:"minor-elementals",level:4,type:"elementale",lifetime:"ordinary"},
 "conjure minor elementals":{key:"minor-elementals",level:4,type:"elementale",lifetime:"ordinary"},
 "evoca elementale":{key:"elemental",level:5,type:"elementale",lifetime:"linger"},
 "conjure elemental":{key:"elemental",level:5,type:"elementale",lifetime:"linger"},
 "evoca folletto":{key:"fey",level:6,type:"folletto o spirito fatato",lifetime:"linger"},
 "conjure fey":{key:"fey",level:6,type:"folletto o spirito fatato",lifetime:"linger"},
 "evoca celestiale":{key:"celestial",level:7,type:"celestiale",lifetime:"ordinary"},
 "conjure celestial":{key:"celestial",level:7,type:"celestiale",lifetime:"ordinary"},
 "evoca demone maggiore":{key:"greater-demon",level:4,type:"demone",lifetime:"demon"},
 "summon greater demon":{key:"greater-demon",level:4,type:"demone",lifetime:"demon"},
 "evoca demoni minori":{key:"lesser-demons",level:3,type:"demone",lifetime:"ordinary"},
 "summon lesser demons":{key:"lesser-demons",level:3,type:"demone",lifetime:"ordinary"},
 "richiamo infernale":{key:"infernal",level:5,type:"diavolo",lifetime:"infernal"},
 "infernal calling":{key:"infernal",level:5,type:"diavolo",lifetime:"infernal"},
 "alleato planare":{key:"planar-ally",level:6,type:"creatura planare",lifetime:"persistent"},
 "planar ally":{key:"planar-ally",level:6,type:"creatura planare",lifetime:"persistent"},
 "trova famiglio":{key:"familiar",level:1,type:"famiglio",lifetime:"persistent"},
 "find familiar":{key:"familiar",level:1,type:"famiglio",lifetime:"persistent"},
 "trova cavalcatura":{key:"steed",level:2,type:"cavalcatura",lifetime:"persistent"},
 "find steed":{key:"steed",level:2,type:"cavalcatura",lifetime:"persistent"},
 "trova cavalcatura superiore":{key:"greater-steed",level:4,type:"cavalcatura superiore",lifetime:"persistent"},
 "find greater steed":{key:"greater-steed",level:4,type:"cavalcatura superiore",lifetime:"persistent"}
};
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const crValue=v=>{const x=String(v??"").trim().replace(",",".");if(["1/8","1/4","1/2"].includes(x))return {"1/8":0.125,"1/4":0.25,"1/2":0.5}[x];return int(x,0,30);};
const patch=rows=>({evocazioni_perduranti_gioco:{version:1,rows}});
const profileByKey=new Map(Object.values(profiles).map(p=>[p.key,p]));
const maxClock=5256000;

export function durableSummonPlan(a,card,slotLevel,options={}){
 const c=conjurer(a,options.sourceRefs),ref=conjurationCastReference(card,options.catalog),p=profiles[norm(card?.name)];
 if(!c||c.level<14||!ref||!p||ref.level!==p.level||!Number.isInteger(slotLevel)||slotLevel<p.level||slotLevel>9)return null;
 let groups=[],rollRequired=false;
 const multiply=slotLevel===5&&p.key==="animals"?2:slotLevel===7&&p.key==="animals"?3:slotLevel===9&&p.key==="animals"?4:p.key!=="animals"&&slotLevel===6?2:p.key!=="animals"&&slotLevel===8?3:1;
 if(["animals","woodland","minor-elementals"].includes(p.key))groups=[{count:multiply,maxCR:2},{count:2*multiply,maxCR:1},{count:4*multiply,maxCR:0.5},{count:8*multiply,maxCR:0.25}];
 else if(p.key==="lesser-demons"){rollRequired=true;groups=[{count:2*multiply,maxCR:1,roll:[1,2]},{count:4*multiply,maxCR:0.5,roll:[3,4]},{count:8*multiply,maxCR:0.25,roll:[5,6]}];}
 else if(["elemental","fey","greater-demon","infernal"].includes(p.key))groups=[{count:1,maxCR:(p.key==="greater-demon"?5:p.key==="infernal"?6:p.level)+slotLevel-p.level}];
 else if(p.key==="celestial")groups=[{count:1,maxCR:slotLevel===9?5:4}];
 else groups=[{count:1,maxCR:null}];
 return {...p,groups,rollRequired,slotLevel,spell:card.name};
}
export function durableSummonState(a={}){
 const s=a.evocazioni_perduranti_gioco;
 if(s==null)return {version:1,rows:[]};
 if(s.version!==1||!Array.isArray(s.rows)||s.rows.length>150||new Set(s.rows.map(r=>norm(r?.name))).size!==s.rows.length||s.rows.some(r=>!r||!validName(r.name)||!validName(r.spell)||!profileByKey.has(r.key)||profileByKey.get(r.key)?.lifetime!==r.lifetime||(r.lingerRecorded!==undefined&&typeof r.lingerRecorded!=="boolean")||typeof r.castId!=="string"||!r.castId||r.castId.length>160||!Number.isInteger(r.slotLevel)||r.slotLevel<profileByKey.get(r.key)?.level||r.slotLevel>9||r.cr!==null&&(!Number.isFinite(r.cr)||r.cr<0||r.cr>30)||!Number.isInteger(r.temp)||r.temp<0||r.temp>9999||!["durable","other"].includes(r.tempOrigin)||r.tempOrigin==="durable"&&r.temp>30||r.remaining!==null&&(!Number.isInteger(r.remaining)||r.remaining<0||r.remaining>maxClock)||r.lifetime==="persistent"&&r.remaining!==null||r.lifetime!=="persistent"&&r.remaining===null||r.maxHP!==null&&(!Number.isInteger(r.maxHP)||r.maxHP<1||r.maxHP>9999)||r.maxHP===null&&r.hp!==null||r.maxHP!==null&&(!Number.isInteger(r.hp)||r.hp<0||r.hp>r.maxHP)||!["active","ended"].includes(r.status)||r.lastDamage!==null&&(!Number.isInteger(r.lastDamage?.absorbed)||!Number.isInteger(r.lastDamage?.remainder)||r.lastDamage.absorbed<0||r.lastDamage.remainder<0||r.lastDamage.absorbed+r.lastDamage.remainder>9999)))throw Error("Registro Evocazioni Perduranti non riconosciuto.");
 return s;
}
export function summonStatus(a,r){
 if(r.status==="ended"||r.hp===0||r.remaining===0)return "ended";
 if(r.lifetime==="persistent")return "active";
 const effect=(a.effetti_attivi??[]).find(e=>e.id===r.castId);
 if(effect)return "active";
 return r.lifetime==="ordinary"?"ended":"verify";
}
// Store only actual named appearing creatures; uncertain post-concentration
// existence remains explicitly unresolved rather than inventing control.
export function resolveDurableSummons(a,card,slotLevel,rules,options={}){
 const plan=durableSummonPlan(a,card,slotLevel,options),input=options.durableSummons;
 if(!input){if(plan)throw Error("Registra le creature effettivamente evocate da questo lancio.");return null;}
 if(!plan)throw Error("Evocazioni Perduranti richiede un incantesimo di Evocazione verificato che evoca o crea creature.");
 if(input.mode==="none")return null;
 if(input.mode==="existing"&&plan.lifetime==="persistent"&&plan.key!=="planar-ally")return null;
 const s=durableSummonState(a),roll=int(input.roll,1,6),group=plan.rollRequired?plan.groups.find(g=>g.roll.includes(roll)):plan.groups.length>1&&(input.group===undefined||input.group==="")?null:plan.groups[Number(input.group??0)];
 if(!group||input.mode!=="new")throw Error("Scegli il numero di creature secondo l’effettivo risultato del lancio.");
 const rows=input.rows,maxCR=group.maxCR===null?null:group.maxCR+(plan.key==="infernal"&&input.talisman===true?1:0);
 if(!Array.isArray(rows)||!rows.length||rows.length>group.count||rows.some(r=>!validName(r?.name)||maxCR!==null&&(crValue(r.cr)===null||crValue(r.cr)>maxCR)||r.hp!==undefined&&r.hp!==""&&int(r.hp,1,9999)===null)||new Set(rows.map(r=>norm(r.name))).size!==rows.length)throw Error("Indica creature distinte realmente evocate, con GS consentito e PF base effettivi se noti.");
 const id=String(options.id??"preview");
 if(!id||id.length>160||plan.lifetime!=="persistent"&&(rules?.mode!=="rounds"||!Number.isInteger(rules.rounds)||rules.rounds<1||rules.rounds>maxClock))throw Error("Durata o identità del lancio non riconosciuta.");
 const active=s.rows.filter(r=>summonStatus(a,r)!=="ended");
 if(rows.some(r=>active.some(old=>norm(old.name)===norm(r.name)))||s.rows.length+rows.length>150)throw Error("Usa nomi distinti per creature nuove; termina prima le creature non più presenti.");
 if(plan.lifetime==="persistent"&&plan.key!=="planar-ally"&&active.some(r=>r.lifetime==="persistent"&&(plan.key==="familiar"?r.key==="familiar":["steed","greater-steed"].includes(r.key))))throw Error("Esiste già un famiglio o una cavalcatura registrata: non può essere duplicata.");
 const incoming=rows.map(r=>{const hp=int(r.hp,1,9999);return {name:r.name.trim(),spell:card.name,key:plan.key,lifetime:plan.lifetime,castId:id,slotLevel,cr:group.maxCR===null?null:crValue(r.cr),remaining:plan.lifetime==="persistent"?null:rules.rounds,temp:30,tempOrigin:"durable",maxHP:hp,hp,status:"active",lastDamage:null};});
 const keys=new Set(incoming.map(r=>norm(r.name)));
 return patch([...s.rows.filter(r=>!keys.has(norm(r.name))),...incoming]);
}
export function elapseDurableSummons(a,rounds,rest=""){
 if(a.evocazioni_perduranti_gioco==null)return {};
 if(!Number.isInteger(rounds)||rounds<0)throw Error("Tempo non valido.");
 const s=durableSummonState(a);
 return patch(s.rows.map(r=>({...r,remaining:r.remaining===null?null:Math.max(0,r.remaining-rounds),temp:rest==="lungo"?0:r.temp})));
}
export function summonDamage(a,name,amount){
 const s=durableSummonState(a),r=s.rows.find(r=>norm(r.name)===norm(name)),n=int(amount,1,9999);
 if(!r||summonStatus(a,r)==="ended"||n===null)throw Error("Indica una creatura realmente presente e il danno effettivo dopo immunità, resistenze o vulnerabilità.");
 const absorbed=Math.min(r.temp,n),remainder=n-absorbed,hp=r.hp===null?null:Math.max(0,r.hp-remainder);
 return {absorbed,remainder,patch:patch(s.rows.map(x=>x===r?{...r,temp:r.temp-absorbed,hp,lastDamage:{absorbed,remainder},status:hp===0?"ended":r.status}:x))};
}
export function summonTemporary(a,name,amount){
 const s=durableSummonState(a),r=s.rows.find(r=>norm(r.name)===norm(name)),n=int(amount,0,9999);
 if(!r||summonStatus(a,r)==="ended"||n===null)throw Error("Indica i PF temporanei sostitutivi effettivamente scelti dalla creatura.");
 return patch(s.rows.map(x=>x===r?{...r,temp:n,tempOrigin:"other"}:x));
}
export function recordDemonLinger(a,name,rounds){
 const s=durableSummonState(a),r=s.rows.find(r=>norm(r.name)===norm(name)),n=int(rounds,1,6);
 if(!r||r.lifetime!=="demon"||r.lingerRecorded||summonStatus(a,r)!=="verify"||n===null)throw Error("Registra una sola volta il d6 effettivo del demone non controllato dopo aver interrotto la concentrazione.");
 return patch(s.rows.map(x=>x===r?{...r,remaining:n,lingerRecorded:true}:x));
}
export function recordInfernalLinger(a,name,dice){
 const s=durableSummonState(a),r=s.rows.find(r=>norm(r.name)===norm(name));
 if(!r||r.lifetime!=="infernal"||r.lingerRecorded||summonStatus(a,r)!=="verify"||!Array.isArray(dice)||dice.length!==3||dice.some(v=>int(v,1,6)===null))throw Error("Registra una sola volta i 3d6 reali per il diavolo divenuto immune ai comandi e rimasto dopo la concentrazione.");
 return patch(s.rows.map(x=>x===r?{...r,remaining:dice.reduce((n,v)=>n+Number(v),0)*10,lingerRecorded:true}:x));
}
export function endDurableSummon(a,name){
 const s=durableSummonState(a),r=s.rows.find(r=>norm(r.name)===norm(name));
 if(!r)throw Error("Creatura evocata non registrata.");
 return patch(s.rows.filter(x=>x!==r));
}
