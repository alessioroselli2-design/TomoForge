import {spendPortent} from "./portent";
import {assassinAttackFacts} from "./assassinRules";
import {activeWildForm,wildOptions} from "./wildShapeRules";
import {gameClassContexts,classIncapacitated,classState,sustainRage} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {attackLedger} from "./combatActions";
import {normalizeRuleName as norm} from "./transformationState";
import {gameNumber} from "./characterPlay";
const types=["contundente","perforante","tagliente","fuoco","freddo","acido","fulmine","tuono","veleno","necrotico","radioso","psichico","forza"];
const immune=["contundente","veleno","psichico"];
const integer=(v,min,max)=>/^[+-]?\d+$/.test(String(v??"").trim())&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
const profileOk=p=>p?.kind==="web"&&p.id==="web"&&p.name==="Ragnatela"&&p.attackBonus===5&&p.range===9&&p.longRange===18&&p.rechargeMin===5&&p.escapeDC===12&&p.objectAc===10&&p.objectHp===5&&JSON.stringify(p.immunity)===JSON.stringify(immune)&&JSON.stringify(p.vulnerability)===JSON.stringify(["fuoco"]);
const distance=v=>/^\d+(?:[.,]\d+)?$/.test(String(v??"").trim())?Number(String(v).replace(",",".")):null;
export function isGiantSpider(a){const wild=activeWildForm(a);return norm(wild?.name)==="ragno gigante"&&norm(wild?.form.name)==="ragno gigante";}
export function actualWebs(a){
 const rows=a.ragnatele_forma??[];
 if(!Array.isArray(rows)||rows.length>25||new Set(rows.map(r=>r?.id)).size!==rows.length||rows.some(r=>!r||typeof r.id!=="string"||!r.id||r.id.length>160||typeof r.target!=="string"||!r.target.trim()||r.target.length>100||!Number.isInteger(r.hp)||r.hp<1||r.hp>5||!Number.isInteger(r.round)||r.round<1||r.round>999999))throw Error("Ragnatele salvate non riconosciute.");
 return rows;
}
export function wildWebPlan(a,refs=[],catalog=null){
 const wild=activeWildForm(a),ctx=gameClassContexts(a,refs).find(c=>c.id==="druid"&&c.edition==="2014");
 if(!wild||!ctx||!isGiantSpider(a))return null;
 let profile=wild.form.specialProfiles?.find(profileOk);
 if(!profile&&catalog){try{const fresh=wildOptions(ctx,catalog).find(r=>r.id===wild.form.id&&r.name===wild.form.name&&JSON.stringify(r.actions??[])===JSON.stringify(wild.form.actions??[]));profile=fresh?.specialProfiles?.find(profileOk);}catch{}}
 if(!profile)return null;
 const turn=turnState(a),r=wild.specialRecharge?.web;
 if(r!==undefined&&(!r||!Number.isInteger(r.lastRound)||r.lastRound<1||r.lastRound>turn.round||typeof r.ready!=="boolean"))throw Error("Ricarica della ragnatela non riconosciuta.");
 const ready=r?.ready??true;
 return {profile,ready,canRecharge:!ready&&r.lastRound<turn.round&&!turn.action&&!turn.bonus&&!turn.reaction&&!classIncapacitated(a),blocked:classIncapacitated(a)?"Personaggio incapacitato.":actionBlock(a,"action")};
}
function rechargePatch(a,next){
 const state=classState(a),wild=state.active.wild;
 return {privilegi_classe_gioco:{...state,active:{...state.active,wild:{...wild,specialRecharge:{...wild.specialRecharge,web:next}}}}};
}
export function rollWebRecharge(a,roll,refs=[],catalog=null){
 const plan=wildWebPlan(a,refs,catalog);
 if(!plan?.canRecharge||!integer(roll,1,6))throw Error("La ricarica richiede un d6 effettivo all’inizio di un turno successivo, una sola volta.");
 const ready=Number(roll)>=plan.profile.rechargeMin;
 return {ready,patch:rechargePatch(a,{ready,lastRound:turnState(a).round})};
}
export function webAttackRoll(a,input={},refs=[],catalog=null){
 const plan=wildWebPlan(a,refs,catalog);
 if(!plan?.ready||plan.blocked)throw Error(plan?.blocked||"Ragnatela non disponibile o in ricarica.");
 const {profile}=plan,target=String(input.target??"").trim(),meters=distance(input.distance),external=input.externalMode??"normal";
 if(!target||target.length>100||meters===null||meters<0||meters>profile.longRange||typeof input.hostileTarget!=="boolean"||!["normal","advantage","disadvantage"].includes(external))throw Error("Registra una creatura bersaglio effettiva entro 18 m.");
 const assassination=input.assassinStatus?assassinAttackFacts(a,{target,status:input.assassinStatus},refs):null;
 const long=meters>profile.range,dis=external==="disadvantage"||long||input.adjacentThreat===true,adv=external==="advantage"||Boolean(assassination?.advantage),mode=adv&&dis?"normal":adv?"advantage":dis?"disadvantage":"normal";
 if(input.portent&&(String(input.roll??"").trim()||String(input.second??"").trim()||input.portent.outside))throw Error("Scegli Portento prima del tiro del tuo turno.");
 const replacement=input.portent?spendPortent(a,{...input.portent,self:true,kind:"attack"},refs):null;
 if(!replacement&&(!integer(input.roll,1,20)||mode!=="normal"&&!integer(input.second,1,20)))throw Error("Registra i risultati dei d20 effettivi.");
 const first=Number(input.roll),second=Number(input.second),natural=replacement?replacement.value:mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first,total=natural+profile.attackBonus;
 const known=String(input.ac??"").trim()!=="";
 if(known&&!integer(input.ac,1,99))throw Error("CA effettiva non valida.");
 const outcome=natural===1?"miss":natural===20?"hit":known?total>=Number(input.ac)?"hit":"miss":input.outcome;
 if(!["hit","miss"].includes(outcome)||input.outcome&&input.outcome!==outcome)throw Error("Registra l’esito effettivo.");
 return {profile,target,meters,mode,long,natural,total,outcome,replacement,assassination,critical:outcome==="hit"&&Boolean(assassination?.surprised)};
}
export function recordWebAttack(a,input={},refs=[],catalog=null){
 const result=webAttackRoll(a,input,refs,catalog),existing=actualWebs(a),turn=turnState(a),id=input.id;
 if(typeof id!=="string"||!id||id.length>160||existing.some(r=>r.id===id)||result.outcome==="hit"&&existing.length>=25)throw Error("Registro ragnatele non disponibile.");
 if(attackLedger(a).length>=12)throw Error("Troppi attacchi del turno.");
 const patch={...consumeTurnAction(a,"action"),...(result.replacement?.patch??{})};
 // Ragnatela is a special action, not an ordinary Attack/multiattack.
 patch.turno_gioco={...patch.turno_gioco,attacks:[...attackLedger(a),{...(result.replacement?{portent:result.replacement.value}:{}),...(result.assassination?{assassinAttack:result.assassination}:{}),weapon:"Ragnatela",formAttack:true,formName:"Ragno Gigante",formTarget:result.target,formManualRider:false,formDistance:result.meters,formWeb:result.outcome==="hit",roll:result.mode,mode:"ranged",channel:"special",outcome:result.critical?"critical":result.outcome,target:"other",targetCreature:true,hostileTarget:input.hostileTarget,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,naturalRoll:result.natural,attackTotal:result.total,attackTotalModifier:result.profile.attackBonus}]};
 if(classState(a).active.rage&&input.hostileTarget)Object.assign(patch,sustainRage({...a,...patch}));
 Object.assign(patch,rechargePatch({...a,...patch},{ready:false,lastRound:turn.round}));
 if(result.outcome==="hit")patch.ragnatele_forma=[...existing,{id,target:result.target,hp:5,round:turn.round}];
 return patch;
}
function existingWeb(a,id){const rows=actualWebs(a),row=rows.find(w=>w.id===id);if(!row)throw Error("Ragnatela non più attiva.");return {rows,row};}
export function releaseWeb(a,id){const {rows}=existingWeb(a,id);return {ragnatele_forma:rows.filter(r=>r.id!==id)};}
export function resolveWebEscape(a,id,{roll,modifier,outcome}={}){
 existingWeb(a,id);
 if(!integer(roll,1,20))throw Error("Registra il d20 effettivo della prova di Forza.");
 const known=String(modifier??"").trim()!=="";
 if(known&&!integer(modifier,-20,30))throw Error("Modificatore alla prova non valido.");
 const total=known?Number(roll)+Number(modifier):null,result=known?(total>=12?"success":"failure"):outcome;
 if(!["success","failure"].includes(result)||outcome&&outcome!==result)throw Error("Registra l’esito reale della prova di Forza CD 12, non un tiro salvezza.");
 return {total,success:result==="success",patch:result==="success"?releaseWeb(a,id):{}};
}
export function damageWeb(a,id,{amount,type}={}){
 const {rows,row}=existingWeb(a,id),damage=gameNumber(amount);
 if(damage===null||!types.includes(norm(type)))throw Error("Registra il danno effettivo alla ragnatela.");
 const kind=norm(type),actual=immune.includes(kind)?0:kind==="fuoco"?damage*2:damage,hp=Math.max(0,row.hp-actual);
 return {damage:actual,destroyed:hp===0,patch:hp===0?releaseWeb(a,id):actual?{ragnatele_forma:rows.map(r=>r.id===id?{...r,hp}:r)}:{}};
}
