import {gameClassContexts} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {changeVitals,gameVitals} from "./characterPlay";
import {turnState} from "./turnActions";
export function necromancer(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di necromanzia","necromancy","school of necromancy"].includes(c.sub))??null;
}
export function grimHarvestPlan(a,card,castLevel,options={}){
 const c=necromancer(a,options.sourceRefs),checked=verifiedSpellMechanics(card,options.catalog),school=norm(checked?.attributes?.scuola);
 if(!c||!Number.isInteger(castLevel)||castLevel<1||castLevel>9||!["abiurazione","abjuration","divinazione","divination","ammaliamento","enchantment","invocazione","evocation","illusione","illusion","necromanzia","necromancy","trasmutazione","transmutation","evocazione","conjuration"].includes(school)||!reviewedSpellCandidates(card,options.catalog).length)return null;
 return {amount:castLevel*(["necromanzia","necromancy"].includes(school)?3:2),school,castLevel};
}
export function grimHarvestState(a={}){
 const s=a.raccolto_macabro_gioco;if(s==null)return null;
 if(s.version!==1||!Number.isInteger(s.round)||s.round<1||s.round>999999||!Array.isArray(s.scopes)||s.scopes.length>100||new Set(s.scopes).size!==s.scopes.length||s.scopes.some(v=>typeof v!=="string"||!v.trim()||v.length>108)||!s.last||typeof s.last.target!=="string"||!s.last.target.trim()||s.last.target.length>100||!Number.isInteger(s.last.amount)||s.last.amount<2||s.last.amount>27||!Number.isInteger(s.last.healed)||s.last.healed<0||s.last.healed>s.last.amount)throw Error("Registro Raccolto Macabro non riconosciuto.");
 return s;
}
export function resetGrimHarvest(a){return a.raccolto_macabro_gioco!=null?{raccolto_macabro_gioco:null}:{};}
// A genuine kill is an externally observed fact, not inferred from damage.
export function resolveGrimHarvest(a,card,castLevel,{harvest,damage,catalog,sourceRefs=[],outside=false,turnOwner="",namedTarget="",portentSpell=null}={}){
 if(!harvest)return null;
 const plan=grimHarvestPlan(a,card,castLevel,{catalog,sourceRefs}),target=String(harvest.target??"").trim(),type=harvest.type,owner=String(turnOwner??"").trim();
 if(namedTarget&&norm(namedTarget)!==norm(target)||outside&&portentSpell?.turnOwner&&norm(portentSpell.turnOwner)!==norm(owner))throw Error("Il bersaglio e il turno devono corrispondere al lancio registrato.");
 if(!plan||!(Number(damage)>0)||!target||target.length>100||!["other","construct","undead"].includes(type)||typeof outside!=="boolean"||outside&&!owner||owner.length>100)throw Error("Raccolto Macabro richiede una creatura realmente uccisa dal danno di un incantesimo verificato di livello 1+ e il turno effettivo.");
 if(type!=="other")return {amount:0,healed:0,reason:"Nessun recupero da costrutti o non morti.",patch:{}};
 const round=turnState(a).round,scope=outside?"outside:"+norm(owner):"own",state=grimHarvestState(a),scopes=state?.round===round?state.scopes:[];
 if(scopes.includes(scope))return {amount:0,healed:0,reason:"Raccolto Macabro già applicato in questo turno.",patch:{}};
 if(scopes.length>=100)throw Error("Troppi eventi del turno.");
 const hp=gameVitals(a);if(hp.max===null||hp.current===null||hp.max<1)throw Error("Imposta prima i PF massimi.");
 const healed=Math.min(plan.amount,Math.max(0,hp.max-hp.current)),healPatch=healed?changeVitals(a,"heal",healed,{sourceRefs}):{};
 const last={target,amount:plan.amount,healed};
 return {...last,patch:{...healPatch,raccolto_macabro_gioco:{version:1,round,scopes:[...scopes,scope],last}}};
}
// Max-HP drain is distinct from ordinary damage or legitimate level-up
// edits. The necromancer's actual drain event is prevented, not healed.
export function preventNecromancyMaxReduction(a,amount,refs=[]){
 const raw=String(amount??"").trim(),n=Number(raw);
 if(!(necromancer(a,refs)?.level>=10)||!/^\d+$/.test(raw)||n<1||n>9999)throw Error("Indica la riduzione effettiva dei PF massimi per Assuefatto alla Non Morte.");
 return {riduzione_pf_massimi_negata_gioco:{version:1,amount:n,round:turnState(a).round}};
}
