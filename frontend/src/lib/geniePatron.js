import {concentrationStartBlock,requireFreeConcentration} from "./concentrationGuard";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {elapsedActivityPatch,activeEffects,spellDefaults,spellCastingTime,cardSpellLevel} from "./characterLivingCards";
import {restGame,changeVitals} from "./characterPlay";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {battleCombatActive} from "./battleMaster";
import {normalizeRuleName as norm} from "./transformationState";
const types={dao:"contundente",djinni:"tuono",efreeti:"fuoco",marid:"freddo"};
export const genieTypes=types;
const shapes=["bottle","lamp","urn","ring","statuette","lantern"];
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const pb=a=>2+Math.floor((Number(a.livello)-1)/4);
const cha=a=>{const n=int(a.car,1,30);return n===null?null:Math.floor((n-10)/2);};
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export const geniePatron=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["il genio","genie","the genie"].includes(c.sub))??null;
const empty=()=>({version:1,type:null,shape:null,vessel:null,used:false,flightUsed:0,flight:0,inside:null,wishWait:0,lastWish:null,restBonus:false});
export function genieState(a){
 const s=a.patrono_genio_gioco;if(s==null)return empty();
 if(s.version!==1||s.type!==null&&!Object.hasOwn(types,s.type)||s.shape!==null&&!shapes.includes(s.shape)||Boolean(s.type)!==Boolean(s.shape)||s.vessel!==null&&(!s.type||typeof s.vessel.carried!=="boolean"||int(s.vessel.hp,0,26)===null||int(s.vessel.max,3,26)===null||s.vessel.hp>s.vessel.max)||typeof s.used!=="boolean"||int(s.flightUsed,0,6)===null||int(s.flight,0,100)===null||int(s.wishWait,0,4)===null||s.inside!==null&&(!s.vessel?.hp||int(s.inside.remaining,1,7200)===null||typeof s.inside.rested!=="boolean"||!Array.isArray(s.inside.guests)||s.inside.guests.length>5||s.inside.guests.some(r=>!text(r))||new Set(s.inside.guests.map(norm)).size!==s.inside.guests.length))throw Error("Registro Patrono Genio non riconosciuto.");
 return s;
}
export function genieInfo(a,refs=[]){
 const c=geniePatron(a,refs);if(!c)return null;const s=genieState(a),max=c.level+pb(a),v=s.vessel?{...s.vessel,max,hp:s.vessel.hp?Math.max(1,Math.min(max,s.vessel.hp+max-s.vessel.max)):0}:null;
 return {level:c.level,pb:pb(a),dc:cha(a)===null?null:8+pb(a)+cha(a),vessel:v,type:s.type,damageType:types[s.type]??null,flightAvailable:Math.max(0,pb(a)-s.flightUsed),state:s};
}
export function chooseGenie(a,{type,shape}={},refs=[]){
 const p=genieInfo(a,refs);if(!p||p.type||!Object.hasOwn(types,type)||!shapes.includes(shape))throw Error("Scegli una volta il tipo di Genio e il recipiente.");
 const max=p.level+p.pb;
 return {patrono_genio_gioco:{...p.state,type,shape,vessel:{hp:max,max,carried:true}}};
}
export function genieVesselCarry(a,carried,refs=[]){
 const p=genieInfo(a,refs);if(!p?.vessel?.hp||p.state.inside||typeof carried!=="boolean")throw Error("Recipiente non disponibile o sei al suo interno.");
 return {patrono_genio_gioco:{...p.state,vessel:{...p.vessel,carried}}};
}
export function genieVesselDamage(a,{amount,type,lost=false}={},refs=[]){
 const p=genieInfo(a,refs),n=int(amount,0,9999);if(!p?.vessel?.hp||typeof lost!=="boolean"||!lost&&(n===null||!text(type)))throw Error("Indica il danno effettivo o la perdita del recipiente.");
 if(lost){if(p.state.inside)throw Error("Non puoi dichiarare perduto il recipiente mentre ci sei dentro.");return {patrono_genio_gioco:{...p.state,vessel:null}};}
 const damage=["veleno","psichico","poison","psychic"].includes(norm(type))?0:n,hp=Math.max(0,p.vessel.hp-damage);
 return {patrono_genio_gioco:{...p.state,vessel:{...p.vessel,hp},inside:hp?p.state.inside:null}};
}
export function replaceGenieVessel(a,{completed}={},refs=[]){
 const p=genieInfo(a,refs);if(!p?.type||p.vessel?.hp&&p.vessel.carried||!able(a)||battleCombatActive(a)||completed!==true||p.state.inside)throw Error("Recipiente perduto/distrutto: cerimonia di un’ora.");
 const patch=elapsedActivityPatch(a,600),s=genieState({...a,...patch}),max=p.level+p.pb;return {...patch,patrono_genio_gioco:{...s,vessel:{hp:max,max,carried:true}}};
}
export function genieWrath(a,{outcome,outside=false,decline=false}={},refs=[]){
 const p=genieInfo(a,refs),t=turnState(a);return p?.vessel?.hp&&p.vessel.carried&&!p.state.inside&&!activePolymorph(a)&&!outside&&!decline&&!t.genieWrath&&["hit","critical"].includes(outcome)?{amount:p.pb,type:p.damageType}:null;
}
export function genieResistance(a,refs=[]){const p=genieInfo(a,refs);return p?.level>=6&&!activePolymorph(a)?p.damageType:null;}
export function elementalGift(a,refs=[]){
 const p=genieInfo(a,refs);if(!p?.type||p.level<6||!p.flightAvailable||!able(a)||actionBlock(a,"bonus"))throw Error("Dono Elementale: azione bonus, utilizzo disponibile.");
 return {...consumeTurnAction(a,"bonus"),patrono_genio_gioco:{...p.state,flightUsed:p.state.flightUsed+1,flight:100}};
}
export function enterGenieVessel(a,guests=[],refs=[]){
 const p=genieInfo(a,refs);
 if(!p?.vessel?.hp||!p.vessel.carried||p.state.used||!able(a)||actionBlock(a,"action")||!Array.isArray(guests)||guests.length>(p.level>=10?5:0)||new Set(guests.map(r=>norm(r.name))).size!==guests.length||guests.some(r=>!text(r.name)||!dist(r.distance,9)||r.visible!==true||r.willing!==true))throw Error("Recipiente: azione, una volta per riposo lungo; dal livello 10 fino a cinque creature consenzienti visibili entro 9 m.");
 return {...consumeTurnAction(a,"action"),patrono_genio_gioco:{...p.state,used:true,inside:{remaining:1200*p.pb,guests:guests.map(r=>r.name.trim()),rested:false}}};
}
export function exitGenieVessel(a,refs=[]){
 const p=genieInfo(a,refs);if(!p?.state.inside||!able(a)||actionBlock(a,"bonus"))throw Error("Esci dal recipiente con azione bonus.");
 return {...consumeTurnAction(a,"bonus"),patrono_genio_gioco:{...p.state,inside:null}};
}
export function genieSanctuaryEligible(a,refs=[]){const p=genieInfo(a,refs),inside=p?.state.inside;return Boolean(p?.level>=10&&inside&&!inside.rested&&inside.remaining>=100);}
export function sanctuaryRest(a,refs=[]){
 if(!genieSanctuaryEligible(a,refs))throw Error("Santuario: almeno dieci minuti disponibili nel recipiente, una volta per ingresso.");
 return restGame(a,"breve",refs,{genieSanctuary:true});
}
export function sanctuaryHitDieBonus(a,refs=[]){const p=genieInfo(a,refs);return p?.level>=10&&p.state.restBonus===true?p.pb:0;}
export function elapseGenie(a,rounds,rest="",sanctuary=false){
 if(a.patrono_genio_gioco==null)return {};const s=genieState(a),inside=s.inside&&s.inside.remaining>rounds?{...s.inside,remaining:s.inside.remaining-rounds,...(sanctuary?{rested:true}:{})}:null;
 return {patrono_genio_gioco:{...s,inside,restBonus:rest?Boolean(sanctuary):false,used:rest==="lungo"?false:s.used,flightUsed:rest==="lungo"?0:s.flightUsed,flight:Math.max(0,s.flight-rounds),wishWait:Math.max(0,s.wishWait-(rest==="lungo"?1:0))}};
}
export function limitedWishOptions(a,catalog,refs=[]){
 const p=genieInfo(a,refs);if(!p||p.level<14||catalog?.edition!=="2014")return [];
 return (catalog.baseSpells??[]).filter(r=>{const l=cardSpellLevel(r);return l!==null&&l>=0&&l<=6&&spellCastingTime(r).kind==="action"&&spellDefaults(r).mode&&reviewedSpellCandidates(r,catalog).length&&catalog.baseSpellAccess?.some(row=>row.spellLevel===l&&norm(row.name)===norm(r.name)&&row.classes?.length);});
}
export function limitedWishConcentrationBlock(a,card,catalog){return card&&spellDefaults(verifiedSpellMechanics(card,catalog)).concentration?concentrationStartBlock(a):"";}
export function limitedWish(a,{spell,die,id,healTarget,healRoll,damageOutcome,damageRoll}={},catalog,refs=[]){
 const p=genieInfo(a,refs),card=limitedWishOptions(a,catalog,refs).find(r=>r.name===spell),n=int(die,1,4);
 if(!p||p.state.wishWait>0||!able(a)||actionBlock(a,"action")||!card||n===null||!text(id))throw Error("Desiderio Limitato: azione, effetto di incantesimo verificato fino al 6° livello con lancio di un’azione, d4 riposi lunghi.");
 const mechanics=verifiedSpellMechanics(card,catalog),rules=spellDefaults(mechanics);if(rules.concentration)requireFreeConcentration(a);
 const patch=consumeTurnAction(a,"action"),last={name:card.name,level:cardSpellLevel(card),effect:rules.duration};
 const name=norm(card.name),healingRules={"cura ferite":{dice:1,sides:8},"cura ferite di massa":{dice:3,sides:8},"guarigione":{fixed:70}};
 if(healTarget&&healingRules[name]){const r=healingRules[name],n=r.fixed??(norm(healTarget)==="me stesso"&&giftEverLiving(a,refs)?r.dice*r.sides:int(healRoll,r.dice,r.dice*r.sides));if(n===null||!text(healTarget)||!r.fixed&&cha(a)===null)throw Error("Indica la cura effettiva del Desiderio Limitato.");const amount=Math.max(0,n+(r.fixed?0:cha(a)));last.healing=amount;last.target=healTarget.trim();if(norm(healTarget)==="me stesso")Object.assign(patch,changeVitals(a,"heal",amount));}
 const profile=mechanics?.attributes?.danno_dadi_verificati;if(damageOutcome){if(!profile||profile.per||!["attack","save","direct"].includes(profile.mode)||!int(profile.count,1,40)||![4,6,8,10,12].includes(profile.sides)||int(profile.fixed,0,100)===null)throw Error("Profilo di danno verificato non disponibile.");const valid=profile.mode==="attack"?["hit","critical","miss"]:profile.mode==="save"?["success","failure"]:["damage"];if(!valid.includes(damageOutcome))throw Error("Esito non valido.");const none=damageOutcome==="miss"||damageOutcome==="success"&&profile.saveSuccess==="none",dice=profile.count*(damageOutcome==="critical"?2:1),n=none?0:int(damageRoll,dice,dice*profile.sides);if(n===null)throw Error("Inserisci il totale effettivo dei dadi.");const raw=none?0:n+profile.fixed;last.damage=damageOutcome==="success"&&profile.saveSuccess==="half"?Math.floor(raw/2):raw;last.outcome=damageOutcome;}
 if(rules.mode!=="instant"){
  const row={id,kind:"spell",name:card.name,concentration:rules.concentration,mode:rules.mode,remaining_rounds:rules.mode==="rounds"?rules.rounds:null,duration_label:rules.duration,note:"Effetto del Desiderio Limitato"};
  const next=[...activeEffects(a),row];activeEffects({effetti_attivi:next});patch.effetti_attivi=next;if(rules.concentration)patch.prove_concentrazione=[];
 }
 return {...patch,patrono_genio_gioco:{...p.state,wishWait:n,lastWish:last}};
}
