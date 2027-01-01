import {weaponProficient} from "./combatFeats";
import {abilityAdvanceDue,abilityAdvancePatch,advanceFeatSkillChoices} from "./abilityAdvance";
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

test("Weapon Master increases one physical score and learns four distinct verified simple or martial weapons",()=>{
 const source={edition:"2014"},weapons=["Stocco","Alabarda","Lancia","Arco Lungo","Ascia"].map((name,i)=>({id:String(i),name,source,category:i===2?"semplice_mischia":i===3?"guerra_distanza":"guerra_mischia"}));
 const catalog={edition:"2014",feats:[{id:"w",name:"Maestro d’Armi",source}],weapons:[...weapons,{id:"fake",name:"Fittizia",source:{edition:"2024"},category:"guerra_mischia"}]};
 const mage={...a,classe:"Mago",competenze_armi:["Pugnale"],des:17};
 const choice={mode:"feat",feat:"w",ability:"des",weapons:["0","1","2","3"]};
 const patch=abilityAdvancePatch(mage,base,{name:"Mago",level:4,catalog,choice});
 expect(patch.des).toBe("18");
 expect(patch.competenze_armi).toEqual(["Pugnale","Stocco","Alabarda","Lancia","Arco Lungo"]);
 expect(patch.talenti[0].armi).toEqual(["Stocco","Alabarda","Lancia","Arco Lungo"]);
 expect(weaponProficient({...mage,...patch},weapons[0])).toBe(true);
 expect(weaponProficient({...mage,...patch},weapons[4])).toBe(false);
 for(const invalid of [["0","0","2","3"],["0","1","2","fake"],["0","1","2"]])expect(()=>abilityAdvancePatch(mage,base,{name:"Mago",level:4,catalog,choice:{...choice,weapons:invalid}})).toThrow(/quattro armi/);
});

test("Skilled chooses three distinct new skills or tools and persists their real proficiency",()=>{
 const source={edition:"2014"},catalog={edition:"2014",feats:[{id:"sk",name:"Abile",source}],tools:[{id:"smith",name:"Strumenti da Fabbro",key:"strumenti da fabbro",source},{id:"flute",name:"Flauto",kind:"other",source}]};
 const pre={...a,competenze:["Atletica"],strumenti:"Flauto"},opts=advanceFeatSkillChoices(pre,catalog.feats[0],catalog);
 expect(opts.some(r=>r.id==="skill:atletica")).toBe(false);expect(opts.some(r=>r.id==="tool:flute")).toBe(false);
 const choices=["skill:arcano","skill:percezione","tool:smith"];
 const p=abilityAdvancePatch(pre,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"sk",proficiencies:choices}});
 expect(p.competenze).toEqual(["Atletica","Arcano","Percezione"]);expect(p.strumenti).toBe("Flauto, Strumenti da Fabbro");
 expect(p.talenti[0].competenze).toEqual(["Arcano","Percezione","Strumenti da Fabbro"]);
 expect(()=>abilityAdvancePatch(pre,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"sk",proficiencies:["skill:arcano","skill:arcano","tool:smith"]}})).toThrow();
 expect(()=>abilityAdvancePatch(pre,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"sk",proficiencies:["skill:arcano","skill:atletica","tool:smith"]}})).toThrow();
});

