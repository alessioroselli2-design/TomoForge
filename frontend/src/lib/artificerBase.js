import {knownToolKeys} from "./proficiencyRules";
import {armorerInfo} from "./artificerArmorSmith";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {concentrationStartBlock,requireFreeConcentration} from "./concentrationGuard";
import {artificerLevel,infusionState,equippedInfusion} from "./artificerInfusions";
import {classState,classIncapacitated} from "./classFeatures";
import {equipmentInventory,equipmentState} from "./characterEquipment";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {elapsedActivityPatch,activeEffects,spellDefaults,spellCastingTime,cardSpellLevel} from "./characterLivingCards";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {changeVitals} from "./characterPlay";
import {battleCombatActive} from "./battleMaster";
import {normalizeRuleName as norm} from "./transformationState";
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=160;
const integer=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const nameOf=r=>typeof r==="string"?r:r?.nome??r?.name;
const key=v=>norm(v).replace(/[’']/g," ");
const aliases={"strumenti da alchimista":"scorte da alchimista","strumenti da soffiatore di vetro":"strumenti da soffiatore","strumenti da muratore":"strumenti da costruttore","scorte da calzolaio":"strumenti da calzolaio"};
const toolKey=v=>aliases[key(v)]??key(v);
const artisanal=new Set(["scorte da alchimista","scorte da calligrafo","scorte da mescitore","strumenti da calzolaio","strumenti da cartografo","strumenti da conciatore","strumenti da costruttore","strumenti da fabbro","strumenti da falegname","strumenti da gioielliere","strumenti da intagliatore","strumenti da inventore","strumenti da pittore","strumenti da soffiatore","strumenti da tessitore","strumenti da vasaio","utensili da cuoco"]);
const actualTool=v=>artisanal.has(toolKey(v))||toolKey(v)==="arnesi da scasso";
// Owner Tasha physical p.12: a proficient artisan/thieves' tool held, or
// an item bearing the artificer's infusion from level 2. P.16 allows the
// actively worn Arcane Armor as an artificer focus. A stored item is not held.
export function artificerCastingFocus(a,refs=[]){
 const level=artificerLevel(a,refs);if(!level)return null;
 const eq=equipmentState(a),held=[eq.main,eq.off].filter(Boolean),tools=knownToolKeys(a,refs).map(toolKey);
 const tool=held.find(r=>r.type==="item"&&actualTool(r.name)&&tools.includes(toolKey(r.name)));
 if(tool)return {kind:"tool",id:tool.card_id,name:tool.name,held:true};
 const infused=level>=2?held.find(r=>equippedInfusion(a,r,held)):null;
 if(infused)return {kind:"infused",id:infused.card_id,name:infused.name,held:true};
 const armor=armorerInfo(a,refs);if(armor?.active&&eq.armor)return {kind:"arcane-armor",id:eq.armor.card_id,name:eq.armor.name,held:false};
 return null;
}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const intMod=a=>{const n=integer(a.int,1,30);if(n===null)throw Error("Imposta l’Intelligenza.");return Math.floor((n-10)/2);};
export function rightToolOptions(a,catalog,refs=[]){
 if(artificerLevel(a,refs)<3||catalog?.edition!=="2014")return [];
 return (catalog.tools??[]).filter(r=>r.source?.edition==="2014"&&artisanal.has(toolKey(r.key??r.name)));
}
export function rightTool(a,{id,completed,touch}={},catalog,refs=[]){
 const tool=rightToolOptions(a,catalog,refs).find(r=>r.id===id),inv=equipmentInventory(a),old=a.strumento_creato_artefice;
 if(!tool||!able(a)||battleCombatActive(a)||completed!==true||touch!==true||![...inv,...Object.values(equipmentState(a))].some(r=>actualTool(nameOf(r))))throw Error("Lo Strumento Più Adatto: un’ora di lavoro ininterrotto con strumenti artigiani o da scasso, scegli dal catalogo.");
 if(old!=null&&(!text(old.name)||!text(old.id)))throw Error("Strumento creato non riconosciuto.");
 const patch=elapsedActivityPatch(a,600),next=inv.filter(r=>r?.artefice_tool!==true);
 // Store provenance in a structured inventory entry; preserve every ordinary item.

 return {...patch,equipaggiamento:[...next,{nome:tool.name,artefice_tool:true,reference_id:tool.id}],strumento_creato_artefice:{name:tool.name,id:tool.id}};
}
const empty=()=>({version:1,created:false,item:null,spell:null,uses:0,total:0,last:null});
export function storedSpellState(a){
 const s=a.incantesimo_custodito_gioco;if(s==null)return empty();
 if(s.version!==1||typeof s.created!=="boolean"||integer(s.uses,0,20)===null||integer(s.total,0,20)===null||s.uses>s.total||Boolean(s.item)!==Boolean(s.spell)||s.item&&(!text(s.item.id)||!text(s.item.name)||!text(s.spell.name)||![1,2].includes(s.spell.level)))throw Error("Registro Oggetto che Custodisce l’Incantesimo non riconosciuto.");
 return s;
}
export function storingSpellOptions(a,catalog,refs=[]){
 if(artificerLevel(a,refs)<11||catalog?.edition!=="2014")return [];
 return (catalog.baseSpells??[]).filter(card=>{
  const l=cardSpellLevel(card);return [1,2].includes(l)&&spellCastingTime(card)?.kind==="action"&&catalog.baseSpellAccess?.some(r=>r.spellLevel===l&&key(r.name)===key(card.name)&&r.classes?.includes("artificer"))&&reviewedSpellCandidates(card,catalog).length&&spellDefaults(card).mode;
 });
}
export function storingItems(a,catalog,refs=[]){
 if(artificerLevel(a,refs)<11||catalog?.edition!=="2014")return [];
 const inventory=equipmentInventory(a),held=Object.values(equipmentState(a)),infusions=infusionState(a).active;
 const weapons=catalog.weapons??[];
 return [...inventory.map((r,i)=>({id:typeof r==="object"&&(r.card_id||r.reference_id)||"inventory:"+i,name:nameOf(r)})),...held.map(r=>({id:r.card_id,name:r.name}))].filter((r,i,rows)=>text(r.name)&&text(r.id)&&rows.findIndex(x=>x.id===r.id)===i&&(actualTool(r.name)||weapons.some(w=>w.source?.edition==="2014"&&key(w.name)===key(r.name))||infusions.some(x=>x.target===r.id)||a.armaiolo_gioco?.armor?.id===r.id||a.artigliere_gioco?.firearm?.id===r.id));
}
export function storeSpell(a,{item,spell}={},catalog,refs=[]){
 const state=storedSpellState(a),chosen=storingItems(a,catalog,refs).find(r=>r.id===item),card=storingSpellOptions(a,catalog,refs).find(r=>r.name===spell);
 if(!chosen||!card||!classState(a).long||state.created||!able(a))throw Error("Oggetto che Custodisce l’Incantesimo: al termine del riposo lungo, arma/focus posseduto, incantesimo da Artefice di 1° o 2° con tempo di lancio di un’azione.");
 const total=Math.max(2,intMod(a)*2);
 return {incantesimo_custodito_gioco:{version:1,created:true,item:chosen,spell:{name:card.name,level:cardSpellLevel(card)},uses:0,total,last:null}};
}
// Tasha p.13: an actual creature must hold the spell-storing object. For the
// owner, the character's selected hand slots are authoritative, rather than a
// manual checkbox. Inventory-only identities (legacy index or reference)
// can match a held card only when the saved entry/name is unique.
export function storedSpellHeld(a,item){
 if(!item||!text(item.id)||!text(item.name))return false;
 const eq=equipmentState(a),hands=[eq.main,eq.off].filter(Boolean);
 if(hands.some(r=>r.card_id===item.id&&key(r.name)===key(item.name)))return true;
 const legacy=item.id.match(/^inventory:(\d+)$/),inventory=equipmentInventory(a);
 const referenceRows=inventory.filter(r=>typeof r==="object"&&!r?.card_id&&r?.reference_id===item.id);
 const entry=legacy?inventory[Number(legacy[1])]:referenceRows.length===1?referenceRows[0]:null;
 if(!entry||key(nameOf(entry))!==key(item.name)||inventory.filter(r=>key(nameOf(r))===key(item.name)).length!==1)return false;
 // A stored legacy index must not become a different explicit card identity.
 if(typeof entry==="object"&&entry.card_id)return hands.some(r=>r.card_id===entry.card_id&&key(r.name)===key(item.name));
 const matching=Object.values(eq).filter(r=>key(r.name)===key(item.name));
 return matching.length===1&&hands.includes(matching[0]);
}
export function storedSpellInfo(a,catalog,refs=[]){
 if(artificerLevel(a,refs)<11)return null;const s=storedSpellState(a);
 const card=s.spell?storingSpellOptions(a,catalog,refs).find(r=>r.name===s.spell.name&&cardSpellLevel(r)===s.spell.level):null;
 return {state:s,card,held:storedSpellHeld(a,s.item),available:s.total-s.uses,dc:8+2+Math.floor((Number(a.livello)-1)/4)+intMod(a),attack:2+Math.floor((Number(a.livello)-1)/4)+intMod(a)};
}
export function storedSpellConcentrationBlock(a,card,catalog,self=true){return self&&card&&spellDefaults(verifiedSpellMechanics(card,catalog)).concentration?concentrationStartBlock(a):"";}
export function produceStoredSpell(a,{holder,self,held,healTarget,healRoll,damageOutcome,damageRoll,id}={},catalog,refs=[]){
 const p=storedSpellInfo(a,catalog,refs),s=p?.state,card=p?.card;
 if(!card||p.available<=0||!text(holder)||typeof self!=="boolean"||(!self&&held!==true)||self&&(!able(a)||actionBlock(a,"action")||!p.held))throw Error("Oggetto custodito: creatura che impugna l’oggetto, cariche disponibili e sua azione.");
 const mechanics=verifiedSpellMechanics(card,catalog),rules=spellDefaults(mechanics);if(self&&rules.concentration)requireFreeConcentration(a);
 const patch=self?consumeTurnAction(a,"action"):{},last={name:card.name,holder,concentration:rules.concentration,rounds:rules.rounds,dc:p.dc,attack:p.attack};
 if(self&&rules.mode!=="instant"){
  if(!text(id))throw Error("ID effetto mancante.");
  const row={id,kind:"spell",name:card.name,source_card_id:card.id??undefined,note:"Effetto prodotto dall’oggetto custodito",duration_label:rules.duration,concentration:rules.concentration,mode:rules.mode,remaining_rounds:rules.mode==="rounds"?rules.rounds:null};
  const rows=activeEffects(a),next=[...rows,row];activeEffects({effetti_attivi:next});patch.effetti_attivi=next;if(rules.concentration)patch.prove_concentrazione=[];
 }
 if(healTarget&&key(card.name)==="cura ferite"){
  const selfTarget=key(healTarget)==="me stesso",n=selfTarget&&giftEverLiving(a,refs)?s.spell.level*8:integer(healRoll,s.spell.level,s.spell.level*8);if(n===null||!text(healTarget))throw Error("Cura Ferite: totale dei dadi e bersaglio effettivi.");
  last.healing=Math.max(0,n+intMod(a));last.target=healTarget;
  if(selfTarget)Object.assign(patch,changeVitals(a,"heal",last.healing));
 }
 const profile=mechanics?.attributes?.danno_dadi_verificati;
 if(damageOutcome){
  if(!profile||profile.per||!["attack","save","direct"].includes(profile.mode)||!integer(profile.count,1,40)||![4,6,8,10,12].includes(profile.sides)||!integer(profile.fixed,0,100))throw Error("Calcolo danni non verificato per questo effetto.");
  const allowed=profile.mode==="attack"?["hit","critical","miss"]:profile.mode==="save"?["failure","success"]:["damage"];
  if(!allowed.includes(damageOutcome))throw Error("Esito non valido.");
  const none=damageOutcome==="miss"||damageOutcome==="success"&&profile.saveSuccess==="none",dice=profile.count*(damageOutcome==="critical"?2:1),n=none?0:integer(damageRoll,dice,dice*profile.sides);
  if(n===null)throw Error("Registra i dadi effettivi.");
  const total=none?0:n+profile.fixed;last.damage=damageOutcome==="success"&&profile.saveSuccess==="half"?Math.floor(total/2):total;last.outcome=damageOutcome;
 }
 return {...patch,incantesimo_custodito_gioco:{...s,uses:s.uses+1,last}};
}
export function restStoredSpell(a,rest){return a.incantesimo_custodito_gioco!=null&&rest==="lungo"?{incantesimo_custodito_gioco:{...storedSpellState(a),created:false}}:{};}
export function soulArtificeSave(a,refs=[]){
 if(artificerLevel(a,refs)<20)return 0;
 const attuned=Array.isArray(a.effetti_equipaggiamento?.attuned)?a.effetti_equipaggiamento.attuned.filter(r=>text(r?.id)).map(r=>r.id):[];
 const infusions=infusionState(a).active.filter(r=>r.attune&&r.attuned===true).map(r=>r.target);
 return Math.min(6,new Set([...attuned,...infusions]).size);
}
export function soulArtificeOptions(a,refs=[]){
 if(artificerLevel(a,refs)<20||!able(a)||actionBlock(a,"reaction"))return [];
 return infusionState(a).active.map(r=>({id:"soul-artifice:"+r.key,label:"Anima dell’Artificio · termina "+r.name,available:1,infusion:r.key}));
}
export function soulArtificeSurvival(a,id,refs=[]){
 const selected=soulArtificeOptions(a,refs).find(r=>r.id===id);if(!selected)throw Error("Anima dell’Artificio: reazione e infusione attiva.");
 const s=infusionState(a);
 return {...consumeTurnAction(a,"reaction"),infusioni_artefice:{...s,active:s.active.filter(r=>r.key!==selected.infusion)}};
}
