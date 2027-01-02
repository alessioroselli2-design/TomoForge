import {expertiseOriginPlan,expertiseGrantClasses,assignExpertiseOrigin,preserveExpertiseOrigins} from "./expertiseOrigins";
import {learnExpertise,learnedExpertise,resolveCheck} from "./checkRules";
import {bardExpertiseOptions,bardExpertisePatch} from "./bardVersatility";
import {versatileCantripOptions,versatileCantripPatch} from "./versatileCantripRules";
import {abilityAdvancePatch} from "./abilityAdvance";
import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
const b={...sandboxMultiCharacter([{classe:"Bardo",livello:3,sottoclasse:"Collegio della Sapienza"},{classe:"Ladro",livello:2}]),competenze:["Persuasione","Inganno","Furtività","Arcano","Percezione"],maestria_abilita:[]};
test("class attribution is exact, with individual caps and rogue-only thief tools",()=>{
 expect(expertiseGrantClasses(b,"Persuasione").map(r=>r.id)).toEqual(["rogue","bard"]);
 expect(()=>learnExpertise(b,"Persuasione")).toThrow(/classe/);
 let a={...b,...learnExpertise(b,"Persuasione",[],"bard")};
 a={...a,...learnExpertise(a,"Inganno",[],"bard")};
 expect(expertiseGrantClasses(a,"Furtività").map(r=>r.id)).toEqual(["rogue"]);
 expect(()=>learnExpertise(a,"Furtività",[],"bard")).toThrow();
 a={...a,...learnExpertise(a,"Furtività")};
 expect(expertiseGrantClasses(a,"Arnesi da Scasso").map(r=>r.id)).toEqual(["rogue"]);
 expect(a.maestria_origini).toEqual({persuasione:"bard",inganno:"bard",furtivita:"rogue"});
 expect(learnedExpertise(a)).toEqual(["persuasione","inganno","furtivita"]);
});
test("legacy expertise is preserved, attribution may only use possible factual origins",()=>{
 const a={...b,maestria_abilita:["persuasione","furtivita","arnesi da scasso"]};
 expect(expertiseOriginPlan(a).certain).toEqual({"arnesi da scasso":"rogue"});
 expect(expertiseOriginPlan(a).possibilities.persuasione).toEqual(["rogue","bard"]);
 expect(()=>assignExpertiseOrigin(a,"arnesi da scasso","bard")).toThrow();
 const p=assignExpertiseOrigin(a,"persuasione","bard");
 expect(expertiseOriginPlan({...a,...p}).certain.persuasione).toBe("bard");
 expect(bardExpertiseOptions(a,"Bardo",4).from).toEqual([]);
 const single={...sandboxCharacter("Bardo",3,"Collegio della Sapienza"),competenze:["Persuasione"],maestria_abilita:["persuasione"]};
 expect(preserveExpertiseOrigins(single)).toEqual({maestria_origini:{persuasione:"bard"}});
});
test("versatility replaces a Bard grant and keeps Rogue grant and total proficiency",()=>{
 const a={...b,maestria_abilita:["persuasione","furtivita"],maestria_origini:{persuasione:"bard",furtivita:"rogue"}};
 expect(bardExpertiseOptions(a,"Bardo",4)).toMatchObject({from:["persuasione"],to:expect.arrayContaining(["Arcano","Inganno"])});
 expect(()=>bardExpertisePatch(a,"Bardo",4,{expertiseFrom:"furtivita",expertiseTo:"Arcano"})).toThrow();
 expect(()=>bardExpertisePatch(a,"Bardo",4,{expertiseFrom:"persuasione",expertiseTo:"Furtività"})).toThrow();
 expect(()=>bardExpertisePatch(a,"Bardo",4,{expertiseFrom:"persuasione",expertiseTo:"Arcano",cantripFrom:"0",cantripTo:"x"})).toThrow();
 expect(()=>bardExpertisePatch(a,"Ladro",3,{expertiseFrom:"persuasione",expertiseTo:"Arcano"})).toThrow();
 const patch=bardExpertisePatch(a,"Bardo",4,{expertiseFrom:"persuasione",expertiseTo:"Arcano"});
 expect(patch).toEqual({maestria_abilita:["arcano","furtivita"],maestria_origini:{arcano:"bard",furtivita:"rogue"}});
 expect(resolveCheck({...a,...patch},{kind:"skill",skill:"Arcano",roll:10}).parts.some(x=>x.label==="Maestria")).toBe(true);
});
const source={edition:"2014"};
const spell=(id,name)=>({id,name,type:"spell",referenceOnly:true,reference_ids:[id],attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea"}});
const spells=[spell("v","Beffa Crudele"),spell("l","Luce"),spell("z","Prestidigitazione")];
const catalog={edition:"2014",baseSpells:spells,baseSpellAccess:spells.map(r=>({name:r.name,spellLevel:0,classes:["bard"],source,coreIndexed:true}))};
test("Bard cantrip swap excludes Magical Secrets and other class sources",()=>{
 const a={...b,incantesimi:[{nome:"Beffa Crudele",classe_incantatrice:"bard",livello_incantesimo:0,reference_id:"v"},{nome:"Luce",classe_incantatrice:"bard",livello_incantesimo:0,livello_segreti:6,reference_id:"l"},{nome:"Prestidigitazione",classe_incantatrice:"wizard",livello_incantesimo:0,reference_id:"z"}]};
 expect(versatileCantripOptions(a,catalog,"Bardo",4).from).toEqual([{index:"0",name:"Beffa Crudele"}]);
 expect(versatileCantripPatch(a,catalog,"Bardo",4,{cantripFrom:"0",cantripTo:"z"}).incantesimi).toEqual([{nome:"Prestidigitazione",classe_incantatrice:"bard",livello_incantesimo:0,reference_id:"z"},a.incantesimi[1],a.incantesimi[2]]);
 expect(()=>versatileCantripPatch(a,catalog,"Bardo",4,{cantripFrom:"1",cantripTo:"z"})).toThrow();
});
test("actual ASI patch applies the optional change, not total-level or other class choice",()=>{
 const a={...b,maestria_abilita:["persuasione","furtivita"],maestria_origini:{persuasione:"bard",furtivita:"rogue"}};
 const choice={mode:"scores",first:"car",second:"car",expertiseFrom:"persuasione",expertiseTo:"Arcano"};
 expect(abilityAdvancePatch(a,{livello:6,punti_ferita:"40",pf_attuali:"35"},{name:"Bardo",level:4,choice,catalog})).toMatchObject({maestria_abilita:["arcano","furtivita"],maestria_origini:{arcano:"bard",furtivita:"rogue"}});
});
