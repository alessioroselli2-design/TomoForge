import {wildfireRecoveryAvailable,wildfireRecovery} from "./wildfireDruid";
import {selfWard} from "./deathWard";
import {huskAvailable,necroticHusk} from "./undeadPatrons";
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
export function hasSurvivalRules(a,refs=[]){return survivalFeatures(a,refs).length>0||samuraiDeathEligible(a,refs)||soulArtificeOptions(a,refs).length>0||huskAvailable(a,refs)||wildfireRecoveryAvailable(a,refs);}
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
 if(!massive){options.push(...soulArtificeOptions(a,refs));if(!selfWard(a)&&wildfireRecoveryAvailable(a,refs))options.push({id:"wildfire-recovery",label:"Recupero Ardente",available:1,restore:true});}
 if(huskAvailable(a,refs))options.push({id:"necrotic-husk",label:"Guscio Necrotico",available:1});
 if(!massive&&samuraiDeathAvailable(a,refs))options.push({id:"samurai-death",label:"Forza di fronte alla Morte",available:1,extraTurn:true});
 return {options,needsType,wild:false,massive};
}
export function resolveSurvivalChoice(a,offer,input={},refs=[],dynamic,catalog){
 const choice=input.survivalChoice??"",fallback=input.survivalFallback??"";
 if(!choice){if(fallback)throw Error("Scegli prima il privilegio da tentare.");return {patch:{},survives:false,effects:[]};}
 const selected=offer.options.find(f=>f.id===choice);if(!selected)throw Error("Privilegio non disponibile per questo danno.");
 if(selected.id==="wildfire-recovery"){if(fallback)throw Error("Non combinare due privilegi.");const r=wildfireRecovery(a,{distance:input.wildfireDistance},refs);return {patch:r.patch,survives:true,restoreHp:r.restoreHp,effects:["Recupero Ardente: spirito sacrificato, recuperi "+r.restoreHp+" PF e ti rialzi."],result:{choice,success:true}};}
 if(selected.id==="necrotic-husk"){if(fallback)throw Error("Non combinare i due privilegi.");const result=necroticHusk(a,{roll:input.huskRoll,wait:input.huskWait,targets:input.huskTargets??[]},refs);return {patch:result.patch,survives:true,lethalExhaustion:result.lethalExhaustion,effects:["Guscio Necrotico: 1 PF e "+result.damage+" danni necrotici alle creature scelte"],result:{choice,success:true}};}
 if(selected.id.startsWith("soul-artifice:")){if(fallback)throw Error("Non combinare i due privilegi.");return {patch:soulArtificeSurvival(a,selected.id,refs),survives:true,effects:[selected.label+": rimani a 1 PF"],result:{choice,success:true}};}
 if(selected.id==="samurai-death"){if(fallback)throw Error("Non combinare i due privilegi.");return {patch:startSamuraiDeath(a,refs),survives:false,extraTurn:true,effects:["Forza di fronte alla Morte: turno extra a 0 PF, non cadi ancora incosciente."],result:{choice,success:true,extraTurn:true}};}
 const effects=[];let patch={},success=true,total=null,lethalExhaustion=false,extraTurn=false,restoreHp=null;
 if(selected.id==="strength-of-grave"){
  const external=input.survivalExternal??"normal",bonus=String(input.survivalBonus??"").trim()===""?0:Number(input.survivalBonus);
  if(!["normal","advantage","disadvantage"].includes(external)||!Number.isInteger(bonus)||bonus<-20||bonus>30)throw Error("Modificatori del tiro salvezza non validi.");
  const roll=resolveCheck(a,{kind:"save",ability:"car",roll:input.survivalRoll,second:input.survivalSecond,externalMode:external},refs,dynamic,catalog);
  total=roll.total+bonus;success=total>=selected.dc;
  effects.push(selected.label+": TS "+(success?"riuscito":"fallito")+" ("+total+" / CD "+selected.dc+")");
 }else if(fallback)throw Error("Un secondo privilegio è ammesso solo dopo un tiro fallito.");
 if(success){if(fallback)throw Error("Non spendere un secondo privilegio: sei già rimasto a 1 PF.");patch=adjustClassPool(a,selected.resource,1);effects.push(selected.label+": rimani a 1 PF");}
 else if(fallback){const other=offer.options.find(f=>f.id===fallback&&f.id!==choice&&f.dc===undefined);if(!other)throw Error("Secondo privilegio non disponibile dopo il tiro fallito.");if(other.id==="wildfire-recovery"){const r=wildfireRecovery(a,{distance:input.wildfireDistance},refs);patch=r.patch;restoreHp=r.restoreHp;success=true;effects.push("Recupero Ardente: "+restoreHp+" PF e spirito sacrificato.");}else if(other.id==="necrotic-husk"){const r=necroticHusk(a,{roll:input.huskRoll,wait:input.huskWait,targets:input.huskTargets??[]},refs);patch=r.patch;lethalExhaustion=r.lethalExhaustion;success=true;effects.push("Guscio Necrotico: 1 PF e "+r.damage+" danni necrotici");}else if(other.id==="samurai-death"){patch=startSamuraiDeath(a,refs);extraTurn=true;success=false;effects.push(other.label+": turno extra a 0 PF");}else{patch=other.id.startsWith("soul-artifice:")?soulArtificeSurvival(a,other.id,refs):adjustClassPool(a,other.resource,1);success=true;effects.push(other.label+": rimani a 1 PF");}}
 return {patch,survives:success,restoreHp,lethalExhaustion,extraTurn,effects,result:{choice,total,dc:selected.dc??null,success:selected.dc===undefined?true:total>=selected.dc,fallback:fallback||null}};
}
