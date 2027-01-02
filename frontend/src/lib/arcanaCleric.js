import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {consumeTurnAction,turnState} from "./turnActions";
// Sword Coast Adventurer's Guide, Italian owner edition pp.125–126.
// Only verified Wizard-list cards may be chosen for these permanent grants.
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
const levelOf=c=>{const s=String(c?.attributes?.livello??"").trim().toLowerCase();return s==="trucchetto"?0:/^[0-9]$/.test(s)?Number(s):null;};
const source={title:"Guida degli Avventurieri alla Costa della Spada",page:126,physicalPage:128,edition:"2014"};
export const arcanaCleric=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="cleric"&&c.edition==="2014"&&["dominio dell arcano","arcana domain"].includes(key(c.sub)))??null;
export function arcanaState(a){
 const s=a.dominio_arcano_gioco;if(s==null)return {version:1,cantrips:[],mastery:[],abjured:[]};
 const validRow=r=>r&&text(r.name)&&typeof r.id==="string"&&r.id&&Number.isInteger(r.level);
 if(s.version!==1||!Array.isArray(s.cantrips)||s.cantrips.length>2||s.cantrips.some(r=>!validRow(r)||r.level!==0)||new Set(s.cantrips.map(r=>key(r.name))).size!==s.cantrips.length||!Array.isArray(s.mastery)||s.mastery.length>4||s.mastery.some(r=>!validRow(r)||r.level<6||r.level>9)||new Set(s.mastery.map(r=>r.level)).size!==s.mastery.length||!Array.isArray(s.abjured)||s.abjured.length>50||s.abjured.some(r=>!text(r.target)||!["turned","banished"].includes(r.kind)||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>10))throw Error("Registro Dominio dell’Arcano non riconosciuto.");
 return s;
}
const patch=s=>({dominio_arcano_gioco:s});
export function arcanaSpellChoices(a,catalog,level,refs=[]){
 const c=arcanaCleric(a,refs);if(!c||catalog?.edition!=="2014"||level!==0&&(!(c.level>=17)||![6,7,8,9].includes(level)))return [];
 return [...new Map((catalog.baseSpells||[]).filter(r=>typeof r.id==="string"&&r.id&&levelOf(r)===level&&reviewedSpellCandidates(r,catalog).length&&(catalog.baseSpellAccess||[]).some(x=>x.spellLevel===level&&key(x.name)===key(r.name)&&x.classes?.includes("wizard"))).map(r=>[key(r.name),r])).values()];
}
export function chooseArcanaCantrips(a,ids,catalog,refs=[]){
 const c=arcanaCleric(a,refs),s=arcanaState(a),choices=arcanaSpellChoices(a,catalog,0,refs);
 if(!c||s.cantrips.length||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||ids.some(id=>!choices.some(r=>r.id===id)))throw Error("Iniziato Arcano: scegli due trucchetti verificati distinti della lista del Mago.");
 return patch({...s,cantrips:ids.map(id=>({id,name:choices.find(r=>r.id===id).name,level:0}))});
}
export function chooseArcanaMastery(a,ids,catalog,refs=[]){
 const c=arcanaCleric(a,refs),s=arcanaState(a);
 if(!c||c.level<17||s.mastery.length||!ids||Object.keys(ids).length!==4||[6,7,8,9].some(l=>!arcanaSpellChoices(a,catalog,l,refs).some(r=>r.id===ids[l])))throw Error("Maestria nell’Arcano: scegli un incantesimo verificato da Mago per ciascuno dei livelli 6°, 7°, 8°, 9°.");
 return patch({...s,mastery:[6,7,8,9].map(level=>({id:ids[level],name:arcanaSpellChoices(a,catalog,level,refs).find(r=>r.id===ids[level]).name,level}))});
}
export function arcanaGrantedCantrip(a,card,options={}){
 const c=arcanaCleric(a,options.sourceRefs);if(!c||levelOf(card)!==0||!reviewedSpellCandidates(card,options.catalog).length)return false;
 return arcanaState(a).cantrips.some(r=>key(r.name)===key(card.name)&&arcanaSpellChoices(a,options.catalog,0,options.sourceRefs).some(x=>x.id===r.id&&key(x.name)===key(r.name)));
}
export function arcanaMasteryAccess(a,card,level,options={}){
 const c=arcanaCleric(a,options.sourceRefs);if(!c||c.level<17||![6,7,8,9].includes(level)||levelOf(card)!==level||!reviewedSpellCandidates(card,options.catalog).length)return [];
 const r=arcanaState(a).mastery.find(r=>r.level===level&&key(r.name)===key(card.name)&&arcanaSpellChoices(a,options.catalog,level,options.sourceRefs).some(x=>x.id===r.id&&key(x.name)===key(r.name)));
 return r?[{id:r.id,name:r.name,parent:"Chierico",subclass:"Dominio dell’Arcano",classLevel:17,spellLevel:level,mode:"prepared",source,tableKind:"reviewedFeature"}]:[];
}
export function arcanaSpellDisplay(a,refs=[]){const c=arcanaCleric(a,refs);if(!c)return [];const s=arcanaState(a);return [...s.cantrips,...(c.level>=17?s.mastery:[])].map(r=>r.name+" · Arcano");}
export function arcanaInfo(a,refs=[]){
 const c=arcanaCleric(a,refs),wis=int(a.sag,1,30),level=int(a.livello,1,20);if(!c||wis===null||level===null)return null;
 const f=classFeatures(a,refs).find(r=>r.id==="channel"),pb=2+Math.floor((level-1)/4),mod=Math.floor((wis-10)/2);
 return {level:c.level,dc:8+pb+mod,pb,mod,threshold:c.level>=17?4:c.level>=14?3:c.level>=11?2:c.level>=8?1:c.level>=5?0.5:null,state:arcanaState(a),channel:f,uses:f?featurePool(a,f).available:0};
}
const crOf=v=>({"1/8":.125,"1/4":.25,"1/2":.5}[String(v).trim()]??dist(v,30));
export function arcaneAbjuration(a,{target,kind,distance,hearsOrSees,symbol,saveTotal,onNativePlane,cr}={},refs=[]){
 const p=arcanaInfo(a,refs),save=int(saveTotal,-20,99),rating=crOf(cr);
 if(!p||p.level<2||!p.channel||!p.uses||classIncapacitated(a)||!text(target)||!["celestial","elemental","fey","fiend"].includes(kind)||dist(distance,9)===null||hearsOrSees!==true||symbol!==true||save===null||p.threshold!==null&&(typeof onNativePlane!=="boolean"||!onNativePlane&&rating===null))throw Error("Abiurazione Arcana: simbolo sacro, creatura ultraterrena entro 9 m che vede o sente, TS Saggezza e dati di esilio.");
 const success=save>=p.dc,banished=!success&&p.threshold!==null&&onNativePlane===false&&rating<=p.threshold,kindOfEffect=banished?"banished":"turned",t=target.trim(),event={target:t,dc:p.dc,save,success,...(!success?{kind:kindOfEffect,remaining:10}:{})};
 const current=p.state.abjured.filter(r=>success||key(r.target)!==key(t));
 if(!success&&current.length>=50)throw Error("Limite bersagli attivi.");
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,p.channel,1),...patch({...p.state,abjured:success?current:[...current,{target:t,kind:kindOfEffect,remaining:10}],lastAbjuration:event})};
}
export function endArcanaTurnByDamage(a,{target,damage}={},refs=[]){
 const p=arcanaInfo(a,refs);if(!p||!p.state.abjured.some(r=>key(r.target)===key(target)&&r.kind==="turned")||int(damage,1,9999)===null)throw Error("Danno effettivo a una creatura scacciata richiesto.");
 return patch({...p.state,abjured:p.state.abjured.filter(r=>key(r.target)!==key(target)||r.kind!=="turned")});
}
export function arcanaBreakOptions(a,catalog,slotLevel,refs=[]){
 const c=arcanaCleric(a,refs);if(!c||c.level<6||catalog?.edition!=="2014"||int(slotLevel,1,9)===null)return [];
 return [...new Map([...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])].filter(r=>levelOf(r)>=1&&levelOf(r)<=slotLevel&&reviewedSpellCandidates(r,catalog).length).map(r=>[key(r.name),r])).values()];
}
export function arcanaSpellBreaker(a,{healing,slotLevel,healTarget,ally,missingHP,spellId,effectLevel,effectActive,spentSlot,catalog,sourceRefs}={}){
 const p=arcanaInfo(a,sourceRefs),slot=int(slotLevel,1,9),missing=int(missingHP,1,9999),amount=int(healing,1,9999),effect=int(effectLevel,1,9),selected=arcanaBreakOptions(a,catalog,slot,sourceRefs).find(r=>r.id===spellId);
 if(!p||p.level<6||slot===null||missing===null||amount===null||healTarget!=="ally"||!text(ally)||effectActive!==true||spentSlot!==true||!selected||!text(ally)||effect===null||effect<levelOf(selected)||effect>slot)throw Error("Spezzaincantesimi: cura effettiva di un alleato con slot, incantesimo attivo di livello non superiore allo slot curativo.");
 return patch({...p.state,lastBreak:{ally:ally.trim(),spell:selected.name,level:effect,slot,restored:Math.min(amount,missing),round:turnState(a).round}});
}
export function elapseArcana(a,rounds=1){if(a.dominio_arcano_gioco==null)return {};const s=arcanaState(a);return patch({...s,abjured:s.abjured.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))});}
export function restArcana(a){if(a.dominio_arcano_gioco==null)return {};return patch({...arcanaState(a),abjured:[]});}
