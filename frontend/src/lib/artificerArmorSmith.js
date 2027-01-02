import {giftEverLiving} from "./warlockInvocationFeatures";
import {specialty} from "./artificerSpecialties";
import {classState,classIncapacitated} from "./classFeatures";
import {gameSlots,changeSlot,changeVitals,gameVitals} from "./characterPlay";
import {equipmentState,equipmentInventory} from "./characterEquipment";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {elapsedActivityPatch,knownSpell} from "./characterLivingCards";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {infusionState,infusionBonus} from "./artificerInfusions";
import {normalizeRuleName as norm} from "./transformationState";
import {forgeBlessedItem} from "./clericForge";
const nameOf=v=>typeof v==="string"?v:v?.nome??v?.name;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const score=a=>{const n=int(a.int,1,30);if(n===null)throw Error("Imposta l’Intelligenza.");return Math.floor((n-10)/2);};
const pb=a=>2+Math.floor((Number(a.livello)-1)/4);
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const smithTools=a=>[...equipmentInventory(a),...Object.values(equipmentState(a))].some(r=>["strumenti da fabbro","smith s tools"].includes(norm(nameOf(r)).replace(/[’']/g," ")));
const emptySmith=()=>({version:1,defender:null,jolts:0,round:0,used:[],last:null,createdAtRest:false});
const commandKinds=["dodge","dash","disengage","help","hide","search","strike","repair"];
export function smithState(a){
 const s=a.fabbro_battaglia_gioco;if(s==null)return emptySmith();
 if(s.version!==1||int(s.jolts,0,20)===null||int(s.round,0,999999)===null||!Array.isArray(s.used)||s.used.length>100||s.used.some(r=>!text(r))||new Set(s.used).size!==s.used.length||s.defender!==null&&(!text(s.defender.name)||int(s.defender.max,12,120)===null||int(s.defender.hp,0,s.defender.max)===null||int(s.defender.repairs,0,3)===null||int(s.defender.destroyedRounds??0,0,601)===null||int(s.defender.actedRound??0,0,999999)===null||int(s.defender.reactionRound??0,0,999999)===null||s.defender.command!==null&&(!s.defender.command||!commandKinds.includes(s.defender.command.kind)||int(s.defender.command.round,1,999999)===null)))throw Error("Registro Difensore d’Acciaio non riconosciuto.");
 return s;
}
export function smithInfo(a,refs=[]){
 const c=specialty(a,"smith",refs);if(!c)return null;const s=smithState(a),max=2+score(a)+5*c.level,stored=s.defender;
 const defender=stored?{...stored,max,hp:stored.hp===0?0:Math.min(max,Math.max(1,stored.hp+max-stored.max))}:null;
 return {level:c.level,defender,hasTools:smithTools(a),ac:c.level>=15?17:15,attack:pb(a)+score(a),damageBonus:pb(a),joltDice:c.level>=15?4:2,jolts:c.level>=9?Math.max(0,Math.max(1,score(a))-s.jolts):0,state:s};
}
export function createDefender(a,{name,completed}={},refs=[]){
 const p=smithInfo(a,refs);if(!p||!able(a)||!p.hasTools||!classState(a).long||p.state.createdAtRest===true||!text(name)||completed!==true)throw Error("Difensore d’Acciaio: costruisci al termine del riposo lungo con strumenti da fabbro.");
 const max=2+score(a)+5*p.level;
 return {fabbro_battaglia_gioco:{...p.state,createdAtRest:true,defender:{name:name.trim(),max,hp:max,repairs:0,destroyedRounds:0,actedRound:0,reactionRound:0,command:null},last:null}};
}
export function defenderCommand(a,kind,refs=[]){
 const p=smithInfo(a,refs),d=p?.defender,t=turnState(a);
 if(!d?.hp||!able(a)||!commandKinds.includes(kind)||d.actedRound===t.round||d.command?.round===t.round||actionBlock(a,"bonus"))throw Error("Difensore: azione bonus per comandarlo prima del suo turno; comando unico.");
 return {...consumeTurnAction(a,"bonus"),fabbro_battaglia_gioco:{...p.state,defender:{...d,command:{kind,round:t.round}}}};
}
const joltState=(s,t)=>s.round===t.round?s:{...s,round:t.round,used:[]};
export function defenderAction(a,{kind,target,distance,natural,ac,roll,repairRoll,validTarget,move=0}={},refs=[]){
 const p=smithInfo(a,refs),d=p?.defender,t=turnState(a),state=p?.state;
 if(!d?.hp||d.actedRound===t.round||!commandKinds.includes(kind)||!dist(move,12)||!classIncapacitated(a)&&kind!=="dodge"&&!(d.command?.round===t.round&&d.command.kind===kind))throw Error("Il difensore agisce dopo di te, Schivata senza comando o altra azione se comandato/incapacitato; movimento massimo 12 m.");
 let last={kind,move:Number(move),round:t.round},next={...d,actedRound:t.round,command:null};
 if(kind==="strike"){
  const n=int(natural,1,20),ca=int(ac,1,60);if(!text(target)||!dist(distance,1.5)||n===null||ca===null)throw Error("Colpo di Forza: bersaglio entro 1,5 m, d20 e CA.");
  const hit=n===20||n!==1&&n+p.attack>=ca,critical=n===20,dice=critical?2:1,damage=hit?int(roll,dice,dice*8):0;
  if(damage===null)throw Error("Danno effettivo del difensore: "+dice+"d8.");
  last={...last,target:target.trim(),hit,critical,damage:hit?damage+p.damageBonus:0,type:"forza",natural:n,total:n+p.attack};
 }else if(kind==="repair"){
  const n=int(repairRoll,2,16);if(!text(target)||!dist(distance,1.5)||validTarget!==true||d.repairs>=3||n===null)throw Error("Riparare: costrutto/oggetto entro 1,5 m, 2d8+PB, tre utilizzi al giorno.");
  const amount=n+p.damageBonus;next.repairs++;
  if(norm(target)===norm(d.name))next.hp=Math.min(d.max,d.hp+amount);
  last={...last,target:target.trim(),healing:amount};
 }else if(kind!=="dodge"&&!text(target)&&["help","search","hide"].includes(kind))throw Error("Indica il bersaglio o lo scopo dell’azione del difensore.");
 else if(text(target))last.target=target.trim();
 return {fabbro_battaglia_gioco:{...joltState(state,t),defender:next,last}};
}
export function defenderDamage(a,{amount,type}={},refs=[]){
 const p=smithInfo(a,refs),d=p?.defender,n=int(amount,0,9999);if(!d?.hp||n===null||!text(type))throw Error("Indica il danno effettivo al difensore.");
 const hp=Math.max(0,d.hp-(["veleno","poison"].includes(norm(type))?0:n));
 return {fabbro_battaglia_gioco:{...p.state,defender:{...d,hp,destroyedRounds:0,command:hp?d.command:null}}};
}
export function defenderMending(a,{roll,touch,completed,card,catalog}={},refs=[]){
 const p=smithInfo(a,refs),d=p?.defender,n=int(roll,2,12);if(!d?.hp||!able(a)||!touch||completed!==true||n===null||!["riparare","mending"].includes(norm(card?.name))||!reviewedSpellCandidates(card,catalog).length||!knownSpell(a,card,{catalog,sourceRefs:refs}))throw Error("Riparare: trucchetto conosciuto, un minuto, difensore toccato e non distrutto.");
 const patch=elapsedActivityPatch(a,10,{casting:true}),s=smithState({...a,...patch});
 return {...patch,fabbro_battaglia_gioco:{...s,defender:{...s.defender,hp:Math.min(d.max,d.hp+n),max:d.max}}};
}
export function reviveDefender(a,{slot,touch,completed}={},refs=[]){
 const p=smithInfo(a,refs),d=p?.defender,s=gameSlots(a).find(row=>row.index===int(slot,0,999)&&row.used<row.total);
 if(!d||d.hp!==0||d.destroyedRounds>600||!able(a)||!p.hasTools||touch!==true||completed!==true||!s||actionBlock(a,"action"))throw Error("Riattiva il difensore distrutto da non oltre un’ora: strumenti, azione, slot e un minuto di lavoro.");
 const patch=elapsedActivityPatch(a,10),state=smithState({...a,...patch});
 return {...patch,...changeSlot(a,s.index,1),fabbro_battaglia_gioco:{...state,defender:{...d,hp:d.max,destroyedRounds:0,command:null,actedRound:0,reactionRound:0}}};
}
export function defenderDeflect(a,{attacker,target,distance,visible,attackRoll,second,advantage=false,roll,attackModifier,ac}={},refs=[]){
 const p=smithInfo(a,refs),d=p?.defender,t=turnState(a),d1=int(attackRoll,1,20),d2=int(second,1,20),attackBonus=int(attackModifier,-30,30),targetAC=int(ac,1,60);
 if(!d?.hp||d.reactionRound===t.round||!text(attacker)||!text(target)||norm(target)===norm(d.name)||!dist(distance,1.5)||visible!==true||d1===null||typeof advantage!=="boolean"||!advantage&&d2===null||attackBonus===null||targetAC===null)throw Error("Deviare Attacco: reazione del difensore contro una creatura visibile entro 1,5 m che attacca un bersaglio diverso dal difensore.");
 const natural=advantage?d1:Math.min(d1,d2),total=natural+attackBonus,hit=natural===20||natural!==1&&total>=targetAC;
 const damage=p.level>=15?int(roll,1,4):0;if(damage===null)throw Error("Difensore migliorato: d4 effettivo.");
 return {fabbro_battaglia_gioco:{...p.state,defender:{...d,reactionRound:t.round},lastDeflect:{attacker:attacker.trim(),target:target.trim(),natural,total,hit,mode:advantage?"normal":"disadvantage",damage:p.level>=15?Math.max(0,damage+score(a)):0}}};
}
export function smithMagicWeapon(a,w,refs=[],dynamic){
 if(!specialty(a,"smith",refs)||!w||w.improvised||w.psychicBlade||w.beastWeapon||w.armorWeapon)return false;
 const n=norm(w.name),inventory=equipmentInventory(a).filter(r=>norm(nameOf(r))===n||typeof r==="object"&&r.reference_id===w.id),held=Object.values(equipmentState(a)).filter(r=>r.type==="weapon"&&norm(r.name)===n);
 if(w.magical===true||w.pactMagicBonus>0)return true;
 if(inventory.length===1&&typeof inventory[0]==="object"&&(inventory[0].magico===true||inventory[0].magical===true))return true;
 if(held.length===1&&forgeBlessedItem(a,held[0],"weapon",refs))return true;
 const equipped=dynamic?.status==="ready"?dynamic.rows?.filter(r=>r.kind==="weapon"&&norm(r.name)===n)??[]:[];
 if(equipped.length===1&&(equipped[0].weaponBonus>0||equipped[0].forgeBlessed===true||equipped[0].magical===true))return true;
 return infusionState(a).active.some(r=>norm(r.item)===n&&(!r.attune||r.attuned===true)&&(held.some(e=>e.card_id===r.target)||inventory.length===1&&r.target.startsWith("inventory:")));
}
export function joltSources(a,refs=[]){
 const p=smithInfo(a,refs),t=turnState(a);if(!p?.jolts)return [];const s=joltState(p.state,t);
 const own=(t.attacks??[]).flatMap((r,i)=>{
  if(!r.magicalAttack||!r.smithTarget||!["hit","critical"].includes(r.outcome))return [];
  const token=r.channel==="reaction"&&r.reactionOutside?"external:"+String(r.externalTurn??"reaction"):"own";
  return s.used.includes(token)?[]:[{key:"attack:"+i,token,label:r.weapon+" · "+r.smithTarget+(r.outcome==="critical"?" · critico":""),target:r.smithTarget,critical:r.outcome==="critical"}];
 });
 const last=s.last;
 if(last?.kind==="strike"&&last.round===t.round&&last.hit&&!s.used.includes("defender"))own.push({key:"defender",token:"defender",label:p.defender.name+" · Colpo di Forza",target:last.target,critical:last.critical});
 return own;
}
export function arcaneJolt(a,{source,effect,target,distance,visible,roll,self=false}={},refs=[]){
 const p=smithInfo(a,refs),hit=joltSources(a,refs).find(r=>r.key===source),t=turnState(a);
 if(!p?.jolts||!hit||!["damage","heal"].includes(effect)||!text(target)||effect==="heal"&&(!dist(distance,9)||visible!==true)||effect==="damage"&&(self||norm(hit.target)!==norm(target)))throw Error("Folgore Arcana: colpo magico effettivo o difensore, una volta per turno; cura creatura/oggetto visibile entro 9 m dal bersaglio colpito.");
 const dice=p.joltDice*(effect==="damage"&&hit.critical?2:1),amount=effect==="heal"&&self&&giftEverLiving(a,refs)?dice*6:int(roll,dice,dice*6);
 if(amount===null)throw Error("Registra "+dice+"d6 effettivi.");
 const s=joltState(p.state,t),patch=self&&effect==="heal"?changeVitals(a,"heal",amount):{};
 return {...patch,fabbro_battaglia_gioco:{...s,jolts:s.jolts+1,used:[...s.used,hit.token],lastJolt:{source,kind:effect,target:target.trim(),amount,dice,type:effect==="damage"?"forza":""}}};
}
export function elapseSmith(a,rounds,rest=""){
 if(a.fabbro_battaglia_gioco==null)return {};const s=smithState(a),d=s.defender;
 return {fabbro_battaglia_gioco:{...s,jolts:rest==="lungo"?0:s.jolts,createdAtRest:rest==="lungo"?false:Boolean(s.createdAtRest),used:[],round:0,last:null,defender:d?{...d,hp:rest==="lungo"&&d.hp>0?d.max:d.hp,repairs:rest==="lungo"?0:d.repairs,destroyedRounds:d.hp===0?Math.min(601,d.destroyedRounds+rounds):0,command:null,...(rest?{actedRound:0,reactionRound:0}:{})}:null}};
}

const emptyArmor=()=>({version:1,armor:null,model:"guardian",used:0,pullUsed:0,fieldActive:false,marks:[],last:null});
export function armorerState(a){
 const s=a.armaiolo_gioco;if(s==null)return emptyArmor();
 if(s.version!==1||s.armor!==null&&(!text(s.armor.name)||typeof s.armor.id!=="string"||!s.armor.id||s.armor.id.length>160)||!["guardian","infiltrator"].includes(s.model)||int(s.used,0,6)===null||int(s.pullUsed??0,0,6)===null||!Array.isArray(s.marks)||s.marks.length>100||s.marks.some(r=>!text(r.target)||!["guardian","infiltrator"].includes(r.kind)||int(r.remaining,1,2)===null))throw Error("Registro Armatura Arcana non riconosciuto.");
 return s;
}
export function armorerInfo(a,refs=[]){
 const c=specialty(a,"armorer",refs);if(!c)return null;const s=armorerState(a),armor=equipmentState(a).armor;
 return {level:c.level,state:s,active:Boolean(s.armor&&armor?.card_id===s.armor.id&&norm(armor.name)===norm(s.armor.name)&&!activePolymorph(a)),hasTools:smithTools(a),field:Math.max(0,pb(a)-s.used),pullAvailable:Math.max(0,pb(a)-(s.pullUsed??0)),dc:int(a.int,1,30)===null?null:8+pb(a)+score(a)};
}
export function activateArcaneArmor(a,refs=[]){
 const p=armorerInfo(a,refs),armor=equipmentState(a).armor;
 if(!p||!able(a)||!p.hasTools||!armor||armor.type!=="armor"||actionBlock(a,"action"))throw Error("Armatura Arcana: indossa un’armatura, strumenti da fabbro e azione disponibile.");
 if(p.state.armor?.id===armor.card_id)throw Error("È già la tua Armatura Arcana.");
 // A different suit ends the old transformation. Old part-specific
 // infusions do not silently migrate to a different item.
 const oldPrefix=p.state.armor?"arcane:"+p.state.armor.id+":":null;
 const infusions=infusionState(a),active=oldPrefix?infusions.active.filter(r=>!r.target.startsWith(oldPrefix)):infusions.active;
 return {...consumeTurnAction(a,"action"),...(p.state.fieldActive?{pf_temporanei:"0"}:{}),...(active.length!==infusions.active.length?{infusioni_artefice:{...infusions,active}}:{}),armaiolo_gioco:{...p.state,armor:{id:armor.card_id,name:armor.name},marks:[],fieldActive:false}};
}
export function chooseArmorModel(a,model,refs=[]){
 const p=armorerInfo(a,refs);if(!p?.active||!p.hasTools||!able(a)||!["guardian","infiltrator"].includes(model)||!classState(a).short&&!classState(a).long)throw Error("Scegli il modello al termine di un riposo breve o lungo con gli strumenti da fabbro.");
 return {armaiolo_gioco:{...p.state,model,marks:[]}};
}
export function arcaneArmorWear(a,wear,refs=[]){
 const p=armorerInfo(a,refs),s=p?.state,eq=equipmentState(a);
 if(!s?.armor||!able(a)||typeof wear!=="boolean"||wear===p.active||actionBlock(a,"action")||wear&&eq.armor||wear&&!equipmentInventory(a).some(r=>typeof r==="object"&&r.card_id===s.armor.id||norm(nameOf(r))===norm(s.armor.name)))throw Error("Armatura Arcana: azione per indossare o togliere la tua armatura, con spazio libero.");
 const next={...eq};if(wear)next.armor={card_id:s.armor.id,name:s.armor.name,type:"armor"};else delete next.armor;
 return {...consumeTurnAction(a,"action"),equipaggiamento_attivo:next,...(!wear&&s.fieldActive?{pf_temporanei:"0",armaiolo_gioco:{...s,fieldActive:false}}:{})};
}
export function armorWeapon(a,refs=[]){
 const p=armorerInfo(a,refs);if(!p?.active)return null;
 const guardian=p.state.model==="guardian",eq=equipmentState(a);if(guardian&&eq.main&&eq.off)return null;const part=armorParts(a,refs).find(r=>r.kind==="weapon"),infusion=part&&infusionState(a).active.find(r=>r.target===part.id&&(!r.attune||r.attuned===true));
 return {id:"tf:armor-"+p.state.model,name:guardian?"Guanti Tonanti":"Lanciatore di Fulmini",category:guardian?"semplice_mischia":"semplice_distanza",damageDice:guardian?"1d8":"1d6",damageType:guardian?"tuono":"fulmine",armorWeapon:p.state.model,magical:true,armorMagicBonus:infusion?infusionBonus(infusion,a,refs):0,...(guardian?{}:{range:27,longRange:90}),source:{edition:"2014"}};
}
export const armorSpeed=(a,refs=[])=>armorerInfo(a,refs)?.active&&armorerState(a).model==="infiltrator"?1.5:0;
export const armorStealth=(a,refs=[])=>armorSpeed(a,refs)>0;
export function defensiveField(a,refs=[]){
 const p=armorerInfo(a,refs);if(!p?.active||p.state.model!=="guardian"||!p.field||!able(a)||actionBlock(a,"bonus"))throw Error("Campo Difensivo: modello Guardiano, azione bonus e utilizzo disponibile.");
 return {...consumeTurnAction(a,"bonus"),...(gameVitals(a).temporary<=p.level?changeVitals(a,"temporary",p.level):{}),armaiolo_gioco:{...p.state,used:p.state.used+1,fieldActive:gameVitals(a).temporary<=p.level||Boolean(p.state.fieldActive)}};
}
export function armorHit(a,w,{target,outcome,creature=true,extraRoll="",turnOwner=""}={},refs=[]){
 const p=armorerInfo(a,refs);if(!p?.active||!w?.armorWeapon||!["hit","critical"].includes(outcome)||creature===false)return {};
 if(!text(target))throw Error("Indica la creatura effettivamente colpita dall’arma dell’Armatura Arcana.");
 if(w.armorWeapon==="guardian"&&p.state.model!=="guardian"||w.armorWeapon==="infiltrator"&&p.state.model!=="infiltrator")throw Error("Modello dell’armatura non attivo.");
 const t=turnState(a),s=p.state,marks=p.state.model==="guardian"||p.level>=15?[...s.marks.filter(r=>norm(r.target)!==norm(target)),{target:target.trim(),kind:p.state.model,remaining:1}]:s.marks;if(marks.length>100)throw Error("Limite marchi dell’armatura.");
 const token=turnOwner?"external:"+turnOwner:"own";
 let bonus=0,dice=0,lightningUses=t.armorLightningUses??[];
 if(String(extraRoll).trim()!==""){
  dice=outcome==="critical"?2:1;bonus=int(extraRoll,dice,dice*6);
  if(w.armorWeapon!=="infiltrator"||bonus===null||lightningUses.includes(token))throw Error("Lanciatore: 1d6 extra una volta per turno, raddoppia sul critico.");
  lightningUses=[...lightningUses,token];
 }
 return {patch:{armaiolo_gioco:{...s,marks}},bonus,dice,lightningUses};
}
export function guardianMark(a,target,refs=[]){return armorerInfo(a,refs)?.active&&armorerState(a).marks.some(r=>r.kind==="guardian"&&norm(r.target)===norm(target));}
export function armorGuardianPull(a,{target,size,visible,distance,save,modifier,space,follow}={},refs=[]){
 const p=armorerInfo(a,refs),n=int(save,1,20),mod=int(modifier,-30,30),t=turnState(a);
 if(!p?.active||p.dc===null||p.level<15||!p.pullAvailable||p.state.model!=="guardian"||!able(a)||actionBlock(a,"reaction")||!text(target)||!["tiny","small","medium","large","huge"].includes(size)||!dist(distance,9)||visible!==true||n===null||mod===null||space!==true)throw Error("Armatura Perfezionata, Guardiano: reazione alla creatura visibile, di taglia Enorme o inferiore, che termina il turno entro 9 m, TS Forza.");
 const failed=n+mod<p.dc,pull=failed?Math.min(7.5,Math.max(0,Number(distance)-1.5)):0,canAttack=failed&&Number(distance)-pull<=1.5;
 let attack=null,marks=p.state.marks;
 if(follow){const w=armorWeapon(a,refs),natural=int(follow.natural,1,20),ca=int(follow.ac,1,60);if(!canAttack||w?.armorWeapon!=="guardian"||natural===null||ca===null||!["int","for"].includes(follow.ability))throw Error("Attacco come parte della reazione: creatura attratta entro 1,5 m, guanto libero, d20 e CA.");const ability=follow.ability==="int"?score(a):Math.floor((Number(a.for)-10)/2);if(!Number.isInteger(ability)||ability< -5||ability>10)throw Error("Caratteristica non valida.");const total=natural+pb(a)+ability+(w.armorMagicBonus??0),hit=natural===20||natural!==1&&total>=ca,dice=natural===20?2:1,rolled=hit?int(follow.roll,dice,dice*8):0;if(rolled===null)throw Error("Danno effettivo dei Guanti Tonanti.");attack={natural,total,hit,damage:hit?Math.max(0,rolled+ability+(w.armorMagicBonus??0)):0};if(hit)marks=[...marks.filter(r=>norm(r.target)!==norm(target)),{target:target.trim(),kind:"guardian",remaining:1}];}
 return {...consumeTurnAction(a,"reaction"),armaiolo_gioco:{...p.state,marks,pullUsed:(p.state.pullUsed??0)+1,last:{kind:"pull",target:target.trim(),failed,pull,canAttack,round:t.round,...(attack?{attack}:{})}}};
}
export function armorParts(a,refs=[]){
 const c=specialty(a,"armorer",refs),s=armorerState(a);if(!c||c.level<9||!s.armor||!equipmentInventory(a).some(r=>typeof r==="object"&&r.card_id===s.armor.id||norm(nameOf(r))===norm(s.armor.name))&&equipmentState(a).armor?.card_id!==s.armor.id)return [];
 const prefix="arcane:"+s.armor.id+":";
 return [{id:prefix+"chest",name:s.armor.name+" · Torace",kind:"armor"},{id:prefix+"boots",name:s.armor.name+" · Stivali",kind:"boots"},{id:prefix+"helmet",name:s.armor.name+" · Elmo",kind:"helmet"},{id:prefix+"weapon",name:s.armor.name+" · Arma speciale",kind:"weapon",thrown:false,ammunition:false}];
}
export function elapseArmorer(a,rounds,rest=""){
 if(a.armaiolo_gioco==null)return {};const s=armorerState(a);
 const patch={armaiolo_gioco:{...s,used:rest==="lungo"?0:s.used,pullUsed:rest==="lungo"?0:(s.pullUsed??0),fieldActive:rest==="lungo"?false:Boolean(s.fieldActive),marks:s.marks.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds})),last:null}};
 // Field temp HP disappear on doffing the suit; ordinary temp HP not
 // identifiable as field-sourced are intentionally preserved.
 return patch;
}

export function infiltratorGlowing(a,target,refs=[]){const p=armorerInfo(a,refs);return Boolean(p?.active&&p.level>=15&&p.state.model==="infiltrator"&&p.state.marks.some(r=>r.kind==="infiltrator"&&norm(r.target)===norm(target)));}
export function infiltratorConsume(a,{target,attackRoll,second,disadvantage=false,attackModifier,ac,roll}={},refs=[]){
 if(!infiltratorGlowing(a,target,refs))throw Error("Non è presente un marchio luminoso su questa creatura.");
 const d1=int(attackRoll,1,20),d2=int(second,1,20),mod=int(attackModifier,-30,30),ca=int(ac,1,60);
 if(d1===null||!disadvantage&&d2===null||mod===null||ca===null||typeof disadvantage!=="boolean")throw Error("Indica il prossimo attacco effettivo contro la creatura illuminata.");
 const natural=disadvantage?d1:Math.max(d1,d2),total=natural+mod,hit=natural===20||natural!==1&&total>=ca,dice=natural===20?2:1,damage=hit?int(roll,dice,dice*6):0;if(damage===null)throw Error("Danno aggiuntivo: "+dice+"d6 fulmine.");
 const s=armorerState(a);return {armaiolo_gioco:{...s,marks:s.marks.filter(r=>!(r.kind==="infiltrator"&&norm(r.target)===norm(target))),last:{kind:"glow",target,natural,total,hit,damage}}};
}
