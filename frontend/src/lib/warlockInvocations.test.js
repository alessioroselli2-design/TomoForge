import {learnInvocation,knownInvocations,invocationEffect,invocationSpell,invocationCastPlan,spendInvocation} from "./warlockInvocations";
import {activateSpell} from "./characterLivingCards";
import {classSlots} from "./classFeatures";
import {restGame} from "./characterPlay";
const catalog={edition:"2014",invocations:[{key:"armor",name:"Armatura delle Ombre",source:{edition:"2014"}},{key:"agonizing",name:"Deflagrazione Agonizzante",source:{edition:"2014"}}]};
const a={classe:"Warlock",livello:3,car:16,cos:14,punti_ferita:20,pf_attuali:20,incantesimi:["Deflagrazione Occulta"]};
const spell={id:"armor",type:"spell",name:"Armatura Magica",attributes:{livello:1,tempo_lancio:"1 azione",durata:"8 ore"}};
test("verified known invocation grants its spell without an ordinary or pact slot",()=>{
 expect(()=>learnInvocation({...a,incantesimi:[]},catalog,"agonizing")).toThrow();
 let b={...a,slot_incantesimi:classSlots(a),...learnInvocation(a,catalog,"armor")};
 b={...b,...learnInvocation(b,catalog,"agonizing")};
 expect(knownInvocations(b)).toEqual(["armor","agonizing"]);expect(invocationEffect(b,{name:"Deflagrazione Occulta"})).toContain("+3");
 expect(invocationSpell(b,spell).name).toBe("Armatura delle Ombre");
 const p=activateSpell(b,spell,{invocation:true,id:"i"});expect(p.turno_gioco.action).toBe(true);expect(p).not.toHaveProperty("slot_incantesimi");
 expect(()=>activateSpell(a,spell,{invocation:true,id:"i"})).toThrow();
});

