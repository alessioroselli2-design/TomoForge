import {retireFamiliarInvestment} from "./pactFamiliarInvestment";
import {undyingSpareKnown} from "./undeadPatrons";
import {gameClassContexts,classState,spellClassCandidates} from "./classFeatures";
import {pactOptions,warlockPact,tomeCantrips,pactBladeBinding,releasePactBladeLink} from "./warlockPacts";
import {classKnownInvocations,knownFeatInvocation,invocationOptions,featInvocationOptions} from "./warlockInvocations";
import {martialTalent,updateMartialTalent} from "./martialTalentRules";
import {invocationFeatureState} from "./warlockInvocationFeatures";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";

const ASI=[4,8,12,16,19];
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const name=r=>typeof r==="string"?r:r?.nome??r?.name;
const id=r=>r?.reference_ids?.[0]??r?.reference_id??r?.id;
const level=r=>String(r?.attributes?.livello??r?.livello_incantesimo??"").trim().toLowerCase()==="trucchetto"?0:/^\d$/.test(String(r?.attributes?.livello??r?.livello_incantesimo??"").trim())?Number(r?.attributes?.livello??r?.livello_incantesimo):null;
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
const active=r=>Boolean(r)&&(typeof r!=="object"||r.preparato!==false&&r.prepared!==false);
const sourceOK=c=>c?.edition==="2014"&&(c.featureInventory??[]).some(r=>r.source?.edition==="2014"&&key(r.parent)==="warlock"&&key(r.canonicalName??r.name)==="versatilita occulta");
function nextWarlock(a,className,nextLevel,catalog,refs=[]){
 const c=gameClassContexts(a,refs).find(r=>r.id==="warlock"&&r.edition==="2014"&&r.name===className&&r.level+1===Number(nextLevel));
 if(!c||!ASI.includes(Number(nextLevel))||!sourceOK(catalog))return null;
 return {...a,livello:Number(a.livello)+1,...(Array.isArray(a.livelli_classi)?{livelli_classi:a.livelli_classi.map(r=>key(r.classe)==="warlock"?{...r,livello:Number(nextLevel)}:r)}:{})};
}
function verifiedChoices(a,next,catalog,n,refs){
 const seen=new Set(),known=list(a.incantesimi).concat(list(a.trucchetti),list(a.incantesimi_preparati)).filter(r=>active(r)&&(typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice==="warlock")).map(r=>key(name(r)));
 if(n===0)known.push(...tomeCantrips(a,refs).map(key));
 return [...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])].filter(r=>level(r)===n&&id(r)&&!seen.has(key(r.name))&&reviewedSpellCandidates(r,catalog).length&&!(n===0&&undyingSpareKnown(a,r,{catalog,sourceRefs:refs}))&&
   (catalog.baseSpellAccess??[]).some(x=>x.spellLevel===n&&key(x.name)===key(r.name)&&(x.classes?.includes("warlock")||x.optionalClasses?.includes("warlock")))&&spellClassCandidates(next,r,n,{catalog,sourceRefs:refs,learning:true}).some(c=>c.id==="warlock"&&c.maxKnownLevel>=n)&&seen.add(key(r.name))
 ).map(r=>({card:r,id:id(r),name:r.name,level:n,known:known.includes(key(r.name))}));
}
export function warlockVersatilityOptions(a,catalog,className,nextLevel,refs=[]){
 const next=nextWarlock(a,className,nextLevel,catalog,refs);
 if(!next)return null;
 const all=list(a.incantesimi),s=classState(a);
 const choices=[0,...(nextLevel>=12?[6,7,8,9].filter(n=>nextLevel>=2*n-1):[])].map(n=>({level:n,available:verifiedChoices(a,next,catalog,n,refs)}));
 const legacy=list(a.trucchetti).concat(list(a.incantesimi_preparati)).filter(r=>typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice==="warlock");
 const groups=choices.map(({level:n,available})=>{
  const arcanumAmbiguous=n>0&&all.filter(r=>active(r)&&r?.classe_incantatrice==="warlock"&&level(r)===n).length!==1;
  const from=Array.isArray(a.incantesimi)&&!arcanumAmbiguous?all.flatMap((r,i)=>{
   if(!r||typeof r!=="object"||r.classe_incantatrice!=="warlock"||level(r)!==n||!active(r)||r.origine_pattoo||r.origine_talento||r.livello_segreti!=null)return [];
   if(all.filter(x=>active(x)&&(typeof x==="string"||!x.classe_incantatrice||x.classe_incantatrice==="warlock")&&key(name(x))===key(name(r))).length!==1||legacy.some(x=>key(name(x))===key(name(r))))return [];
   if(n>0&&s.items["arcanum-"+n]?.[0]&&key(s.items["arcanum-"+n][0])!==key(name(r)))return [];
   if(n===0&&tomeCantrips(a,refs).map(key).includes(key(name(r))))return [];
   return available.some(x=>key(x.name)===key(name(r)))?[{index:String(i),name:name(r)}]:[];
  }):[];
  return {level:n,from,to:available.filter(r=>!r.known).map(({card,...r})=>r),available};
 });
 const oldPact=warlockPact(a,refs);
 return {next,groups,oldPact,pacts:oldPact?pactOptions(next,catalog,refs).filter(r=>r.id!==oldPact):[]};
}
function preliminary(a,opts,choice,refs=[]){
 const type=choice?.kind,patch={},next=opts.next,s=classState(a);
 if(type==="pact"){
  if(!opts.pacts.some(r=>r.id===choice.pact)||choice.from||choice.to||choice.level)throw Error("Scegli un solo nuovo Dono del Patto.");
  const items={...s.items,"warlock-pact":[choice.pact]};
  for(const k of ["warlock-tome-cantrips","warlock-tome-presence","warlock-pact-blade","warlock-talisman-wearer","warlock-talisman-holder"])delete items[k];
  patch.privilegi_classe_gioco={...s,items};if(opts.oldPact==="blade"){patch.arma_patto_gioco=null;if(pactBladeBinding(a,refs)){const released=releasePactBladeLink(a,{reason:"pact-change"},refs);patch.arma_patto_legata_gioco=null;patch.arma_patto_evento_gioco=released.arma_patto_evento_gioco;}}
  if(opts.oldPact==="tome"&&Array.isArray(a.incantesimi))patch.incantesimi=a.incantesimi.filter(r=>!(r?.classe_incantatrice==="warlock"&&["ritual-free","ritual-copy"].includes(r.origine_pattoo)));
 }else if(type==="cantrip"||type==="arcanum"){
  const n=type==="cantrip"?0:Number(choice.level),g=opts.groups.find(r=>r.level===n),from=g?.from.find(r=>r.index===String(choice.from)),to=g?.available.find(r=>r.id===choice.to&&!r.known);
  if(!from||!to||choice.pact||type==="cantrip"&&choice.level&&Number(choice.level)!==0||type==="arcanum"&&n<6)throw Error("Scegli l’incantesimo del Warlock da sostituire e uno nuovo del medesimo livello.");
  const card=to.card,ref=card.reference_ids?.[0]??card.reference_id;
  patch.incantesimi=a.incantesimi.map((r,i)=>i===Number(from.index)?{nome:to.name,classe_incantatrice:"warlock",livello_incantesimo:n,...(ref?{reference_id:ref}:{card_id:card.id})}:r);
  if(n>0)patch.privilegi_classe_gioco={...s,items:{...s.items,["arcanum-"+n]:[to.name]}};
 }else throw Error("Scegli una sola opzione di Versatilità Occulta.");
 return {patch,after:{...next,...patch}};
}
export function warlockVersatilityReview(a,catalog,className,nextLevel,choice,refs=[]){
 const opts=warlockVersatilityOptions(a,catalog,className,nextLevel,refs);
 if(!opts||!choice?.kind)return null;
 const {patch,after}=preliminary(a,opts,choice,refs);
 const raw=a.suppliche_conosciute??[],previous=classKnownInvocations(a,refs);
 if(raw.length!==previous.length||raw.some(k=>!previous.includes(k)))throw Error("Prima della Versatilità Occulta, verifica le suppliche già salvate.");
 // Never erase a known invocation just because its source is missing.
 const previousCatalog=new Set(invocationOptions(a,catalog,refs).map(r=>r.key));
 if(previous.some(k=>!previousCatalog.has(k)))throw Error("Non posso verificare le suppliche già conosciute nel manuale.");
 const remaining=classKnownInvocations(after,refs),invalid=previous.filter(k=>!remaining.includes(k));
 const featBefore=knownFeatInvocation(a,refs),featRow=martialTalent(a,"eldritch-adept");
 if(featRow?.supplica&&!featBefore)throw Error("Verifica prima la supplica del talento Adepto Occulto.");
 const featInvalid=featBefore&&!knownFeatInvocation(after,refs)?featBefore:null;
 const replacementOptions=invocationOptions(after,catalog,refs).filter(r=>!previous.includes(r.key)&&r.key!==featBefore).map(r=>({key:r.key,name:r.name}));
 const featOptions=featInvalid?featInvocationOptions(after,catalog,refs).filter(r=>r.key!==featBefore&&!previous.includes(r.key)).map(r=>({key:r.key,name:r.name})):[];
 return {opts,patch,after,previous,remaining,invalid,featInvalid,replacementOptions,featOptions};
}
export function warlockVersatilityPatch(a,catalog,className,nextLevel,choice,refs=[]){
 if(!choice?.kind){if(choice&&(choice.from||choice.to||choice.pact||choice.level||Object.keys(choice.replacements??{}).length))throw Error("Scegli l’opzione di Versatilità Occulta.");return {};}
 const r=warlockVersatilityReview(a,catalog,className,nextLevel,choice,refs);
 if(!r)throw Error("Versatilità Occulta solo negli aumenti di caratteristica del Warlock 2014, dal 4° livello.");
 const selected=choice.replacements??{},required=[...r.invalid,...(r.featInvalid?["feat:"+r.featInvalid]:[])];
 if(Object.keys(selected).length!==required.length||required.some(k=>!selected[k])||new Set(Object.values(selected)).size!==required.length)throw Error("Sostituisci tutte le suppliche che perdono i prerequisiti, una per una, con opzioni distinte.");
 const patch={...r.patch};
 if(r.invalid.length){
  if(r.invalid.some(k=>!r.replacementOptions.some(x=>x.key===selected[k])))throw Error("Scegli suppliche di cui possiedi i prerequisiti.");
  patch.suppliche_conosciute=r.previous.map(k=>r.invalid.includes(k)?selected[k]:k);
 }
 if(r.featInvalid){
  const k=selected["feat:"+r.featInvalid];
  if(!r.featOptions.some(x=>x.key===k))throw Error("Supplica sostitutiva del talento non disponibile.");
  Object.assign(patch,updateMartialTalent({...r.after,...patch},"eldritch-adept",{supplica:k,supplica_livello:Number(r.after.livello)}));
 }
 const after={...r.after,...patch};
 if(classKnownInvocations(after,refs).length!==r.previous.length||r.featInvalid&&knownFeatInvocation(after,refs)!==selected["feat:"+r.featInvalid])throw Error("Prerequisiti delle nuove suppliche non soddisfatti.");
 const removed=[...r.invalid,...(r.featInvalid?[r.featInvalid]:[])];
 const retired=new Set([...(choice.kind==="pact"&&r.opts.oldPact==="talisman"?["tf:talisman"]:[]),...(removed.includes("protection-talisman")?["tf:invocation-talisman-protection"]:[]),...(removed.includes("bond-talisman")?["tf:invocation-talisman-bond"]:[])]);
 if(retired.size&&Array.isArray(a.risorse_gioco))patch.risorse_gioco=a.risorse_gioco.filter(x=>!retired.has(x?.id));
 if(removed.length&&a.suppliche_azioni_gioco){
  const old=invocationFeatureState(a),s={...old};
  if(removed.includes("one-shadows"))s.shadow=false;
  if(removed.includes("cloak-flies"))s.cloak=false;
  if(removed.includes("gaze-two-minds"))s.gaze=null;
  if(removed.includes("far-scribe")){s.scribe=[];s.scribeMessages=[];}
  if(removed.includes("gift-protectors"))s.protector=[];
  if(removed.includes("investment-chain")&&s.familiar)s.familiar={...s.familiar,movement:null,pendingAttack:null};
  patch.suppliche_azioni_gioco=s;
 }
 if(removed.includes("investment-chain")&&a.compagno_selvatico_gioco)patch.compagno_selvatico_gioco=retireFamiliarInvestment(a).compagno_selvatico_gioco;
 return patch;
}
