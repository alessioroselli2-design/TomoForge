import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";

export function abjurer(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di abiurazione","abjuration","school of abjuration"].includes(c.sub))??null;
}
export function abjurationWard(a,refs=[]){
 const c=abjurer(a,refs);if(!c)return null;
 const raw=String(a.int??"").trim(),int=/^\d+$/.test(raw)?Number(raw):0;
 if(int<1||int>30)return null;
 const max=Math.max(0,2*c.level+Math.floor((int-10)/2)),stored=a.interdizione_arcana_gioco;
 if(stored==null)return {max,hp:0,created:false,level:c.level};
 if(stored.version!==1||!Number.isInteger(stored.hp)||stored.hp<0||stored.hp>50)throw Error("Interdizione Arcana salvata non riconosciuta.");
 return {max,hp:Math.min(stored.hp,max),created:true,level:c.level};
}
const wardPatch=hp=>({interdizione_arcana_gioco:{version:1,hp}});
export const spellResistance=(a,refs=[])=>Boolean(abjurer(a,refs)?.level>=14);
// The positive catalogue record and the resolved school must agree; editable
// labels and ambiguous duplicate records never create or replenish the ward.
export function reviewedAbjuration(card,catalog){
 const checked=verifiedSpellMechanics(card,catalog);
 const school=norm(checked?.attributes?.scuola);
 return ["abiurazione","abjuration"].includes(school)&&reviewedSpellCandidates(card,catalog).length>0;
}
export function abjurationCastPatch(a,card,level,catalog,refs=[]){
 const ward=abjurationWard(a,refs);
 if(!ward||!Number.isInteger(level)||level<1||level>9||!reviewedAbjuration(card,catalog))return {};
 return wardPatch(ward.created?Math.min(ward.max,ward.hp+2*level):ward.max);
}
export function absorbArcaneWard(a,damage,refs=[]){
 if(a.interdizione_arcana_gioco==null)return {damage,absorbed:0,patch:{}};
 const ward=abjurationWard(a,refs),absorbed=Math.min(damage,ward?.hp??0);
 return {damage:damage-absorbed,absorbed,patch:absorbed?wardPatch(ward.hp-absorbed):{}};
}
export function projectedWardAvailable(a,refs=[]){
 const w=abjurationWard(a,refs);
 return Boolean(w?.level>=6&&w.hp>0&&!classIncapacitated(a)&&!actionBlock(a,"reaction"));
}
export function projectArcaneWard(a,{target,distance,visible,amount}={},refs=[]){
 const name=String(target??"").trim(),d=String(distance??"").trim(),n=String(amount??"").trim();
 if(!projectedWardAvailable(a,refs))throw Error("Interdizione Proiettata non disponibile.");
 if(!name||name.length>100||visible!==true||!d||!Number.isFinite(Number(d))||Number(d)<0||Number(d)>9||!/^\d+$/.test(n)||Number(n)<1||Number(n)>9999)throw Error("Indica una creatura visibile entro 9 m e i danni effettivi prima delle sue difese personali.");
 const protection=absorbArcaneWard(a,Number(n),refs);
 return {...protection,patch:{...protection.patch,...consumeTurnAction(a,"reaction")},target:name};
}
export function resetArcaneWard(a,rest){
 return rest==="lungo"&&a.interdizione_arcana_gioco!=null?{interdizione_arcana_gioco:null}:{};
}