test("Metamagic Adept requires Spellcasting/Pact Magic and can replace exactly one feat option on ASI",()=>{
 const catalog={edition:"2014",feats:[{id:"ma",name:"Adepto di Metamagia",source:{edition:"2014"}}]};
 expect(()=>abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"ma"}})).toThrow();
 const caster={...a,classe:"Stregone",livello:7},next={...base,livello:8};
 const granted=abilityAdvancePatch(caster,next,{name:"Stregone",level:8,catalog,choice:{mode:"feat",feat:"ma"}});
 expect(granted.talenti[0].automazione).toBe("metamagic-adept");
 const known={...caster,...granted,metamagia_talento:["subtle","quickened"],metamagia_conosciuta:["empowered","twinned"]};
 const revised=abilityAdvancePatch(known,{...next,livello:12},{name:"Stregone",level:12,catalog,choice:{mode:"scores",first:"for",second:"des",metaFrom:"subtle",metaTo:"distant"}});
 expect(revised.metamagia_talento).toEqual(["distant","quickened"]);
 expect(()=>abilityAdvancePatch(known,{...next,livello:12},{name:"Stregone",level:12,catalog,choice:{mode:"scores",first:"for",second:"des",metaFrom:"subtle",metaTo:"empowered"}})).toThrow();
});


test("Mobilità applies its verified 3 m speed increase when acquired",()=>{
 const catalog={edition:"2014",feats:[{id:"mobile",name:"Mobilità",source:{edition:"2014"}}]};
 const patch=abilityAdvancePatch({...a,velocita:"9 m"},base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"mobile"}});
 expect(patch.velocita).toBe("12 m");expect(patch.talenti[0]).toMatchObject({nome:"Mobilità",automazione:"mobile"});
});

test("Healer, Linguist and repeatable Elemental Adept are source-gated; languages and elements are explicit choices",()=>{
 const source={edition:"2014"},catalog={edition:"2014",feats:[{id:"h",name:"Guaritore",source},{id:"l",name:"Linguista",source},{id:"e",name:"Adepto Elementale",source}]};
 expect(abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"h"}}).talenti[0].automazione).toBe("healer");
 const l=abilityAdvancePatch({...a,linguaggi:"Comune"},base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"l",languages:["Elfico","Nanico","Draconico"]}});
 expect(l.int).toBe("11");expect(l.linguaggi).toEqual(["Comune","Elfico","Nanico","Draconico"]);
 expect(()=>abilityAdvancePatch({...a,linguaggi:"Comune"},base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"l",languages:["Comune","Nanico","Draconico"]}})).toThrow();
 expect(()=>abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"e",element:"fuoco"}})).toThrow();
 const caster={...a,classe:"Mago",livello:7},adv={...base,livello:8},choose=(prev,element)=>abilityAdvancePatch(prev,adv,{name:"Mago",level:8,catalog,choice:{mode:"feat",feat:"e",element}});
 const e=choose(caster,"fuoco");expect(e.talenti[0].elemento).toBe("fuoco");
 expect(choose({...caster,...e},"freddo").talenti.map(r=>r.elemento)).toEqual(["fuoco","freddo"]);
 expect(()=>choose({...caster,...e},"fuoco")).toThrow();
});

test('Primal Champion applies only at real barbarian class level 20, raises both scores and retroactive HP exactly once',()=>{
 const raw={classe:'Barbaro',sottoclasse:'Cammino del Berserker',livello:19,regolamento:'2014',for:20,des:14,cos:20,int:10,sag:12,car:10,punti_ferita:220,pf_attuali:200};
 const base={livello:20,punti_ferita:'232',pf_attuali:'212'};
 const p=abilityAdvancePatch(raw,base,{name:'Barbaro',level:20,edition:'2014'});expect(p).toMatchObject({for:'24',cos:'24',punti_ferita:'272',pf_attuali:'252',campione_primordiale_gioco:{version:1,fromLevel:19,for:20,cos:20}});
 const earlier=abilityAdvancePatch({...raw,livello:18},{livello:19,punti_ferita:'232',pf_attuali:'212'},{name:'Barbaro',level:19,edition:'2014',choice:{mode:'scores',first:'int',second:'int'}});expect(earlier).not.toHaveProperty('campione_primordiale_gioco');
 const old={...raw,...p,livello:20};expect(abilityAdvancePatch(old,{livello:20,punti_ferita:'272',pf_attuali:'252'},{name:'Barbaro',level:20,edition:'2014'})).not.toHaveProperty('campione_primordiale_gioco');
});
