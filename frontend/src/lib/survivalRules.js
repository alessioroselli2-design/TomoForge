import {soulArtificeOptions,soulArtificeSurvival} from "./artificerBase";
import {samuraiDeathEligible,samuraiDeathAvailable,startSamuraiDeath} from "./samuraiDeath";
// 2014 PHB Basic Rules (half-orc), PHB Oath of Ancients, SCAG Long
// Death, XGtE Shadow Magic. Replacement of a damaging drop to zero is
// distinct from resurrection or damage received while already at zero.
import {classFeatures,featurePool,adjustClassPool,gameClassContexts} from "./classFeatures";
import {gameVitals} from "./characterPlay";
import {checkRollMode,resolveCheck} from "./checkRules";
import {normalizeRuleName as norm} from "./transformationState";
const linked=new Set(["relentless-endurance","undying-sentinel","mastery-of-death","strength-of-grave"]);
const poolOption=(a,f,resource=f)=>{try{return {...f,resource,available:featurePool(a,resource).available};}catch{return null;}};
export function survivalFeatures(a,refs=[]){return classFeatures(a,refs).filter(f=>linked.has(f.id));}
export function hasSurvivalRules(a,refs=[]){return survivalFeatures(a,refs).length>0||samuraiDeathEligible(a,refs)||soulArtificeOptions(a,refs).length>0;}
export function survivalDamageOptions(a,{damage,type="",critical=false,hp=gameVitals(a)}={},refs=[],dynamic){
 const contexts=gameClassContexts(a,refs),features=survivalFeatures(a,refs);
 const net=Math.max(0,Number(damage)-hp.temporary),drop=Number(damage)>0&&hp.current>0&&hp.max>0&&net>=hp.current;
 if(!drop||hp.form||!contexts.length||contexts.some(c=>c.edition!=="2014"))return {options:[],needsType:false,wild:drop&&Boolean(hp.form)&&features.length>0};
 const massive=net-hp.current>=hp.max,options=[];let needsType=false;
 for(const f of features){
  // These two explicitly exclude instant death. Mastery and Grave instead
  // replace the damaging drop itself, so massive damage is not a separate bar.
  if(massive&&["relentless-endurance","undying-sentinel"].includes(f.id))continue;
  if(f.id==="mastery-of-death"){
   const ki=classFeatures(a,refs).find(r=>r.id==="ki");const option=ki&&poolOption(a,f,ki);if(option?.available>0)options.push({...option,cost:1});continue;
  }
  const option=poolOption(a,f);if(!option?.available)continue;
  if(f.id==="strength-of-grave"){
   if(critical||norm(type)==="radioso")continue;
   if(!type){needsType=true;continue;}
   options.push({...option,cost:1,dc:5+Number(damage),mode:checkRollMode(a,{kind:"save",ability:"car"},refs,dynamic).mode});
  }else options.push({...option,cost:1});
 }
 if(!massive)options.push(...soulArtificeOptions(a,refs));
 if(!massive&&samuraiDeathAvailable(a,refs))options.push({id:"samurai-death",label:"Forza di fronte alla Morte",available:1,extraTurn:true});
 return {options,needsType,wild:false,massive};
}
export function resolveSurvivalChoice(a,offer,input={},refs=[],dynamic,catalog){
 const choice=input.survivalChoice??"",fallback=input.survivalFallback??"";
 if(!choice){if(fallback)throw Error("Scegli prima il privilegio da tentare.");return {patch:{},survives:false,effects:[]};}
 const selected=offer.options.find(f=>f.id===choice);if(!selected)throw Error("Privilegio non disponibile per questo danno.");
 if(selected.id.startsWith("soul-artifice:")){if(fallback)throw Error("Non combinare i due privilegi.");return {patch:soulArtificeSurvival(a,selected.id,refs),survives:true,effects:[selected.label+": rimani a 1 PF"],result:{choice,success:true}};}
 if(selected.id==="samurai-death"){if(fallback)throw Error("Non combinare i due privilegi.");return {patch:startSamuraiDeath(a,refs),survives:false,extraTurn:true,effects:["Forza di fronte alla Morte: turno extra a 0 PF, non cadi ancora incosciente."],result:{choice,success:true,extraTurn:true}};}
 const effects=[];let patch={},success=true,total=null;
 if(selected.id==="strength-of-grave"){
  const external=input.survivalExternal??"normal",bonus=String(input.survivalBonus??"").trim()===""?0:Number(input.survivalBonus);
  if(!["normal","advantage","disadvantage"].includes(external)||!Number.isInteger(bonus)||bonus<-20||bonus>30)throw Error("Modificatori del tiro salvezza non validi.");
  const roll=resolveCheck(a,{kind:"save",ability:"car",roll:input.survivalRoll,second:input.survivalSecond,externalMode:external},refs,dynamic,catalog);
  total=roll.total+bonus;success=total>=selected.dc;
  effects.push(selected.label+": TS "+(success?"riuscito":"fallito")+" ("+total+" / CD "+selected.dc+")");
 }else if(fallback)throw Error("Un secondo privilegio è ammesso solo dopo un tiro fallito.");
 if(success){if(fallback)throw Error("Non spendere un secondo privilegio: sei già rimasto a 1 PF.");patch=adjustClassPool(a,selected.resource,1);effects.push(selected.label+": rimani a 1 PF");}
 else if(fallback){const other=offer.options.find(f=>f.id===fallback&&f.id!==choice&&f.dc===undefined);if(!other)throw Error("Secondo privilegio non disponibile dopo il tiro fallito.");patch=adjustClassPool(a,other.resource,1);success=true;effects.push(other.label+": rimani a 1 PF");}
 return {patch,survives:success,effects,result:{choice,total,dc:selected.dc??null,success:selected.dc===undefined?true:total>=selected.dc,fallback:fallback||null}};
}
