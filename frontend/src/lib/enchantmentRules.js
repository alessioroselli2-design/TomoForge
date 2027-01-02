import {gameClassContexts,classSpellcasting,classIncapacitated} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const int=(v,min,max)=>/^[+-]?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,gazeUsed:[],charmBlocked:[],active:[],last:null});
const patch=s=>({ammaliamento_gioco:s});
export function enchanter(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di ammaliamento","school of enchantment","enchantment"].includes(c.sub))??null;
}
export function enchantmentState(a={}){
 const s=a.ammaliamento_gioco;
 if(s==null)return empty();
 const list=x=>Array.isArray(x)&&x.length<=200&&x.every(validName)&&new Set(x.map(norm)).size===x.length;
 if(s.version!==1||!list(s.gazeUsed)||!list(s.charmBlocked)||!Array.isArray(s.active)||s.active.length>20||new Set(s.active.map(r=>norm(r?.name))).size!==s.active.length||s.active.some(r=>!r||!validName(r.name)||!Number.isInteger(r.expiresRound)||r.expiresRound<1||r.expiresRound>999999||!s.gazeUsed.some(n=>norm(n)===norm(r.name)))||s.last!==null&&(!validName(s.last?.target)||!["gaze","charm"].includes(s.last.kind)||!["success","failure","immune"].includes(s.last.result)||!Number.isInteger(s.last.dc)||s.last.dc<1||s.last.dc>40||s.last.total!==null&&(!Number.isInteger(s.last.total)||s.last.total<-30||s.last.total>80)||s.last.redirect!==undefined&&!validName(s.last.redirect)))throw Error("Registro dei privilegi di Ammaliamento non riconosciuto.");
 return s;
}
export function enchantmentInfo(a,refs=[]){
 const c=enchanter(a,refs);if(!c)return null;
 return {level:c.level,dc:classSpellcasting(a,refs).find(c=>c.id==="wizard")?.dc,state:enchantmentState(a),action:classIncapacitated(a)?"Personaggio incapacitato.":actionBlock(a,"action"),reaction:classIncapacitated(a)?"Personaggio incapacitato.":actionBlock(a,"reaction")};
}
function addName(rows,name){
 if(rows.some(n=>norm(n)===norm(name)))return rows;
 if(rows.length>=200)throw Error("Registro dei bersagli pieno.");
 return [...rows,name];
}
function actualSave(input,dc){
 const mode=input.mode??"normal",reported=input.reported??"",raw=String(input.roll??"").trim();
 if(!["normal","advantage","disadvantage"].includes(mode)||reported&&!["success","failure","immune"].includes(reported))throw Error("Modalità del tiro salvezza non valida.");
 if(reported==="immune"){if(raw)throw Error("La creatura immune non richiede un tiro salvezza.");return {success:false,immune:true,total:null};}
 if(!raw){if(!reported)throw Error("Indica il tiro salvezza effettivo comunicato dal Master, o i risultati dei d20.");return {success:reported==="success",total:null};}
 const first=int(input.roll,1,20),second=int(input.second,1,20),modifier=int(input.modifier,-30,60);
 if(first===null||mode!=="normal"&&second===null||modifier===null)throw Error("Inserisci i d20 effettivi e il modificatore totale di Saggezza della creatura.");
 const roll=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first,total=roll+modifier;
 if(reported&&reported!==(total>=dc?"success":"failure"))throw Error("Esito dichiarato e totale del tiro non coincidono.");
 return {total,success:total>=dc};
}
export function hypnoticGaze(a,input={},refs=[]){
 const info=enchantmentInfo(a,refs),target=String(input.target??"").trim();
 if(!info||info.action||!Number.isInteger(info.dc))throw Error(info?.action||"Sguardo Ipnotico richiede un Mago Ammaliatore con CD valida.");
 if(!validName(target)||input.visible!==true||input.senses!==true||!distance(input.distance,1.5))throw Error("Scegli una creatura visibile entro 1,5 m, che possa vederti o sentirti.");
 const s=info.state;if(s.gazeUsed.some(n=>norm(n)===norm(target)))throw Error("Sguardo Ipnotico è già stato usato su questa creatura dopo l’ultimo riposo lungo.");
 const save=actualSave(input,info.dc),round=turnState(a).round;
 if(!save.success&&!save.immune&&(s.active.length>=20||round>=999999))throw Error("Limite degli effetti attivi raggiunto.");
 const last={kind:"gaze",target,dc:info.dc,result:save.immune?"immune":save.success?"success":"failure",total:save.total};
 const next={...s,gazeUsed:save.immune?s.gazeUsed:addName(s.gazeUsed,target),active:save.success||save.immune?s.active:[...s.active,{name:target,expiresRound:round+1}],last};
 return {...save,patch:{...consumeTurnAction(a,"action"),...patch(next)}};
}
export function maintainHypnoticGaze(a,target,input={},refs=[]){
 const info=enchantmentInfo(a,refs),r=info?.state.active.find(r=>norm(r.name)===norm(target)),round=turnState(a).round;
 if(!r||!info||info.action||r.expiresRound!==round||round>=999999)throw Error(info?.action||"Prolunga lo Sguardo Ipnotico nel tuo turno successivo, prima che termini.");
 if(!distance(input.distance,1.5)||input.senses!==true||input.damaged!==false)throw Error("Lo Sguardo richiede distanza entro 1,5 m, vista o udito e nessun danno subito dal bersaglio.");
 return {...consumeTurnAction(a,"action"),...patch({...info.state,active:info.state.active.map(x=>x===r?{...x,expiresRound:round+1}:x)})};
}
export function endHypnoticGaze(a,target,reason){
 const s=enchantmentState(a);
 if(!["distance","senses","damage"].includes(reason)||!s.active.some(r=>norm(r.name)===norm(target)))throw Error("Indica perché l’effetto reale termina.");
 return patch({...s,active:s.active.filter(r=>norm(r.name)!==norm(target))});
}
export function elapseEnchantment(a,nextRound){
 if(a.ammaliamento_gioco==null)return {};
 const s=enchantmentState(a),active=s.active.filter(r=>r.expiresRound>=nextRound);
 return active.length===s.active.length?{}:patch({...s,active});
}
export function restEnchantment(a,rest){
 if(a.ammaliamento_gioco==null)return {};
 const s=enchantmentState(a);
 return patch(rest==="lungo"?empty():{...s,active:[]});
}
export function instinctiveCharm(a,input={},refs=[]){
 const info=enchantmentInfo(a,refs),target=String(input.target??"").trim(),redirect=String(input.redirect??"").trim();
 if(!info||info.level<6||info.reaction||!Number.isInteger(info.dc))throw Error(info?.reaction||"Fascino Istintivo richiede almeno 6 livelli da Mago Ammaliatore.");
 if(!validName(target)||!validName(redirect)||norm(target)===norm(redirect)||input.visible!==true||input.beforeResult!==true||input.inAttackRange!==true||!distance(input.distance,9))throw Error("Serve un attacco reale contro di te, prima dell’esito, da un attaccante visibile entro 9 m e una diversa creatura raggiungibile più vicina all’attaccante.");
 const s=info.state;
 if(s.charmBlocked.some(n=>norm(n)===norm(target)))throw Error("Questa creatura ha già superato il TS di Fascino Istintivo dopo l’ultimo riposo lungo.");
 const save=actualSave(input,info.dc),last={kind:"charm",target,dc:info.dc,result:save.immune?"immune":save.success?"success":"failure",total:save.total,...(!save.success&&!save.immune?{redirect}:{})};
 return {...save,redirect:save.success||save.immune?null:redirect,patch:{...consumeTurnAction(a,"reaction"),...patch({...s,charmBlocked:save.success?addName(s.charmBlocked,target):s.charmBlocked,last})}};
}
