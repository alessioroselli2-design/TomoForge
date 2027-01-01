import {removeStyleCantrips} from "./styleCantrips";
import {martialTalent,updateMartialTalent} from "./martialTalentRules";
// The 2014 PHB choices are independent class-level grants, not a
// single total-level slot. Duplicate styles never stack.
import {gameClassContexts,classState,classIncapacitated} from "./classFeatures";
import {equipmentState} from "./characterEquipment";
import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,actionBlock,consumeTurnAction} from "./turnActions";
import {pactBlade} from "./warlockPacts";
const options={
 archery:{name:"Tiro con l’Arco"},defense:{name:"Difesa"},dueling:{name:"Duellare"},
 greatweapon:{name:"Combattere con Armi Possenti"},protection:{name:"Protezione"},twoWeapon:{name:"Combattere con Due Armi"},
 "blind-fighting":{name:"Combattere alla Cieca"},"thrown-weapon":{name:"Combattere con Armi da Lancio"},"unarmed-fighting":{name:"Combattere Disarmato"},interception:{name:"Intercettazione"},"druidic-warrior":{name:"Guerriero Druidico"},"blessed-warrior":{name:"Guerriero Benedetto"},"superior-technique":{name:"Tecnica Superiore"}
};
const base=["archery","defense","dueling","greatweapon","protection","twoWeapon"];
const fighter=[...base,"blind-fighting","thrown-weapon","unarmed-fighting","interception","superior-technique"];
const paladin=["defense","dueling","greatweapon","protection","blind-fighting","interception","blessed-warrior"];
const ranger=["archery","defense","dueling","twoWeapon","blind-fighting","thrown-weapon","druidic-warrior"];
export const fighterStyleOptions=()=>fighter.map(id=>({id,name:options[id].name}));
export const fightingStyleLabel=id=>options[id]?.name??id;
export function fightingStyleGrants(a,refs=[]){
 const rows=[];
 for(const c of gameClassContexts(a,refs).filter(c=>c.edition==="2014")){
  if(c.id==="fighter"){rows.push({id:"fighter-1",name:"Guerriero · livello 1",choices:fighter});if(c.level>=10&&["campione","champion"].includes(c.sub))rows.push({id:"fighter-10",name:"Campione · livello 10",choices:fighter});}
  if(c.id==="paladin"&&c.level>=2)rows.push({id:"paladin-2",name:"Paladino · livello 2",choices:paladin});
  if(c.id==="ranger"&&c.level>=2)rows.push({id:"ranger-2",name:"Ranger · livello 2",choices:ranger});
  if(c.id==="bard"&&c.level>=3&&c.sub==="collegio delle spade")rows.push({id:"bard-3",name:"Collegio delle Spade · livello 3",choices:["dueling","twoWeapon"]});
 }
 if(gameRuleset(a,refs)==="2014"&&martialTalent(a,"fighting-initiate"))rows.push({id:"feat-fighting-initiate",name:"Rudimenti da Guerriero",choices:fighter});
 return rows;
}
const martialASI={fighter:[4,6,8,12,14,16,19],ranger:[4,8,12,16,19],paladin:[4,8,12,16,19]};
const classStyles=id=>({fighter,ranger,paladin})[id]??[];
// A style can come from a different class. The optional martial training
// replacement is authorized by the advancing class's table, without
// changing the original grant or granting a second simultaneous style.
function validStyleOverrides(a,refs=[]){
 const current=gameClassContexts(a,refs),grants=fightingStyleGrants(a,refs),rows=classState(a).items["fighting-style-overrides"]??[],seen=new Set();
 return rows.flatMap(r=>{const [grant,cls,raw,style,...rest]=r.split(":"),at=Number(raw),c=current.find(v=>v.id===cls&&v.edition==="2014");if(rest.length||seen.has(grant)||!grants.some(g=>g.id===grant)||!c||c.level<at||!martialASI[cls]?.includes(at)||!classStyles(cls).includes(style))return [];seen.add(grant);return [{grant,cls,at,style}];});
}
export function martialVersatilityOptions(a,className,nextLevel,refs=[]){
 const c=gameClassContexts(a,refs).find(r=>r.name===className&&r.edition==="2014"&&r.level+1===Number(nextLevel)&&martialASI[r.id]?.includes(Number(nextLevel)));
 if(!c)return {from:[],to:[]};
 const chosen=fightingStyleSelections(a,refs),grants=fightingStyleGrants(a,refs);
 return {cls:c.id,from:chosen.map(r=>({...r,name:fightingStyleLabel(r.style)+" · "+grants.find(g=>g.id===r.grant)?.name})),to:classStyles(c.id).filter(style=>!chosen.some(r=>r.style===style)).map(id=>({id,name:fightingStyleLabel(id)}))};
}
export function martialVersatilityPatch(a,className,nextLevel,choice={},refs=[]){
 if(!choice.styleFrom&&!choice.styleTo)return {};
 const p=martialVersatilityOptions(a,className,nextLevel,refs),from=p.from.find(r=>r.grant===choice.styleFrom),to=p.to.find(r=>r.id===choice.styleTo);
 if(!from||!to)throw Error("Versatilità Marziale: scegli uno stile conosciuto e uno diverso della classe che avanza, al livello di aumento di caratteristica.");
 const s=classState(a),chosen=fightingStyleSelections(a,refs),overrides=validStyleOverrides(a,refs).filter(r=>r.grant!==from.grant);
 return {...removeStyleCantrips(a,from.style),privilegi_classe_gioco:{...s,items:{...s.items,"fighting-styles":chosen.map(r=>r.grant+":"+(r.grant===from.grant?to.id:r.style)),"fighting-style-overrides":[...overrides.map(r=>[r.grant,r.cls,r.at,r.style].join(":")),[from.grant,p.cls,nextLevel,to.id].join(":")],...(from.style==="superior-technique"?{"battle-technique":[]}: {})}}};
}
// Tasha p.80: Fighting Initiate can replace the style on any actual
// Ability Score Improvement, even when the advancing class is not martial.
export function fightingInitiateReplacementOptions(a,refs=[]){
 const selected=fightingStyleSelections(a,refs);
 const from=selected.find(r=>r.grant==="feat-fighting-initiate");
 return {from:from?.style??null,to:from?fighterStyleOptions().filter(r=>!selected.some(v=>v.style===r.id)):[]};
}
export function fightingInitiateReplacementPatch(a,style,refs=[]){
 const p=fightingInitiateReplacementOptions(a,refs),selected=fightingStyleSelections(a,refs);
 if(!p.from||!p.to.some(r=>r.id===style))throw Error("Rudimenti da Guerriero: scegli uno stile diverso, non già posseduto.");
 const grant="feat-fighting-initiate",s=classState(a);
 return {...removeStyleCantrips(a,p.from),...updateMartialTalent(a,"fighting-initiate",{stile:style}),privilegi_classe_gioco:{...s,items:{...s.items,"fighting-styles":selected.map(r=>r.grant+":"+(r.grant===grant?style:r.style)),"fighting-style-overrides":(s.items["fighting-style-overrides"]??[]).filter(r=>!r.startsWith(grant+":"))}}};
}
export function fightingStyleSelections(a,refs=[]){
 const grants=fightingStyleGrants(a,refs);
 if(!grants.length)return [];
 const stored=classState(a).items["fighting-styles"]??[],feat=martialTalent(a,"fighting-initiate"),saved=feat?.stile&&!stored.some(x=>x.startsWith("feat-fighting-initiate:"))?[...stored,"feat-fighting-initiate:"+feat.stile]:stored,used=new Set(),styles=new Set(),result=[],overrides=validStyleOverrides(a,refs);
 for(const r of saved){
  const [grant,style,...rest]=r.split(":");
  if(rest.length||used.has(grant)||styles.has(style)||!grants.some(g=>g.id===grant&&(g.choices.includes(style)||overrides.some(r=>r.grant===grant&&r.style===style))))continue;
  used.add(grant);styles.add(style);result.push({grant,style});
 }
 return result;
}
export function hasFightingStyle(a,style,refs=[]){return fightingStyleSelections(a,refs).some(r=>r.style===style);}
export function selectFightingStyle(a,grant,style,refs=[]){
 const chosen=fightingStyleSelections(a,refs),g=fightingStyleGrants(a,refs).find(r=>r.id===grant);
 if(!g||!g.choices.includes(style)||chosen.some(r=>r.grant===grant||r.style===style))throw Error("Stile non disponibile o già appreso.");
 const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"fighting-styles":[...chosen.map(r=>r.grant+":"+r.style),grant+":"+style]}}};
}
export function actualShield(a,catalog,dynamic){
 if(dynamic?.status==="ready"&&dynamic.rows?.some(r=>r.kind==="shield"&&["main","off"].includes(r.slot)))return true;
 if(catalog?.edition!=="2014")return false;
 const held=equipmentState(a);
 return ["main","off"].some(k=>held[k]&&(catalog.gear||[]).some(r=>r.kind==="shield"&&r.source?.edition==="2014"&&norm(r.name)===norm(held[k].name)));
}
export function protectionAvailable(a,catalog,dynamic,refs=[]){
 return hasFightingStyle(a,"protection",refs)&&!classIncapacitated(a)&&!actionBlock(a,"reaction")&&actualShield(a,catalog,dynamic);
}
export function recordProtection(a,catalog,dynamic,{targetDistance,attackerVisible,targetSelf}={},refs=[]){
 if(!protectionAvailable(a,catalog,dynamic,refs)||targetDistance==null||targetDistance===""||!Number.isFinite(Number(targetDistance))||Number(targetDistance)<0||Number(targetDistance)>1.5||attackerVisible!==true||targetSelf!==false)throw Error("Protezione richiede lo scudo impugnato, una reazione, un aggressore visibile e un altro bersaglio entro 1,5 m da te.");
 const patch=consumeTurnAction(a,"reaction");return {...patch,turno_gioco:{...patch.turno_gioco,protectedAttack:true}};
}
export function fightingStyleAttack(a,w,mode,grip,catalog,bonusFeature,refs=[]){
 const style=s=>hasFightingStyle(a,s,refs),ranged=w?.category?.endsWith("_distanza"),melee=w?.category?.endsWith("_mischia");
 let attack=0,damage=0,rerollWeaponDice=false;const notes=[];
 if(style("thrown-weapon")&&w?.thrown&&mode==="ranged"){damage+=2;notes.push("Combattere con Armi da Lancio: estrazione durante l’attacco");}
 if(style("archery")&&ranged&&mode==="ranged"){attack+=2;notes.push("Tiro con l’Arco");}
 if(style("dueling")&&melee&&grip!=="two"&&!w.twoHanded){
  const held=equipmentState(a),blade=pactBlade(a,catalog,refs);
  const items=Object.entries(held).filter(([slot,r])=>["main","off"].includes(slot)&&r.type==="weapon").map(([slot,r])=>({name:r.name,slot,pact:false}));
  if(blade)items.push({name:blade.name,slot:blade.pactSlot,pact:true});
  // A selected attack establishes the weapon in the hand. A second held
  // weapon disqualifies Dueling; a shield is not a weapon.
  if(items.length===0||items.length===1&&norm(items[0].name)===norm(w.name)&&items[0].pact===Boolean(w.pactWeapon)){damage+=2;notes.push("Duellare");}
 }
 if(style("greatweapon")&&melee&&mode==="melee"&&(w.twoHanded||norm(w.properties).includes("versatile")&&grip==="two")){rerollWeaponDice=true;notes.push("Combattere con Armi Possenti");}
 return {attack,damage,rerollWeaponDice,addOffhandAbility:bonusFeature!=="two-weapon"||style("twoWeapon"),notes};
}
