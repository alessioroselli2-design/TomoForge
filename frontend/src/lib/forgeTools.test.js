import {knownToolKeys,trainingGroups} from "./proficiencyRules";
import {resolveCheck} from "./checkRules";
const source={title:"Guida Onnicomprensiva di Xanathar",edition:"2014",page:19};
const a={classe:"Guerriero",sottoclasse:"Campione",livello:4,livelli_classi:[{classe:"Guerriero",livello:3,sottoclasse:"Campione"},{classe:"Chierico",livello:1,sottoclasse:"Dominio della Forgia"}],regolamento:"2014",for:16,des:14,cos:14,int:12,sag:16,car:10,punti_ferita:38,pf_attuali:38,strumenti:""};
test("Forge Cleric own first level automatically grants smith tools and heavy armor, both sheet and check, with no duplicate",()=>{
 expect(knownToolKeys(a)).toContain("strumenti da fabbro");
 expect(trainingGroups(a).find(r=>r.label==="Strumenti").values).toContain("Strumenti da Fabbro");expect(trainingGroups(a).find(r=>r.label==="Armature").values).toContain("Armature pesanti");
 expect(knownToolKeys({...a,strumenti:"Strumenti da Fabbro"}).filter(v=>v==="strumenti da fabbro")).toHaveLength(1);
 const result=resolveCheck(a,{kind:"tool",tool:"smith",ability:"for",roll:10},[],undefined,{edition:"2014",tools:[{id:"smith",key:"strumenti da fabbro",name:"Strumenti da Fabbro",source}]});expect(result.total).toBe(15);
 const b={...a,livelli_classi:[a.livelli_classi[0],{classe:"Chierico",livello:1,sottoclasse:"Dominio della Vita"}]};expect(knownToolKeys(b)).not.toContain("strumenti da fabbro");
});
