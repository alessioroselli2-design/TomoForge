// 2014 Basic Rules, Magic Items: four healing potion rarities, an action
// to drink or administer. Activating a magic item is not Fast Hands.
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/magic-items
import {equipmentInventory,equipmentState} from "./characterEquipment";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classIncapacitated} from "./classFeatures";
import {changeVitals,gameVitals} from "./characterPlay";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {knownInvocations} from "./warlockInvocations";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";

const specs={
 basic:{label:"Pozione di Guarigione",count:2,fixed:2,aliases:["pozione di guarigione","potion of healing","pozione di cura"]},
 greater:{label:"Pozione di Guarigione Maggiore",count:4,fixed:4,aliases:["pozione di guarigione maggiore","pozione di guarigione (maggiore)","potion of greater healing","potion of healing (greater)","greater healing potion"]},
 superior:{label:"Pozione di Guarigione Superiore",count:8,fixed:8,aliases:["pozione di guarigione superiore","pozione di guarigione (superiore)","potion of superior healing","potion of healing (superior)","superior healing potion"]},
 supreme:{label:"Pozione di Guarigione Suprema",count:10,fixed:20,aliases:["pozione di guarigione suprema","pozione di guarigione (suprema)","potion of supreme healing","potion of healing (supreme)","supreme healing potion"]},
};
export const healingPotionTypes=Object.entries(specs).map(([id,{label,count,fixed}])=>({id,label,count,fixed}));
const nameOf=r=>typeof r==="string"?r:r?.nome??r?.name;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const countKey=r=>typeof r==="object"&&r!==null?["quantita","quantity","qty"].find(k=>Object.hasOwn(r,k)):null;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const kindOf=r=>Object.keys(specs).find(k=>specs[k].aliases.some(n=>norm(n)===norm(nameOf(r))));
const quantityOf=r=>{const key=countKey(r);return key?int(r[key],0,999):1;};
export function potionInventory(a,refs=[]){
 if(gameRuleset(a,refs)!=="2014")return [];
 return equipmentInventory(a).flatMap((row,index)=>{const kind=kindOf(row),count=quantityOf(row);return kind&&count>0?[{index,kind,name:nameOf(row),quantity:count,...specs[kind]}]:[];});
}
export function potionPanelEligible(a,refs=[]){
 return gameRuleset(a,refs)==="2014"&&(potionInventory(a,refs).length>0||knownInvocations(a,refs).includes("gift-ever-living"));
}
function removePotion(a,entry,refs){
 const original=a.equipaggiamento,inventory=equipmentInventory(a),row=inventory[entry.index],key=countKey(row);
 if(!kindOf(row)||quantityOf(row)!==entry.quantity)throw Error("La pozione non risulta più nell’inventario.");
 const remaining=inventory.flatMap((r,i)=>i!==entry.index?[r]:entry.quantity>1&&key?[{...r,[key]:typeof r[key]==="string"?String(entry.quantity-1):entry.quantity-1}]:[]);
 const patch={equipaggiamento:Array.isArray(original)?remaining:remaining.join("\n")},active={...equipmentState(a)};
 // Keep the printable card in the collection; clear a visual slot only
 // when the owned matching potion is exhausted. No external API writes.
 for(const [slot,item] of Object.entries(active)){
  if(kindOf(item)===entry.kind&&!potionInventory({...a,...patch},refs).some(r=>r.kind===entry.kind))delete active[slot];
 }
 if(Object.keys(active).length!==Object.keys(equipmentState(a)).length)patch.equipaggiamento_attivo=active;
 return patch;
}
export function healingPotionPlan(a,input={},refs=[]){
 if(gameRuleset(a,refs)!=="2014")throw Error("Pozioni: procedura verificata per il regolamento 2014.");
 const mode=input.mode??"self",external=mode==="external",actor=mode==="self"||mode==="administer",self=mode!=="administer",ordinal=input.extraAction===true?2:1;
 if(!["self","administer","received","external"].includes(mode))throw Error("Chi beve o somministra la pozione?");
 if(actor&&(classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"action")))throw Error("Bere o somministrare richiede una tua azione libera nel regolamento 2014.");
 if(mode!=="self"&&(!text(input.other)||input.adjacent!==true))throw Error("Indica la creatura effettiva a portata di mano.");
 if(!actor&&(typeof (input.extraAction??false)!=="boolean"||(turnState(a).potionExternalEvents??[]).some(r=>norm(r.other)===norm(input.other)&&r.ordinal===ordinal)))throw Error("Hai già registrato questa azione della creatura nel round.");
 const entry=external?null:potionInventory(a,refs).find(r=>r.index===int(input.index,0,99999));
 const kind=external?input.kind:entry?.kind,spec=specs[kind];
 if(!spec||!external&&(!entry||input.kind!==undefined&&input.kind!==entry.kind))throw Error("Scegli una pozione effettivamente disponibile.");
 if(external&&!knownInvocations(a,refs).includes("gift-ever-living"))throw Error("Registra la cura esterna effettiva dal pannello PF.");
 const maximized=self&&giftEverLiving(a,refs),hp=gameVitals(a);
 if(self&&(hp.max===null||hp.current===null))throw Error("Imposta prima i PF massimi.");
 return {mode,external,actor,self,entry,kind,label:spec.label,count:spec.count,fixed:spec.fixed,maximized,ordinal,other:mode==="self"?"":input.other.trim()};
}
export function drinkHealingPotion(a,input={},refs=[]){
 const p=healingPotionPlan(a,input,refs),rolls=input.rolls??[];
 if(!p.maximized&&(!Array.isArray(rolls)||rolls.length!==p.count||rolls.some(v=>int(v,1,4)===null)))throw Error("Registra "+p.count+" d4 effettivi della pozione.");
 if(p.maximized&&Array.isArray(rolls)&&rolls.length)throw Error("Dono degli Imperituri: i dadi di cura sono già massimizzati.");
 const amount=p.fixed+(p.maximized?p.count*4:rolls.reduce((n,v)=>n+Number(v),0));
 const patch={...(p.actor?consumeTurnAction(a,"action"):{}),...(p.entry?removePotion(a,p.entry,refs):{})};
 const before=gameVitals(a),hpPatch=p.self?changeVitals({...a,...patch},"heal",amount,{sourceRefs:refs}):{};
 const gained=p.self?Math.max(0,gameVitals({...a,...patch,...hpPatch}).current-before.current):amount;
 const t=turnState({...a,...patch,...hpPatch});
 if(!p.actor&&(t.potionExternalEvents??[]).length>=100)throw Error("Troppi eventi esterni in questo round.");
 return {...patch,...hpPatch,turno_gioco:{...t,...(!p.actor?{potionExternalEvents:[...(t.potionExternalEvents??[]),{other:p.other,ordinal:p.ordinal}]}:{}),lastHealingPotion:{kind:p.kind,mode:p.mode,other:p.other,count:p.count,fixed:p.fixed,rolls:p.maximized?Array(p.count).fill(4):rolls.map(Number),maximized:p.maximized,amount,gained,consumed:!p.external}}};
}

