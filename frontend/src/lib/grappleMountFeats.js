import {giantReach,giantSize} from "./giantBarbarian";
import {activeDrakeMount} from "./rangerCompanions";
import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classIncapacitated} from "./classFeatures";
import {resolveCheck} from "./checkRules";
import {activeEffects,addCondition} from "./characterLivingCards";
const keys={"lottatore da taverna":"tavern-brawler","tavern brawler":"tavern-brawler","lottatore":"grappler","grappler":"grappler","combattente in sella":"mounted-combatant","mounted combatant":"mounted-combatant"};
export const grappleTalentKey=name=>keys[norm(name)]??null;
export function grappleTalent(a,key,refs=[]){
 const rows=Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
 return gameRuleset(a,refs)==="2014"&&rows.some(r=>grappleTalentKey(typeof r==="string"?r:r?.nome??r?.name)===key)&&(key!=="grappler"||Number(a.for)>=13);
}
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const sizes=["tiny","small","medium","large","huge","gargantuan"];
const sz=v=>sizes.indexOf(({minuscola:"tiny",minuscolo:"tiny",piccola:"small",piccolo:"small",media:"medium",medio:"medium",grande:"large",enorme:"huge",mastodontica:"gargantuan",mastodontico:"gargantuan"})[norm(v)]??norm(v));
const PIN_ID="tf:grappler-pin";
export function grappleState(a){
 const s=a.prese_gioco;if(s==null)return {version:1,targets:[],last:null};
 if(s.version!==1||!Array.isArray(s.targets)||s.targets.length>10||s.targets.some(r=>!text(r.name)||typeof r.pinned!=="boolean")||new Set(s.targets.map(r=>norm(r.name))).size!==s.targets.length)throw Error("Registro prese non riconosciuto.");
 return s;
}
export function clearGrapples(a){
 if(a.prese_gioco==null)return {};
 const s=grappleState(a);return {prese_gioco:{...s,targets:[]}};
}
export function grapplerPinned(a){return grappleState(a).targets.some(r=>r.pinned);}
export function grapplerAdvantage(a,target,refs=[]){
 return !classIncapacitated(a)&&grappleTalent(a,"grappler",refs)&&text(target)&&grappleState(a).targets.some(r=>norm(r.name)===norm(target));
}
export function improvisedWeapon(a,refs=[]){
 return grappleTalent(a,"tavern-brawler",refs)?{id:"tf:improvised",name:"Arma improvvisata",source:{edition:"2014"},category:"semplice_mischia",damageDice:"1d4",damageType:"contundente",thrown:true,properties:"lancio",range:6,longRange:18,improvised:true}:null;
}
export function tavernGrappleOptions(a,refs=[]){
 if(!grappleTalent(a,"tavern-brawler",refs)||classIncapacitated(a)||actionBlock(a,"bonus"))return [];
 return (turnState(a).attacks??[]).flatMap((r,index)=>r.outcome!=="miss"&&r.targetCreature!==false&&!(r.channel==="reaction"&&r.reactionOutside)&&(r.weapon==="Colpo senz’armi"||r.improvisedWeapon)&&!r.tavernGrappled?[{...r,index}]:[]);
}
export function grappleContest(a,{target,distance,ownSize,targetSize,freeHand,roll,second="",externalMode="normal",targetTotal}={},refs=[],dynamic){
 const own=sz(giantSize(a,refs)??a.taglia??ownSize),other=sz(targetSize),n=int(targetTotal,-30,99);
 if(classIncapacitated(a)||!text(target)||!meters(distance,1.5+giantReach(a,refs))||own<0||other<0||other>own+1||freeHand!==true||n===null)throw Error("Presa: creatura entro la portata, massimo una taglia più grande, mano libera e prova contrapposta effettiva.");
 const result=resolveCheck(a,{kind:"skill",skill:"Atletica",roll,second,externalMode},refs,dynamic),success=result.total>n,targetName=target.trim();
 const s=grappleState(a);if(s.targets.some(r=>norm(r.name)===norm(targetName)))throw Error("La creatura è già afferrata.");const targets=s.targets.slice();if(success)targets.push({name:targetName,pinned:false});
 if(targets.length>10)throw Error("Troppe prese attive.");
 return {patch:{...result.patch,prese_gioco:{...s,targets,last:{target:targetName,total:result.total,targetTotal:n,success}}},success,target:targetName};
}
export function tavernGrapple(a,{index,target,...input}={},refs=[],dynamic){
 const hit=tavernGrappleOptions(a,refs).find(r=>r.index===int(index,0,99));
 if(!hit||hit.grappleFeatTarget&&norm(hit.grappleFeatTarget)!==norm(target))throw Error("Lottatore da Taverna: presa come azione bonus sulla creatura effettivamente colpita senz’armi o con arma improvvisata.");
 const result=grappleContest(a,{target,...input},refs,dynamic),turn=consumeTurnAction(a,"bonus");
 return {...result.patch,turno_gioco:{...turn.turno_gioco,attacks:turnState(a).attacks.map((r,i)=>i===hit.index?{...r,tavernGrappled:true}:r)}};
}
export function pinGrapple(a,{target,roll,second="",externalMode="normal",targetTotal}={},refs=[],dynamic){
 const s=grappleState(a),row=s.targets.find(r=>norm(r.name)===norm(target)),n=int(targetTotal,-30,99);
 if(!grappleTalent(a,"grappler",refs)||classIncapacitated(a)||!row||row.pinned||s.targets.some(r=>r.pinned)||actionBlock(a,"action")||n===null)throw Error("Lottatore: azione, creatura già afferrata e nuova prova contrapposta reale.");
 const check=resolveCheck(a,{kind:"skill",skill:"Atletica",roll,second,externalMode},refs,dynamic),success=check.total>n;
 const selfCondition=success?addCondition(a,{id:PIN_ID,name:"Trattenuto",mode:"manual",rounds:null,note:"Immobilizzazione con Lottatore",duration_label:"Finché dura la presa"}):{};
 return {...consumeTurnAction(a,"action"),...check.patch,...selfCondition,prese_gioco:{...s,targets:s.targets.map(r=>r===row?{...r,pinned:success}:r),last:{target:row.name,total:check.total,targetTotal:n,success,pin:true}}};
}
export function releaseGrapple(a,target){
 const s=grappleState(a),row=s.targets.find(r=>norm(r.name)===norm(target));if(!row)throw Error("Presa non più attiva.");
 return {prese_gioco:{...s,targets:s.targets.filter(r=>r!==row)},...(row.pinned?{effetti_attivi:activeEffects(a).filter(r=>r.id!==PIN_ID)}:{})};
}
export function mountState(a){
 const s=a.cavalcatura_talento_gioco;if(s==null)return {version:1,mount:activeDrakeMount(a),last:null};
 if(s.version!==1||s.mount!==null&&(!text(s.mount.name)||!sizes.includes(s.mount.size)))throw Error("Registro Combattente in Sella non riconosciuto.");
 const drake=activeDrakeMount(a);return drake?{...s,mount:drake}:s;
}
export function mountedChoice(a,{name,size,mounted}={},refs=[]){
 if(activeDrakeMount(a,refs))throw Error("Gestisci la cavalcatura effettiva nel pannello Guardiano dei Draghi.");
 if(!grappleTalent(a,"mounted-combatant",refs)||typeof mounted!=="boolean"||mounted&&(!text(name)||!sizes.includes(size)))throw Error("Registra la cavalcatura effettiva e la taglia quando sei in sella.");
 return {cavalcatura_talento_gioco:{...mountState(a),mount:mounted?{name:name.trim(),size}:null}};
}
export function mountedAdvantage(a,{mode,targetSize,unmounted}={},refs=[]){
 const mount=mountState(a).mount;
 return Boolean(grappleTalent(a,"mounted-combatant",refs)&&mount&&mode==="melee"&&unmounted===true&&sz(targetSize)>=0&&sz(targetSize)<sz(mount.size));
}
export function mountedRedirect(a,{attacker,attackAgainstMount}={},refs=[]){
 const s=mountState(a);
 if(!grappleTalent(a,"mounted-combatant",refs)||!s.mount||!text(attacker)||attackAgainstMount!==true)throw Error("Combattente in Sella: un attacco effettivo diretto alla cavalcatura mentre sei in sella.");
 return {cavalcatura_talento_gioco:{...s,last:{kind:"redirect",attacker:attacker.trim(),target:"te stesso"}}};
}
export function mountedEvasion(a,{damage,success,dexterityHalf}={},refs=[]){
 const s=mountState(a),n=int(damage,0,9999);
 if(!grappleTalent(a,"mounted-combatant",refs)||!s.mount||n===null||typeof success!=="boolean"||dexterityHalf!==true)throw Error("Registra un effetto effettivo sulla cavalcatura, TS Destrezza che normalmente dimezza il danno.");
 return {cavalcatura_talento_gioco:{...s,last:{kind:"evasion",target:s.mount.name,damage:success?0:Math.floor(n/2)}}};
}
