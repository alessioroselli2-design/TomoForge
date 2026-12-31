import {clericDomain} from "./clericDomainRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated,spellClassCandidates} from "./classFeatures";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {changeVitals,gameVitals} from "./characterPlay";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,charmed:[],corona:0});
export function natureLightState(a){
 const s=a.natura_luce_gioco;if(s==null)return empty();
 if(s.version!==1||!Array.isArray(s.charmed)||s.charmed.length>100||s.charmed.some(t=>!text(t.target)||int(t.rounds,1,10)===null)||int(s.corona,0,10)===null)throw Error("Registro Natura e Luce non riconosciuto.");
 return s;
}
function able(a){return !classIncapacitated(a)&&!activePolymorph(a);}
function dc(a){const level=int(a.livello,1,20),wis=int(a.sag,1,30);return level===null||wis===null?null:10+Math.floor((level-1)/4)+Math.floor((wis-10)/2);}
function channel(a,domain,refs){
 const c=clericDomain(a,refs),f=classFeatures(a,refs).find(r=>r.id==="channel");
 if(c?.domain!==domain||c.level<2||!able(a)||!f||!featurePool(a,f).available||actionBlock(a,"action"))throw Error("Incanalare Divinità non disponibile per questo dominio o turno.");
 return {c,patch:{...consumeTurnAction(a,"action"),...adjustClassPool(a,f,1)}};
}
export function charmAnimalsPlants(a,{targets,designated=[]}={},refs=[]){
 const {patch}=channel(a,"nature",refs),s=natureLightState(a),difficulty=dc(a);
 if(difficulty===null||!Array.isArray(targets)||!targets.length||targets.length>100||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!text(t.name)||!["beast","plant"].includes(t.type)||!dist(t.distance,9)||t.sees!==true||typeof t.immune!=="boolean"||int(t.save,-30,99)===null)||!Array.isArray(designated)||designated.length>100||designated.some(t=>!text(t)))throw Error("Charme su Animali e Vegetali: creature bestia/pianta entro 9 m che ti vedono, TS Saggezza effettivi.");
 const results=targets.map(t=>({target:t.name.trim(),save:Number(t.save),success:t.immune||Number(t.save)>=difficulty})),keys=new Set(results.map(t=>norm(t.target)));
 return {...patch,natura_luce_gioco:{...s,charmed:[...s.charmed.filter(t=>!keys.has(norm(t.target))),...results.filter(t=>!t.success).map(t=>({target:t.target,rounds:10}))].slice(0,100),lastCharm:{dc:difficulty,results,designated:designated.map(t=>t.trim())}}};
}
export function natureCharmDamage(a,target){
 const s=natureLightState(a);if(!s.charmed.some(t=>norm(t.target)===norm(target)))throw Error("Creatura non affascinata dal privilegio.");
 return {natura_luce_gioco:{...s,charmed:s.charmed.filter(t=>norm(t.target)!==norm(target))}};
}
export function masterOfNature(a,{commands}={},refs=[]){
 const c=clericDomain(a,refs),s=natureLightState(a);
 if(c?.domain!=="nature"||c.level<17||!able(a)||actionBlock(a,"bonus")||!Array.isArray(commands)||!commands.length||commands.length>s.charmed.length||new Set(commands.map(t=>norm(t.target))).size!==commands.length||commands.some(t=>!text(t.target)||!text(t.command)||!s.charmed.some(x=>norm(x.target)===norm(t.target))))throw Error("Maestro della Natura: azione bonus, comandi per creature effettivamente affascinate da Incanalare Divinità.");
 return {...consumeTurnAction(a,"bonus"),natura_luce_gioco:{...s,lastCommands:commands.map(t=>({target:t.target.trim(),command:t.command.trim()}))}};
}
export function coronaLightActive(a,refs=[]){const c=clericDomain(a,refs);return Boolean(c?.domain==="light"&&c.level>=17&&natureLightState(a).corona>0);}
export function toggleCoronaLight(a,refs=[]){
 const c=clericDomain(a,refs),s=natureLightState(a);
 if(c?.domain!=="light"||c.level<17||!able(a)||actionBlock(a,"action"))throw Error("Corona di Luce: azione disponibile dal 17° livello.");
 return {...consumeTurnAction(a,"action"),natura_luce_gioco:{...s,corona:s.corona?0:10}};
}
export function coronaSpellPlan(a,card,damageType,options={}){
 if(!coronaLightActive(a,options.sourceRefs)||!["fuoco","radioso"].includes(damageType)||card?.attributes?.danno_dadi_verificati?.mode!=="save"||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const raw=String(card.attributes.livello??"").trim().toLowerCase(),level=raw==="trucchetto"?0:Number(raw);
 const casters=spellClassCandidates(a,card,level,options).filter(c=>c.dc!==null&&c.maxKnownLevel>=level);
 return casters.length?{casters}:null;
}
export function coronaSavingThrow(a,card,type,options={}){
 const v=options.coronaSave;if(!v)return null;
 const plan=coronaSpellPlan(a,card,type,options),caster=plan?.casters.find(c=>c.id===v.caster)??(plan?.casters.length===1?plan.casters[0]:null),d1=int(v.d1,1,20),d2=int(v.d2,1,20),modifier=int(v.modifier,-30,30);
 if(!caster||!text(v.target)||!dist(v.distance,18)||v.enemy!==true||d1===null||!v.advantage&&d2===null||modifier===null||typeof v.advantage!=="boolean"||options.magicalAmbush)throw Error("Corona di Luce: nemico entro 18 m, TS di incantesimo da fuoco/radioso, classe e d20 effettivi.");
 const natural=v.advantage?d1:Math.min(d1,d2),total=natural+modifier;
 return {target:v.target.trim(),natural,total,dc:caster.dc,outcome:total>=caster.dc?"success":"failure",mode:v.advantage?"normal":"disadvantage"};
}
export function radianceOfDawn(a,{rolls,targets,darkness=[]}={},refs=[]){
 const {c,patch}=channel(a,"light",refs),s=natureLightState(a),difficulty=dc(a);
 if(difficulty===null||!Array.isArray(rolls)||rolls.length!==2||rolls.some(v=>int(v,1,10)===null)||!Array.isArray(targets)||targets.length>100||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!text(t.name)||!dist(t.distance,9)||t.hostile!==true||typeof t.cover!=="boolean"||!t.cover&&int(t.save,-30,99)===null||!["normal","resistant","immune","vulnerable"].includes(t.defense))||!Array.isArray(darkness)||darkness.length>100||darkness.some(t=>!text(t.name)||!dist(t.distance,9)||t.magical!==true))throw Error("Splendore dell’Alba: 2d10, creature ostili entro 9 m con TS COS (copertura totale esclusa), oscurità magica effettiva.");
 const base=rolls.reduce((sum,v)=>sum+Number(v),0)+c.level,results=targets.map(t=>{const success=!t.cover&&Number(t.save)>=difficulty;let amount=t.cover?0:success?Math.floor(base/2):base;if(t.defense==="immune")amount=0;else if(t.defense==="resistant")amount=Math.floor(amount/2);else if(t.defense==="vulnerable")amount*=2;return {target:t.name.trim(),cover:t.cover,success,damage:amount};});
 return {...patch,natura_luce_gioco:{...s,lastRadiance:{dc:difficulty,base,results,darkness:darkness.map(t=>t.name.trim())}}};
}
export function preserveLife(a,{targets}={},refs=[]){
 const {c,patch}=channel(a,"life",refs),hp=gameVitals(a);
 if(!Array.isArray(targets)||!targets.length||targets.length>100||new Set(targets.map(t=>t.self?"self":norm(t.name))).size!==targets.length||targets.some(t=>typeof t.self!=="boolean"||!t.self&&(!text(t.name)||!dist(t.distance,9))||t.eligible!==true||int(t.amount,1,5*c.level)===null))throw Error("Preservare Vita: creature viventi non costrutti/non non-morti entro 9 m, PF da distribuire.");
 const results=targets.map(t=>{const max=t.self?hp.max:int(t.max,1,9999),current=t.self?hp.current:int(t.current,0,9999),amount=Number(t.amount);if(!max||current===null||current>max||amount>Math.max(0,Math.floor(max/2)-current))throw Error("Non puoi curare oltre metà dei PF massimi del bersaglio.");return {target:t.self?"Me stesso":t.name.trim(),self:t.self,before:current,after:current+amount,amount};});
 if(results.reduce((sum,t)=>sum+t.amount,0)>5*c.level)throw Error("Superato il totale di PF distribuibili.");
 const self=results.find(t=>t.self);
 return {...patch,...(self?changeVitals({...a,...patch},"heal",self.amount,{sourceRefs:refs}):{}),natura_luce_gioco:{...natureLightState(a),lastPreserve:{results}}};
}
export function elapseNatureLight(a,rounds){
 if(a.natura_luce_gioco==null)return {};
 const s=natureLightState(a);return {natura_luce_gioco:{...s,corona:Math.max(0,s.corona-rounds),charmed:s.charmed.filter(t=>t.rounds>rounds).map(t=>({...t,rounds:t.rounds-rounds}))}};
}
