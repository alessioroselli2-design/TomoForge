import {totemSkills} from "./totemBarbarian";
import {giantLanguage,giantBarbarian} from "./giantBarbarian";
import {drakeLanguage,drakewarden} from "./rangerCompanions";
import {feySkill} from "./tashaRanger";
import {sorcererOrigin} from "./sorcererOrigins";
import {specialtyTools,specialty} from "./artificerSpecialties";
import {samuraiTraining} from "./samuraiDeath";
import {cavalierSkill,cavalierLanguage} from "./cavalier";
import {runeKnight} from "./runeKnight";
import {archerSkill} from "./arcaneArcher";
import {clericDomainTraining,clericSkillTraining} from "./clericDomainRules";
import {phantomTraining} from "./phantomRules";
import {mastermindTrainingTools} from "./mastermindRules";
import {skillExpertise,chefFeat} from "./skillChefFeats";
import {drunkenSkill,drunkenTool} from "./drunkenMonk";
import {kensei,kenseiState,kenseiTool,kenseiWeaponLimit} from "./kensei";
import {scoutSkills} from "./scoutRogue";
import {swordsBard} from "./swordsBard";
import {valorBard} from "./bardInspiration";
import {hexblade} from "./hexblade";
import {bladesinger} from "./bladesinger";
import {gameClassContexts} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
export const skillAbilities={
 "Acrobazia":"des","Addestrare Animali":"sag","Arcano":"int","Atletica":"for","Furtività":"des","Indagare":"int","Inganno":"car","Intimidire":"car","Intrattenere":"car","Intuizione":"sag","Medicina":"sag","Natura":"int","Percezione":"sag","Persuasione":"car","Rapidità di Mano":"des","Religione":"int","Sopravvivenza":"sag","Storia":"int"
};
const toolKey=name=>({"scorte da calzolaio":"strumenti da calzolaio","strumenti da alchimista":"scorte da alchimista","strumenti da intagliatore del legno":"strumenti da intagliatore","strumenti da soffiatore di vetro":"strumenti da soffiatore","strumenti da muratore":"strumenti da costruttore"}[norm(name)]??norm(name));
const assassinToolNames=(a,refs=[])=>gameClassContexts(a,refs).some(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["assassino","assassin"].includes(c.sub))?["Trucchi per il Camuffamento","Sostanze da Avvelenatore"]:[];
export function knownToolKeys(a,refs=[]){
 const list=Array.isArray(a.strumenti)?a.strumenti:typeof a.strumenti==="string"?a.strumenti.split(/[,;\n]/):[];
 const contexts=gameClassContexts(a,refs).filter(c=>c.edition==="2014");
 const granted=[...(contexts.some(c=>["rogue","artificer"].includes(c.id))?["arnesi da scasso"]:[]),...(contexts.some(c=>c.id==="artificer")?["strumenti da inventore"]:[]),...(runeKnight(a,refs)?["strumenti da fabbro"]:[])];
 return [...new Set([...list.map(v=>toolKey(typeof v==="string"?v:v?.nome??v?.name)).filter(Boolean),...granted,...specialtyTools(a,refs).map(toolKey),...(chefFeat(a)?["utensili da cuoco"]:[]),...assassinToolNames(a,refs).map(toolKey),...mastermindTrainingTools(a,refs).map(toolKey),...(phantomTraining(a,refs)?.kind==="tool"?[phantomTraining(a,refs).key]:[]),...(kenseiTool(a,refs)?[kenseiTool(a,refs)]:[]),...drunkenTool(a,refs),...(a.effetti_attivi??[]).filter(r=>r.id==="tf:knowledge-tool").map(r=>toolKey(r.note))])];
}

export function permanentSkillKeys(a){const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/):[];return [...new Set([a.competenze,a.abilita,a.competenze_abilita,totemSkills(a),feySkill(a)?[feySkill(a)]:[],scoutSkills(a),clericSkillTraining(a).skills,archerSkill(a)?[archerSkill(a)]:[],cavalierSkill(a)?[cavalierSkill(a)]:[],samuraiTraining(a)?.kind==="skill"?[samuraiTraining(a).name]:[],drunkenSkill(a),bladesinger(a)?["Intrattenere"]:[]].flatMap(list).map(v=>norm(typeof v==="string"?v:v?.nome??v?.name)).filter(Boolean))];}

