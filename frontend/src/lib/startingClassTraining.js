import {gameClassContexts} from "./classFeatures";
import {skillAbilities} from "./proficiencyRules";
import {normalizeRuleName as norm} from "./transformationState";
// Owner Italian PHB pp47,52,57,65,71,77,82,90,97,103,108,114;
// Tasha physical 11 (Artificer). These are starting, not multiclass grants.
const simple=["Armi semplici"],martial=[...simple,"Armi da guerra"],light=["Armature leggere"],medium=[...light,"Armature medie","Scudi"],heavy=[...medium,"Armature pesanti"],small=["Balestre leggere","Bastoni ferrati","Dardi","Fionde","Pugnali"],rogueWeapons=[...simple,"Balestre a mano","Spade corte","Spade lunghe","Stocchi"];
const music=["Ciaramella","Cornamusa","Corno","Dulcimer","Flauto","Flauto di Pan","Lira","Liuto","Tamburo","Viola"];
const artisan=["Scorte da alchimista","Scorte da calligrafo","Scorte da mescitore","Strumenti da calzolaio","Strumenti da cartografo","Strumenti da conciatore","Strumenti da costruttore","Strumenti da fabbro","Strumenti da falegname","Strumenti da gioielliere","Strumenti da intagliatore","Strumenti da pittore","Strumenti da soffiatore","Strumenti da tessitore","Strumenti da vasaio","Utensili da cuoco"];
const rules={
 barbarian:{armor:medium,weapons:martial,saves:["Forza","Costituzione"],count:2,skills:["Addestrare Animali","Atletica","Intimidire","Natura","Percezione","Sopravvivenza"],page:47},
 bard:{armor:light,weapons:rogueWeapons,saves:["Destrezza","Carisma"],count:3,skills:Object.keys(skillAbilities),toolCount:3,toolKind:"music",page:52},
 cleric:{armor:medium,weapons:simple,saves:["Saggezza","Carisma"],count:2,skills:["Intuizione","Medicina","Persuasione","Religione","Storia"],page:57},
 druid:{armor:medium,weapons:["Bastoni ferrati","Dardi","Falcetti","Fionde","Giavellotti","Lance","Mazze","Pugnali","Randelli","Scimitarre"],tools:["Borsa da erborista"],saves:["Intelligenza","Saggezza"],count:2,skills:["Addestrare Animali","Arcano","Intuizione","Medicina","Natura","Percezione","Religione","Sopravvivenza"],page:65},
 fighter:{armor:heavy,weapons:martial,saves:["Forza","Costituzione"],count:2,skills:["Acrobazia","Addestrare Animali","Atletica","Intimidire","Intuizione","Percezione","Sopravvivenza","Storia"],page:71},
 rogue:{armor:light,weapons:rogueWeapons,tools:["Arnesi da scasso"],saves:["Destrezza","Intelligenza"],count:4,skills:["Acrobazia","Atletica","Furtività","Indagare","Inganno","Intimidire","Intrattenere","Intuizione","Percezione","Persuasione","Rapidità di Mano"],page:77},
 wizard:{weapons:small,saves:["Intelligenza","Saggezza"],count:2,skills:["Arcano","Indagare","Intuizione","Medicina","Religione","Storia"],page:82},
 monk:{weapons:[...simple,"Spade corte"],saves:["Forza","Destrezza"],count:2,skills:["Acrobazia","Atletica","Furtività","Intuizione","Religione","Storia"],toolCount:1,toolKind:"either",page:90},
 paladin:{armor:heavy,weapons:martial,saves:["Saggezza","Carisma"],count:2,skills:["Atletica","Intimidire","Intuizione","Medicina","Persuasione","Religione"],page:97},
 ranger:{armor:medium,weapons:martial,saves:["Forza","Destrezza"],count:3,skills:["Addestrare Animali","Atletica","Furtività","Indagare","Intuizione","Natura","Percezione","Sopravvivenza"],page:103},
 sorcerer:{weapons:small,saves:["Costituzione","Carisma"],count:2,skills:["Arcano","Inganno","Intimidire","Intuizione","Persuasione","Religione"],page:108},
 warlock:{armor:light,weapons:simple,saves:["Saggezza","Carisma"],count:2,skills:["Arcano","Inganno","Intimidire","Indagare","Natura","Religione","Storia"],page:114},
 artificer:{armor:medium,weapons:simple,tools:["Arnesi da scasso","Strumenti da inventore"],saves:["Costituzione","Intelligenza"],count:2,skills:["Arcano","Indagare","Medicina","Natura","Percezione","Rapidità di Mano","Storia"],toolCount:1,toolKind:"artisan",page:11,book:"Tasha"},
};
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
const label=v=>typeof v==="string"?v:v?.nome??v?.name??"";
const append=(existing,items)=>{const old=list(existing);const keys=new Set(old.map(v=>norm(label(v))));return [...old,...items.filter(v=>!keys.has(norm(v))&&keys.add(norm(v)))];};
export function startingTrainingOptions(a,catalog,refs=[]){
 const c=gameClassContexts(a,refs)[0],r=c?.edition==="2014"?rules[c.id]:null;if(!r)return null;
 const tools=r.toolKind==="music"?music:r.toolKind==="artisan"?artisan:r.toolKind==="either"?[...artisan,...music]:[];
 const fromCatalog=Array.isArray(catalog?.tools)?catalog.tools:[];
 return {...r,id:c.id,name:c.name,tools:r.tools??[],armor:r.armor??[],weapons:r.weapons??[],toolCount:r.toolCount??0,toolChoices:tools.map(t=>fromCatalog.find(x=>x.source?.edition==="2014"&&norm(x.name)===norm(t))?.name??t)};
}
const validate=(selected,allowed,count)=>Array.isArray(selected)&&selected.length===count&&new Set(selected.map(norm)).size===count&&selected.every(s=>allowed.some(k=>norm(k)===norm(s)));
export function startingTrainingPlan(a,draft={},catalog,refs=[]){
 const opt=startingTrainingOptions(a,catalog,refs);if(!opt)return {options:null,errors:[],patch:{},working:a};
 const validDraft=!draft.startingClassId||draft.startingClassId===opt.id;const selected=validDraft?draft.startingSkills??[]:[],tools=validDraft?draft.startingTools??[]:[],errors=[];
 if(!validate(selected,opt.skills,opt.count))errors.push(`Scegli ${opt.count} abilità iniziali distinte per ${opt.name}.`);
 if(!validate(tools,opt.toolChoices,opt.toolCount))errors.push(`Scegli ${opt.toolCount} strumenti iniziali distinti per ${opt.name}.`);
 const patch={competenze_armature:append(a.competenze_armature??a.competenza_armature,opt.armor),competenze_armi:append(a.competenze_armi,opt.weapons),tiri_salvezza:append(a.tiri_salvezza,opt.saves)};
 if(!errors.length){patch.competenze=append(a.competenze,selected);patch.strumenti=append(a.strumenti,[...opt.tools,...tools]).map(label).filter(Boolean).join(", ");}
 // Preserve existing manually imported values; only extend with exact grants.
 return {options:opt,errors,patch,working:{...a,...patch}};
}
