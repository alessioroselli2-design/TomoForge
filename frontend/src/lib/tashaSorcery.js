import {lunarDefaultActive} from "./lunarSorcery";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {cardSpellLevel,activeEffects} from "./characterLivingCards";
import {changeVitals,gameVitals} from "./characterPlay";
import {normalizeRuleName as norm} from "./transformationState";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const cha=a=>int(a.car,1,30)===null?null:Math.floor((Number(a.car)-10)/2);
const pb=a=>int(a.livello,1,20)===null?null:2+Math.floor((Number(a.livello)-1)/4);
export const tashaOrigin=(a,kind,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="sorcerer"&&c.edition==="2014"&&(kind==="aberrant"?["mente aberrante","aberrant mind"]:["anima meccanica","clockwork soul"]).includes(c.sub))??null;
const originKind=(a,refs=[])=>tashaOrigin(a,"aberrant",refs)?"aberrant":tashaOrigin(a,"clockwork",refs)?"clockwork":null;
const empty=()=>({version:1,replacements:[],replacedAt:0,telepathy:null,revelation:null,implosionUsed:false,balanceUsed:0,ward:null,trance:0,tranceUsed:false,cavalcadeUsed:false,last:null});
const forms=["sight","flight","swim","flexible"];
export function tashaSorceryState(a){
 const s=a.origini_tasha_stregone_gioco;if(s==null)return empty();
 if(s.version!==1||!Array.isArray(s.replacements)||s.replacements.length>11||s.replacements.some(r=>!text(r.original)||!text(r.name)||int(r.level,0,5)===null)||new Set(s.replacements.map(r=>key(r.original))).size!==s.replacements.length||int(s.replacedAt,0,20)===null||int(s.balanceUsed,0,6)===null||int(s.trance,0,10)===null||["implosionUsed","tranceUsed","cavalcadeUsed"].some(k=>typeof s[k]!=="boolean")||
 s.telepathy&&(!text(s.telepathy.target)||int(s.telepathy.remaining,1,200)===null||!dist(s.telepathy.range,15))||
 s.revelation&&(int(s.revelation.remaining,1,100)===null||!Array.isArray(s.revelation.options)||!s.revelation.options.length||new Set(s.revelation.options).size!==s.revelation.options.length||s.revelation.options.some(k=>!forms.includes(k)))||
 s.ward&&(!text(s.ward.target)||typeof s.ward.self!=="boolean"||int(s.ward.dice,1,5)===null))throw Error("Registro Origini di Tasha non riconosciuto.");
 return s;
}
const patch=s=>({origini_tasha_stregone_gioco:s});
export function tashaSorceryInfo(a,refs=[]){
 const kind=originKind(a,refs);if(!kind)return null;const c=tashaOrigin(a,kind,refs),pool=classFeatures(a,refs).find(r=>r.id==="sorcery"),bonus=cha(a),proficiency=pb(a);
 return {kind,level:c.level,state:tashaSorceryState(a),pool,points:pool?featurePool(a,pool).available:0,proficiency,dc:bonus===null||proficiency===null?null:8+bonus+proficiency,range:Math.max(1,bonus??1)*1.5};
}
const spend=(a,p,n)=>{if(!p.pool||p.points<n)throw Error("Punti Stregoneria insufficienti.");return adjustClassPool(a,p.pool,n);};
const kindForSub=s=>["mente aberrante","aberrant mind"].includes(key(s))?"aberrant":["anima meccanica","clockwork soul"].includes(key(s))?"clockwork":null;
export function tashaOriginRows(a,catalog,refs=[]){
 const kind=originKind(a,refs),c=kind&&tashaOrigin(a,kind,refs);
 if(!c||catalog?.edition!=="2014")return [];
 return (catalog.spellAccess??[]).filter(r=>r.originBonus===true&&r.source?.edition==="2014"&&r.source?.verification==="owner_table_visual_20261231"&&key(r.parent)==="stregone"&&kindForSub(r.subclass)===kind&&int(r.spellLevel,0,5)!==null&&int(r.classLevel,1,c.level)!==null);
}
export function tashaDefaultActive(a,row,options={}){
 if(!row.originBonus)return true;
 if(key(row.subclass)==="stregoneria lunare")return lunarDefaultActive(a,row,options);
 return (!options.originCard||reviewedSpellCandidates(options.originCard,options.catalog).length>0)&&tashaOriginRows(a,options.catalog,options.sourceRefs).some(r=>r.id===row.id&&key(r.name)===key(row.name)&&r.spellLevel===row.spellLevel)&&!tashaSorceryState(a).replacements.some(r=>key(r.original)===key(row.name)&&r.level===row.spellLevel);
}
const sources=(catalog)=>[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])];
const matchCard=(catalog,name,level)=>sources(catalog).find(r=>key(r.name)===key(name)&&cardSpellLevel(r)===level&&reviewedSpellCandidates(r,catalog).length);
export function tashaBonusList(a,catalog,refs=[]){
 const rows=tashaOriginRows(a,catalog,refs);if(!rows.length)return [];
 const s=tashaSorceryState(a);
 return rows.map(r=>{const replacement=s.replacements.find(v=>key(v.original)===key(r.name)&&v.level===r.spellLevel);const name=replacement?.name??r.name;const card=matchCard(catalog,name,r.spellLevel);return {...r,original:r.name,name,replaced:Boolean(replacement),card};});
}
export function tashaOriginKnown(a,card,options={}){
 if(!card?.name)return false;const rows=tashaOriginRows(a,options.catalog,options.sourceRefs);if(!rows.length)return false;
 const s=tashaSorceryState(a),level=cardSpellLevel(card),match=rows.some(r=>r.spellLevel===level&&key(s.replacements.find(v=>key(v.original)===key(r.name)&&v.level===level)?.name??r.name)===key(card.name));
 return match&&reviewedSpellCandidates(card,options.catalog).length>0;
}
export function tashaReplacementOptions(a,original,catalog,refs=[]){
 const p=tashaSorceryInfo(a,refs),rows=tashaBonusList(a,catalog,refs),entry=rows.find(r=>key(r.original)===key(original));
 if(!p||p.level<2||p.state.replacedAt>=p.level||!entry)return [];
 const allowed=p.kind==="aberrant"?["divinazione","ammaliamento","divination","enchantment"]:["abiurazione","trasmutazione","abjuration","transmutation"];
 const seen=new Set(),existing=new Set(rows.map(r=>key(r.name)));
 return sources(catalog).filter(card=>{
  const k=key(card.name),level=cardSpellLevel(card);if(seen.has(k)||existing.has(k)||level!==entry.spellLevel||!reviewedSpellCandidates(card,catalog).length)return false;
  const school=key(verifiedSpellMechanics(card,catalog)?.attributes?.scuola);
  const indexed=(catalog.baseSpellAccess??[]).find(r=>key(r.name)===k&&r.spellLevel===level);
  if(!allowed.includes(school)||!indexed?.classes?.some(id=>["sorcerer","warlock","wizard"].includes(id)))return false;
  seen.add(k);return true;
 });
}
export function replaceTashaSpell(a,{original,name}={},catalog,refs=[]){
 const p=tashaSorceryInfo(a,refs),entry=tashaBonusList(a,catalog,refs).find(r=>key(r.original)===key(original)),card=tashaReplacementOptions(a,original,catalog,refs).find(r=>key(r.name)===key(name));
 if(!p||!entry||!card)throw Error("Sostituzione: un incantesimo aggiuntivo dello stesso livello, scuola e lista consentite, dopo un livello da Stregone.");
 const previous=p.state.replacements.filter(r=>key(r.original)!==key(entry.original));
 return patch({...p.state,replacedAt:p.level,replacements:key(card.name)===key(entry.original)?previous:[...previous,{original:entry.original,name:card.name,level:entry.spellLevel}]});
}
export function psionicGrant(a,card,options={}){
 const p=tashaSorceryInfo(a,options.sourceRefs),level=cardSpellLevel(card);
 if(p?.kind!=="aberrant"||p.level<6||level===null||level<1||!tashaOriginKnown(a,card,options)||!p.pool)return null;
 const components=verifiedSpellMechanics(card,options.catalog)?.attributes?.casting_components_verified;
 const verified=components&&typeof components.material==="boolean"&&(!components.material||components.materialExempt===true||typeof components.materialConsumed==="boolean");
 return {feature:p.pool,total:Math.floor(p.pool.total/level),available:Math.floor(p.points/level),cost:level,psionic:true,componentVerified:Boolean(verified),consumed:components?.materialConsumed===true};
}
export function psionicCastBlock(a,card,options={}){
 const grant=psionicGrant(a,card,options);
 if(!grant||!options.specialCast||options.freeFeature!=="sorcery")return "";
 if(!grant.componentVerified)return "Stregoneria Psionica: componenti non verificate dal manuale; il lancio normale rimane disponibile.";
 if(grant.consumed&&options.psionicMaterialSupplied!==true)return "Questo incantesimo consuma effettivamente una componente materiale: registrane la disponibilità.";
 return "";
}
export function startTelepathy(a,{target,distance,language}={},refs=[]){
 const p=tashaSorceryInfo(a,refs);if(p?.kind!=="aberrant"||!able(a)||actionBlock(a,"bonus")||!text(target)||!dist(distance,9)||!text(language))throw Error("Conversazione Telepatica: creatura entro 9 m, azione bonus e lingua comune per comunicare.");
 return {...consumeTurnAction(a,"bonus"),...patch({...p.state,telepathy:{target:target.trim(),language:language.trim(),remaining:10*p.level,range:p.range}})};
}
export function psychicDefense(a,refs=[]){return Boolean(tashaOrigin(a,"aberrant",refs)?.level>=6);}
export function revealFlesh(a,options,refs=[]){
 const p=tashaSorceryInfo(a,refs);if(p?.kind!=="aberrant"||p.level<14||!able(a)||actionBlock(a,"bonus")||!Array.isArray(options)||!options.length||options.length>4||new Set(options).size!==options.length||options.some(k=>!forms.includes(k)))throw Error("Rivelazione della Carne: seleziona benefici distinti, un punto stregoneria ciascuno, azione bonus.");
 return {...consumeTurnAction(a,"bonus"),...spend(a,p,options.length),...patch({...p.state,revelation:{options:[...options],remaining:100}})};
}
export function fleshActive(a,option,refs=[]){return Boolean(tashaOrigin(a,"aberrant",refs)?.level>=14&&tashaSorceryState(a).revelation?.options.includes(option)&&!activePolymorph(a));}
export function escapeFlesh(a,{effect,distance,nonmagical}={},refs=[]){
 const actual=activeEffects(a).find(r=>r.id===effect&&r.kind==="condition"&&["afferrato","afferrata","grappled","trattenuto","trattenuta","restrained"].includes(key(r.name)));
 if(!fleshActive(a,"flexible",refs)||!able(a)||!actual||!dist(distance,1000)||Number(distance)<1.5||(!["afferrato","afferrata","grappled"].includes(key(actual.name))&&nonmagical!==true))throw Error("Rivelazione della Carne: condizione effettiva non magica o presa, almeno 1,5 m di movimento disponibile.");
 return {effetti_attivi:activeEffects(a).filter(r=>r!==actual&&r.id!==actual.id),...patch({...tashaSorceryState(a),last:{kind:"escape",condition:actual.name,movement:1.5}})};
}
const saving=(v,dc)=>{const d1=int(v.d1,1,20),d2=int(v.d2,1,20),bonus=int(v.modifier,-30,30),mode=v.mode??"normal";if(dc===null||d1===null||bonus===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&d2===null)throw Error("Registra i risultati effettivi del TS Forza.");const natural=mode==="advantage"?Math.max(d1,d2):mode==="disadvantage"?Math.min(d1,d2):d1;return {total:natural+bonus,success:natural+bonus>=dc};};
export function warpImplosion(a,{destination,distance,visible,unoccupied,rolls,targets}={},refs=[]){
 const p=tashaSorceryInfo(a,refs),valid=Array.isArray(rolls)&&rolls.length===3&&rolls.every(v=>int(v,1,10)!==null);
 if(p?.kind!=="aberrant"||p.level<18||!able(a)||actionBlock(a,"action")||!text(destination)||!dist(distance,36)||visible!==true||unoccupied!==true||!valid||!Array.isArray(targets)||targets.length>60||new Set(targets.map(v=>key(v.target))).size!==targets.length||targets.some(v=>!text(v.target)||!dist(v.distance,9)))throw Error("Implosione Distorcente: spazio libero visibile entro 36 m, creature effettive entro 9 m dal punto di partenza e 3d10.");
 const amount=rolls.reduce((n,v)=>n+Number(v),0),results=targets.map(v=>{const save=saving(v,p.dc);return {target:v.target.trim(),...save,damage:save.success?Math.floor(amount/2):amount,pull:!save.success};});
 return {...consumeTurnAction(a,"action"),...(p.state.implosionUsed?spend(a,p,5):{}),...patch({...p.state,implosionUsed:true,last:{kind:"implosion",destination:destination.trim(),distance:Number(distance),results}})};
}
export function restoreBalance(a,{target,self=false,distance,visible,mode,beforeRoll}={},refs=[]){
 const p=tashaSorceryInfo(a,refs);if(p?.kind!=="clockwork"||p.proficiency===null||p.state.balanceUsed>=p.proficiency||!able(a)||actionBlock(a,"reaction")||typeof self!=="boolean"||!self&&(!text(target)||!dist(distance,9)||visible!==true)||!["advantage","disadvantage"].includes(mode)||beforeRoll!==true)throw Error("Ripristino dell’Equilibrio: reazione prima del tiro con vantaggio o svantaggio, creatura visibile entro 9 m.");
 return {...consumeTurnAction(a,"reaction"),...patch({...p.state,balanceUsed:p.state.balanceUsed+1,last:{kind:"balance",target:self?"Me stesso":target.trim(),mode}})};
}
export function createBastion(a,{target,self=false,distance,visible,dice}={},refs=[]){
 const p=tashaSorceryInfo(a,refs),n=int(dice,1,5);if(p?.kind!=="clockwork"||p.level<6||n===null||!able(a)||actionBlock(a,"action")||typeof self!=="boolean"||!self&&(!text(target)||!dist(distance,9)||visible!==true))throw Error("Bastione della Legge: azione, 1–5 punti stregoneria, te stesso o una creatura visibile entro 9 m.");
 return {...consumeTurnAction(a,"action"),...spend(a,p,n),...patch({...p.state,ward:{target:self?"Me stesso":target.trim(),self,dice:n}})};
}
export function spendBastionDice(a,{self=false,target,damage,rolls}={},refs=[]){
 const p=tashaSorceryInfo(a,refs),w=p?.kind==="clockwork"?p.state.ward:null,n=int(damage,1,9999);
 if(!w||w.self!==self||!self&&key(target)!==key(w.target)||n===null||!Array.isArray(rolls)||!rolls.length||rolls.length>w.dice||rolls.some(v=>int(v,1,8)===null))throw Error("Bastione: danno effettivo alla creatura protetta e risultati dei d8 ancora disponibili.");
 const reduction=Math.min(n,rolls.reduce((v,r)=>v+Number(r),0)),left=w.dice-rolls.length;
 return {damage:n-reduction,reduction,patch:patch({...p.state,ward:left?{...w,dice:left}:null,last:{kind:"bastion",target:w.target,damage:n,reduction,remaining:left}})};
}
export function tranceActive(a,refs=[]){return Boolean(tashaOrigin(a,"clockwork",refs)?.level>=14&&tashaSorceryState(a).trance>0&&!activePolymorph(a));}
export function tranceDie(a,die,refs=[]){return tranceActive(a,refs)?Math.max(10,die):die;}
export function startTrance(a,refs=[]){
 const p=tashaSorceryInfo(a,refs);if(p?.kind!=="clockwork"||p.level<14||!able(a)||actionBlock(a,"bonus"))throw Error("Trance dell’Ordine: azione bonus disponibile.");
 return {...consumeTurnAction(a,"bonus"),...(p.state.tranceUsed?spend(a,p,5):{}),...patch({...p.state,tranceUsed:true,trance:10})};
}
export function clockworkCavalcade(a,{selfHeal=0,allies=[],repairs=[],selfEffects=[],otherEffects=[]}={},catalog,refs=[]){
 const p=tashaSorceryInfo(a,refs),hp=gameVitals(a),own=int(selfHeal,0,100);
 if(p?.kind!=="clockwork"||p.level<18||!able(a)||actionBlock(a,"action")||own===null||own>hp.max-hp.current||!Array.isArray(allies)||allies.length>60||new Set(allies.map(r=>key(r.target))).size!==allies.length||allies.some(r=>!text(r.target)||r.inside!==true||int(r.amount,1,100)===null)||own+allies.reduce((n,r)=>n+Number(r.amount),0)>100||!Array.isArray(repairs)||repairs.length>60||repairs.some(r=>!text(r.name)||r.entirelyInside!==true)||!Array.isArray(selfEffects)||!Array.isArray(otherEffects)||otherEffects.length>100)throw Error("Cavalleria Meccanica: azione, massimo 100 PF nel cubo di 9 m, oggetti interamente nel cubo.");
 const effects=activeEffects(a);
 if(new Set(selfEffects).size!==selfEffects.length||selfEffects.some(id=>!effects.some(e=>e.id===id&&e.kind==="spell"&&(e.cast_level===undefined||int(e.cast_level,0,6)!==null)&&sources(catalog).some(c=>key(c.name)===key(e.name)&&cardSpellLevel(c)<=6&&cardSpellLevel(c)!==null&&reviewedSpellCandidates(c,catalog).length)))||otherEffects.some(r=>!text(r.target)||r.inside!==true||!text(r.name)||r.castLevel!==undefined&&int(r.castLevel,0,6)===null||!sources(catalog).some(c=>key(c.name)===key(r.name)&&cardSpellLevel(c)!==null&&cardSpellLevel(c)<=6&&(r.castLevel===undefined||Number(r.castLevel)>=cardSpellLevel(c))&&reviewedSpellCandidates(c,catalog).length)))throw Error("Cavalleria: solo incantesimi attivi verificati di livello massimo 6, su bersagli effettivi nel cubo.");
 const ownPatch=own?changeVitals(a,"heal",own,{sourceRefs:refs}):{};
 const effectPatch=selfEffects.length?{effetti_attivi:effects.filter(e=>!selfEffects.includes(e.id)),prove_concentrazione:(a.prove_concentrazione??[]).filter(r=>!selfEffects.includes(r.effect))}:{};
 return {...consumeTurnAction(a,"action"),...(p.state.cavalcadeUsed?spend(a,p,7):{}),...ownPatch,...effectPatch,...patch({...p.state,cavalcadeUsed:true,last:{kind:"cavalcade",selfHeal:own,allies:allies.map(r=>({target:r.target.trim(),amount:Number(r.amount)})),repairs:repairs.map(r=>r.name.trim()),ended:[...effects.filter(e=>selfEffects.includes(e.id)).map(e=>({target:"Me stesso",name:e.name})),...otherEffects.map(r=>({target:r.target.trim(),name:r.name.trim()}))]}})};
}
export function elapseTashaSorcery(a,rounds,rest=""){
 if(a.origini_tasha_stregone_gioco==null)return {};const s=tashaSorceryState(a),long=rest==="lungo";
 return patch({...s,telepathy:s.telepathy&&able(a)&&s.telepathy.remaining>rounds?{...s.telepathy,remaining:s.telepathy.remaining-rounds}:null,revelation:s.revelation&&s.revelation.remaining>rounds?{...s.revelation,remaining:s.revelation.remaining-rounds}:null,trance:Math.max(0,s.trance-rounds),...(long?{balanceUsed:0,ward:null,implosionUsed:false,tranceUsed:false,cavalcadeUsed:false}:{})});
}
export function endTelepathyOnIncapacity(a){return a.origini_tasha_stregone_gioco?.telepathy?patch({...tashaSorceryState(a),telepathy:null}):{};}
