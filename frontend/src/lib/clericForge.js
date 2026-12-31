import {elapsedActivityPatch} from "./characterLivingCards";
import {battleCombatActive} from "./battleMaster";
import {clericDomain} from "./clericDomainRules";
import {classState,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {equipmentState,equipmentInventory} from "./characterEquipment";
const text=v=>typeof v==="string"&&v.trim()&&v.length<=200;
export function forgeBlessingState(a){
 const s=a.benedizione_forgia_gioco;
 if(s==null)return null;
 if(s.version!==1||!text(s.cardId)||!text(s.name)||!["weapon","armor"].includes(s.kind))throw Error("Benedizione della Forgia salvata non riconosciuta.");
 return s;
}
export function forgeTargets(a,dynamic,catalog,refs=[]){
 const c=clericDomain(a,refs);
 if(c?.domain!=="forge"||catalog?.edition!=="2014"||dynamic?.status!=="ready")return [];
 const entries=Object.values(equipmentState(a)),inventory=equipmentInventory(a),records=[...(catalog.weapons||[]).map(r=>({...r,kind:"weapon"})),...(catalog.gear||[])];
 return (dynamic.rows||[]).filter(r=>["weapon","armor"].includes(r.kind)&&r.mundaneCandidate===true&&entries.some(e=>e.card_id===r.card_id)&&records.some(m=>m.source?.edition==="2014"&&m.kind===r.kind&&(norm(m.name)===norm(r.name)||m.kind==="armor"&&norm("armatura di "+m.name)===norm(r.name)))&&!inventory.some(i=>typeof i==="object"&&(i.card_id===r.card_id||norm(i.nome??i.name)===norm(r.name))&&(i.magico===true||i.magical===true)));
}
export function blessForgeItem(a,id,dynamic,catalog,refs=[]){
 const row=forgeTargets(a,dynamic,catalog,refs).find(r=>r.card_id===id);
 if(!row||!classState(a).long||forgeBlessingState(a)||classIncapacitated(a)||activePolymorph(a))throw Error("Al termine del riposo lungo, scegli una sola arma o armatura non magica verificata.");
 return {benedizione_forgia_gioco:{version:1,cardId:row.card_id,name:row.name,kind:row.kind}};
}
export function forgeBlessedItem(a,entry,kind,refs=[]){
 const c=clericDomain(a,refs),s=forgeBlessingState(a);
 return Boolean(c?.domain==="forge"&&s&&s.kind===kind&&s.cardId===entry?.card_id&&norm(s.name)===norm(entry?.name)&&a.tiri_salvezza_morte?.status!=="dead");
}
export function forgeRest(a,rest){
 return rest==="lungo"&&a.benedizione_forgia_gioco!=null?{benedizione_forgia_gioco:null}:{};
}
export function forgeDeath(a){
 return a.benedizione_forgia_gioco!=null?{benedizione_forgia_gioco:null}:{};
}
const money=v=>{
 const s=String(v??"").trim().replace(",",".");if(!/^\d+(?:\.\d{1,2})?$/.test(s))return null;
 const n=Math.round(Number(s)*100);return Number.isSafeInteger(n)&&n>=1&&n<=10000?n:null;
};
const nameOf=r=>typeof r==="string"?r:r?.nome??r?.name;
export function artisanMetalOptions(a){
 const equipped=Object.values(equipmentState(a)),blessing=forgeBlessingState(a);
 return equipmentInventory(a).map((row,index)=>({row,index,name:nameOf(row)})).filter(({row,name})=>text(name)&&!equipped.some(e=>norm(e.name)===norm(name)||e.card_id===row?.card_id)&&row?.magico!==true&&row?.magical!==true&&!row?.card_id&&!(blessing&&norm(blessing.name)===norm(name))).map(({row,index,name})=>({index,name,value:money(row?.valore_mo)===null?null:Number(row.valore_mo),knownMetal:row?.metallo===true}));
}
export function artisanBlessing(a,{name,value,metal,nonmagical,materials,completed}={},refs=[]){
 const c=clericDomain(a,refs),f=classFeatures(a,refs).find(r=>r.id==="channel"),price=money(value),options=artisanMetalOptions(a),inventory=equipmentInventory(a);
 if(c?.domain!=="forge"||c.level<2||classIncapacitated(a)||activePolymorph(a)||battleCombatActive(a)||!f||!featurePool(a,f).available||!text(name)||price===null||metal!==true||nonmagical!==true||completed!==true||!Array.isArray(materials)||!materials.length||materials.length>100||new Set(materials.map(r=>String(r.index))).size!==materials.length)throw Error("Benedizione dell’Artigiano: rituale di un’ora fuori combattimento, Incanalare Divinità, oggetto non magico contenente metallo fino a 100 mo.");
 const consumed=materials.map(r=>{const row=options.find(t=>String(t.index)===String(r.index)),cost=money(r.value);if(!row||cost===null||row.value!==null&&money(row.value)!==cost||r.metal!==true&&!row.knownMetal)throw Error("Scegli metallo effettivamente presente nell’inventario, non equipaggiato, di valore verificato al tavolo.");return {index:row.index,name:row.name,value:cost};});
 if(consumed.reduce((sum,r)=>sum+r.value,0)!==price)throw Error("Il valore del metallo consumato deve uguagliare quello dell’oggetto creato.");
 const p=elapsedActivityPatch(a,600),next=inventory.filter((_,i)=>!consumed.some(r=>r.index===i));
 const item={nome:name.trim(),valore_mo:price/100,metallo:true,magico:false};
 const result=typeof a.equipaggiamento==="string"?[...next,name.trim()].join("\n"):[...next,item];
 return {...p,...adjustClassPool({...a,...p},f,1),equipaggiamento:result,artigiano_forgia_gioco:{version:1,item: name.trim(),value:price/100,consumed:consumed.map(r=>({name:r.name,value:r.value/100}))}};
}