// Keep the full set of actual saved training visible in the interactive
// sheet and A4 export, including the plural field used by advancement.
export function trainingGroups(a={},refs=[]){
 const read=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/):[];
 const combine=(...values)=>{const seen=new Set();return values.flatMap(read).map(v=>String(typeof v==="string"?v:v?.nome??v?.name??"").trim()).filter(v=>v&&!seen.has(norm(v))&&seen.add(norm(v)));};
 return [
  {label:"Abilità",values:combine(a.competenze,a.abilita,a.competenze_abilita,totemSkills(a,refs),feySkill(a,refs)?[feySkill(a,refs)]:[],phantomTraining(a,refs)?.kind==="skill"?[phantomTraining(a,refs).name]:[],scoutSkills(a,refs).map(s=>s==="natura"?"Natura":"Sopravvivenza"),drunkenSkill(a,refs).length?["Intrattenere"]:[],bladesinger(a,refs)?["Intrattenere"]:[],clericSkillTraining(a,refs).skills,archerSkill(a,refs)?[archerSkill(a,refs)]:[],cavalierSkill(a,refs)?[cavalierSkill(a,refs)]:[],samuraiTraining(a,refs)?.kind==="skill"?[samuraiTraining(a,refs).name]:[])},
  {label:"Tiri salvezza",values:combine(a.tiri_salvezza)},
  {label:"Maestria",values:combine(a.maestria_abilita,skillExpertise(a),clericSkillTraining(a,refs).expertise,scoutSkills(a,refs).map(s=>s==="natura"?"Natura":"Sopravvivenza"))},
  {label:"Armature",values:combine(a.competenze_armature,a.competenza_armature,clericDomainTraining(a,refs).armor,specialty(a,"armorer",refs)?["Armature pesanti"]:[],bladesinger(a,refs)?["Armature leggere"]:[],hexblade(a,refs)||valorBard(a,refs)?["Armature medie","Scudi"]:[],swordsBard(a,refs)?["Armature medie"]:[])},
  {label:"Armi",values:combine(a.competenze_armi,clericDomainTraining(a,refs).weapons,specialty(a,"smith",refs)?["Armi da guerra"]:[],hexblade(a,refs)||valorBard(a,refs)?["Armi da guerra"]:[],swordsBard(a,refs)?["Scimitarra"]:[],kensei(a,refs)?kenseiState(a).weapons.slice(0,kenseiWeaponLimit(a,refs)).map(w=>w.name):[])},
  ...(giantBarbarian(a,refs)||drakewarden(a,refs)||clericSkillTraining(a,refs).languages.length||runeKnight(a,refs)||cavalierLanguage(a,refs)||samuraiTraining(a,refs)?.kind==="language"||sorcererOrigin(a,"draconic",refs)||sorcererOrigin(a,"storm",refs)?[{label:"Linguaggi",values:combine(a.linguaggi,giantLanguage(a,refs)?[giantLanguage(a,refs)]:[],drakeLanguage(a,refs)?[drakeLanguage(a,refs)]:[],sorcererOrigin(a,"draconic",refs)?["Draconico"]:[],sorcererOrigin(a,"storm",refs)?["Primordiale"]:[],clericSkillTraining(a,refs).languages,runeKnight(a,refs)?["Gigante"]:[],cavalierLanguage(a,refs)?[cavalierLanguage(a,refs)]:[],samuraiTraining(a,refs)?.kind==="language"?[samuraiTraining(a,refs).name]:[])}]:[]),
  {label:"Strumenti",values:combine(a.strumenti,specialtyTools(a,refs),runeKnight(a,refs)?["Strumenti da Fabbro"]:[],chefFeat(a)?["Utensili da Cuoco"]:[],assassinToolNames(a,refs),mastermindTrainingTools(a,refs),phantomTraining(a,refs)?.kind==="tool"?[phantomTraining(a,refs).name]:[],drunkenTool(a,refs).length?["Scorte da Mescitore"]:[],kenseiTool(a,refs)?[kenseiTool(a,refs)==="scorte da calligrafo"?"Scorte da Calligrafo":"Strumenti da Pittore"]:[])}
 ];
}