// A source outside this sheet (such as an ally's spell) supplies the actual
// healing formula. Gift of the Ever-Living Ones changes only healing dice,
// not the caster's action, spell slot, damage dice, or fixed modifiers.
export function receivedHealingPlan(a,{source,count,sides,modifier=0}={},refs=[]){
 if(gameRuleset(a,refs)!=="2014"||!knownInvocations(a,refs).includes("gift-ever-living")||!text(source))throw Error("Indica la fonte effettiva della cura ricevuta.");
 if(/pozione|potion/i.test(source))throw Error("Registra le pozioni dal pannello dedicato.");
 const n=int(count,1,40),s=int(sides,4,20),m=/^-?\d+$/.test(String(modifier??"").trim())?Number(modifier):null;
 if(n===null||![4,6,8,10,12,20].includes(s)||m===null||m<-30||m>1000)throw Error("Registra numero, tipo di dadi e modificatore fisso della cura effettiva.");
 return {source:source.trim(),count:n,sides:s,modifier:m,maximized:giftEverLiving(a,refs)};
}
export function receiveHealingDice(a,input={},refs=[]){
 const p=receivedHealingPlan(a,input,refs),rolled=p.maximized?p.count*p.sides:int(input.rollTotal,p.count,p.count*p.sides);
 if(rolled===null)throw Error("Registra la somma effettiva dei dadi di cura.");
 if(p.maximized&&String(input.rollTotal??"").trim()!=="")throw Error("Dono degli Imperituri: i dadi di cura sono già massimizzati.");
 const amount=Math.max(0,rolled+p.modifier),before=gameVitals(a),patch=changeVitals(a,"heal",amount,{sourceRefs:refs}),gained=Math.max(0,gameVitals({...a,...patch}).current-before.current);
 return {...patch,turno_gioco:{...turnState({...a,...patch}),lastReceivedHealing:{...p,rolled,amount,gained}}};
}