test("one-per-long-rest invocation consumes only the real Pact slot, upcast correctly, and not an ordinary multiclass slot",()=>{
 const attrs={classe:"Mago",livello:9,sottoclasse:"",regolamento:"2014",livelli_classi:[{classe:"Mago",livello:4,sottoclasse:""},{classe:"Warlock",livello:5,sottoclasse:""}],int:16,car:18,cos:14,punti_ferita:50,pf_attuali:50,suppliche_conosciute:["mire-mind"]};
 const b={...attrs,slot_incantesimi:classSlots(attrs)};
 const slow={id:"slow",type:"spell",name:"Lentezza",attributes:{livello:3,scuola:"Trasmutazione",tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 minuto",concentrazione:"Sì",gittata:"36 m",tiro_salvezza:"Saggezza"}};
 const verified={edition:"2014",baseSpells:[slow],baseSpellAccess:[{name:slow.name,spellLevel:3,classes:["wizard","sorcerer"],coreIndexed:true}]};
 const opts={catalog:verified,invocation:true,slowStart:{center:"Sala",centerDistance:3,clearPath:true,targets:[{name:"Creatura",total:8,self:false,inside:true,legendaryResistance:false}]}};
 const p=activateSpell(b,slow,{...opts,id:"one"});
 expect(p.slot_incantesimi.filter(x=>x.origine!=="tf:pact")).toEqual(b.slot_incantesimi.filter(x=>x.origine!=="tf:pact"));
 expect(p.slot_incantesimi.find(x=>x.origine==="tf:pact").usati).toBe(1);
 expect(p.suppliche_gioco.used).toEqual(["mire-mind"]);expect(p.turno_gioco.slotSpell).toBe(true);
 expect(()=>activateSpell({...b,...p,...restGame({...b,...p},"breve")},slow,{...opts,id:"two"})).toThrow(/riposo lungo/);
 const restored={...b,...p,...restGame({...b,...p},"lungo")};expect(restored.suppliche_gioco.used).toEqual([]);
 expect(activateSpell(restored,slow,{...opts,id:"three"}).slot_incantesimi.find(x=>x.origine==="tf:pact").usati).toBe(1);
 const higher={...b,slot_incantesimi:b.slot_incantesimi.map(x=>x.origine==="tf:pact"?{...x,usati:x.totale}:x)};
 expect(()=>activateSpell(higher,slow,{...opts,id:"none"})).toThrow(/Magia del Patto/);
});
test("free once invocation, free at-will, and temporary HP with correct d4 share no slots",()=>{
 const high={...a,livello:7,suppliche_conosciute:["gift-depths","vigor"],slot_incantesimi:classSlots({...a,livello:7})};
 const water={id:"water",type:"spell",name:"Respirare Sott'Acqua",attributes:{livello:3,tempo_lancio:"1 azione",durata:"24 ore"}};
 const free=activateSpell(high,water,{id:"water-1",invocation:true});expect(free.slot_incantesimi).toBeUndefined();expect(free.suppliche_gioco.used).toEqual(["gift-depths"]);
 expect(()=>activateSpell({...high,...free,...restGame({...high,...free},"breve")},water,{id:"water-2",invocation:true})).toThrow(/riposo lungo/);
 const vigor={id:"vigor",type:"spell",name:"Vita Falsata",attributes:{livello:1,tempo_lancio:"1 azione",durata:"1 ora"}};
 expect(()=>activateSpell(high,vigor,{id:"v0",invocation:true})).toThrow(/d4/);
 const v=activateSpell(high,vigor,{id:"v1",invocation:true,invocationTempRoll:4});expect(v.pf_temporanei).toBe("8");expect(v.slot_incantesimi).toBeUndefined();
 expect(activateSpell({...high,pf_temporanei:"12"},vigor,{id:"v2",invocation:true,invocationTempRoll:2}).pf_temporanei).toBeUndefined();
 expect(()=>activateSpell(high,vigor,{id:"v3",invocation:true,invocationTempRoll:1,invocationSelf:false})).toThrow(/te stesso/);
 expect(()=>activateSpell(high,{...vigor,attributes:{...vigor.attributes,livello:2}},{id:"bad",invocation:true,invocationTempRoll:1})).toThrow();
});

test.each([
 ["thief-fates","Anatema",1,2,"1 minuto"],
 ["mire-mind","Lentezza",3,5,"1 minuto"],
 ["dreadful-word","Confusione",4,7,"1 minuto"],
 ["sign-ill-omen","Scagliare Maledizione",3,5,"1 minuto"],
 ["sculptor-flesh","Metamorfosi",4,7,"1 ora"],
 ["minions-chaos","Evoca Elementale",5,9,"1 ora"],
 ["bewitching-whispers","Compulsione",4,7,"1 minuto"]
])("PHB %s verified spell grant consumes Pact slot only, once per long rest",(key,name,tier,l,duration)=>{
 const attrs={classe:"Mago",livello:l+4,regolamento:"2014",livelli_classi:[{classe:"Mago",livello:4,sottoclasse:""},{classe:"Warlock",livello:l,sottoclasse:""}],int:16,car:18,cos:14,punti_ferita:50,pf_attuali:50,suppliche_conosciute:[key]};
 const b={...attrs,slot_incantesimi:classSlots(attrs)},s={id:key,type:"spell",name,attributes:{livello:tier,tempo_lancio:"1 azione",durata:"Concentrazione, fino a "+duration}};
 const options={id:key,invocation:true},plan=invocationCastPlan(b,s,options);
 expect(plan.invocation.key).toBe(key);expect(plan.level).toBe(Math.min(5,Math.ceil(l/2)));
 const patch=spendInvocation(b,plan),c={...b,...patch};
 expect(c.slot_incantesimi.filter(x=>x.origine!=="tf:pact")).toEqual(b.slot_incantesimi.filter(x=>x.origine!=="tf:pact"));
 expect(c.slot_incantesimi.find(x=>x.origine==="tf:pact").usati).toBe(1);
 expect(()=>invocationCastPlan({...c,...restGame(c,"breve")},s,options)).toThrow(/riposo lungo/);
 expect(invocationCastPlan({...c,...restGame(c,"lungo")},s,options).invocation.key).toBe(key);
 expect(()=>invocationCastPlan({...b,slot_incantesimi:b.slot_incantesimi.map(x=>x.origine==="tf:pact"?{...x,usati:x.totale}:x)},s,options)).toThrow(/Magia del Patto/);
 if(l>2)expect(knownInvocations({...attrs,livelli_classi:[{classe:"Mago",livello:5,sottoclasse:""},{classe:"Warlock",livello:l-1,sottoclasse:""}]})).not.toContain(key);
});
test.each([
 ["armor","Armatura Magica",1,2,true],
 ["leap","Salto",1,9,true],
 ["ascendant-step","Levitazione",2,9,true],
 ["master-myriad","Alterare Se Stesso",2,15,true],
 ["mask","Camuffare Se Stesso",1,2,true],
 ["visions","Immagine Silenziosa",1,2,false],
 ["sight","Individuazione del Magico",1,2,false],
 ["beast-speech","Parlare con gli Animali",1,2,false],
 ["whispers-grave","Parlare con i Morti",3,9,false],
 ["visions-realms","Occhio Arcano",4,15,false]
])("PHB %s at will spell uses its own base tier without any slot or long-rest pool",(key,name,tier,l,selfOnly)=>{
 const attrs={...a,regolamento:"2014",livello:l,suppliche_conosciute:[key]},b={...attrs,slot_incantesimi:classSlots(attrs)},s={id:key,type:"spell",name,attributes:{livello:tier,tempo_lancio:"1 azione",durata:"1 minuto"}};
 const plan=invocationCastPlan(b,s,{invocation:true,invocationSelf:true});expect(plan.slot).toBeNull();expect(plan.level).toBe(tier);
 expect(spendInvocation(b,plan)).toEqual({});
 expect(invocationCastPlan(b,s,{invocation:true,invocationSelf:true}).invocation.key).toBe(key);
 if(selfOnly)expect(()=>invocationCastPlan(b,s,{invocation:true,invocationSelf:false})).toThrow(/te stesso/);
 if(l>2)expect(knownInvocations({...attrs,livello:l-1})).not.toContain(key);
});
test("Catene di Carceri validates real target, chain pact, level, sight, range and per-target recovery",()=>{
 const attrs={...a,regolamento:"2014",livello:15,suppliche_conosciute:["chains-carceri"],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"warlock-pact":["chain"]},short:false,long:false}};
 const b={...attrs,slot_incantesimi:classSlots(attrs)},s={id:"hold-monster",type:"spell",name:"Blocca Mostri",attributes:{livello:5,tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 minuto"}};
 const target={name:"Creatura di prova",kind:"elementale",inRange:true,visible:true},opts={invocation:true,invocationTarget:target};
 const plan=invocationCastPlan(b,s,opts),c={...b,...spendInvocation(b,plan)};
 expect(plan.slot).toBeNull();expect(c.suppliche_gioco.chains).toEqual(["Creatura di prova"]);
 expect(()=>invocationCastPlan(c,s,opts)).toThrow(/bersaglio/);
 expect(()=>invocationCastPlan({...c,...restGame(c,"breve")},s,opts)).toThrow(/bersaglio/);
 expect(invocationCastPlan({...c,...restGame(c,"lungo")},s,opts).target).toBe(target.name);
 expect(invocationCastPlan(c,s,{...opts,invocationTarget:{...target,name:"Altra creatura"}}).target).toBe("Altra creatura");
 for(const bad of [{kind:"umanoide"},{visible:false},{inRange:false}])expect(()=>invocationCastPlan(b,s,{...opts,invocationTarget:{...target,...bad}})).toThrow();
 expect(knownInvocations({...b,livello:14})).not.toContain("chains-carceri");
});
