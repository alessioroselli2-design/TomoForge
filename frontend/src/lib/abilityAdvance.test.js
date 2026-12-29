import {abilityAdvanceDue,abilityAdvancePatch} from "./abilityAdvance";
const a={classe:"Guerriero",livello:5,for:18,des:16,cos:15,int:10,sag:12,car:10,punti_ferita:40,pf_attuali:30,bonus_competenza:"+3",iniziativa:"+3"};
const base={livello:6,punti_ferita:"48",pf_attuali:"38",bonus_competenza:3};
test("extra fighter and rogue improvements are based on class level, not total",()=>{
 expect(abilityAdvanceDue("Guerriero",6)).toBe(true);expect(abilityAdvanceDue("Ladro",10)).toBe(true);expect(abilityAdvanceDue("Mago",6)).toBe(false);expect(abilityAdvanceDue("Paladino",4,"2024")).toBe(false);
 expect(()=>abilityAdvancePatch(a,base,{name:"Guerriero",level:6})).toThrow();
 const p=abilityAdvancePatch(a,base,{name:"Guerriero",level:6,choice:{mode:"scores",first:"cos",second:"for"}});
 expect(p).toMatchObject({cos:"16",for:"19",punti_ferita:"54",pf_attuali:"44"});
 expect(()=>abilityAdvancePatch({...a,for:19},base,{name:"Guerriero",level:6,choice:{mode:"scores",first:"for",second:"for"}})).toThrow();
});
test("robust feat from verified library adds two HP per total level and continues on further levels",()=>{
 const catalog={edition:"2014",feats:[{id:"t",name:"Robusto",source:{edition:"2014"}}]};
 const p=abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"t"}});
 expect(p).toMatchObject({punti_ferita:"60",pf_attuali:"50",talenti:[{nome:"Robusto",reference_id:"t",automazione:"tough"}]});
 const next=abilityAdvancePatch({...a,...p},{livello:7,punti_ferita:"68",pf_attuali:"58"},{name:"Guerriero",level:7});
 expect(next.punti_ferita).toBe("70");
 expect(()=>abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"unknown"}})).toThrow();
});
