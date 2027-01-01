import {CLASS_NAMES,classContext,gameClassContexts,spellClassCandidates,rogueFighterComposition,rogueFighterPrerequisite,multiclassComposition,multiclassPrerequisiteErrors,classSpellcasting,multiclassSpellBlock,setOptionalSpellLists,optionalSpellListsEnabled,recomposeSlots,classFeatures,classSlots,withClassSlots,featurePool,applyClassFeature,adjustClassPool,classState,managedClassResource,classEndActive,sustainRage} from "./classFeatures";
import {changeVitals,restGame} from "./characterPlay";
import {catalog} from "./wildShapeFixtures";
import {consumeTurnAction,actionBlock,turnState,recordAttackAction} from "./turnActions";
import {activateSpell,nextRound,spellCastBlock} from "./characterLivingCards";
import {activateStarryForm,sharedWildShape} from "./starryForm";
const character=(classe,livello=5,other={})=>withClassSlots({classe,livello,car:18,int:16,sag:18,punti_ferita:50,pf_attuali:20,...other});
const merge=(a,p)=>({...a,...p});
const use=(a,id,input={})=>merge(a,applyClassFeature(a,id,input));
const rest=(a,kind)=>merge(a,restGame(a,kind));
const round=a=>merge(a,nextRound(a));
const pool=(a,id)=>featurePool(a,classFeatures(a).find(f=>f.id===id));
const spell=(name,level=1,concentration=false)=>({id:"test-"+name,type:"spell",name,attributes:{livello:level,durata:concentration?"Concentrazione, fino a 1 minuto":"Istantanea",tempo_lancio:"1 azione"}});
test.each(CLASS_NAMES)("recognizes %s and derives real 2014 features at level 5",name=>{
 const a=character(name);
 expect(classContext(a).name).toBe(name);expect(classFeatures(a).length).toBeGreaterThan(0);
});
test("levels and aliases are respected, multiclass not guessed, slot tables preserve saved values",()=>{
 expect(classFeatures(character("Ladra",1)).map(f=>f.id)).toEqual(["sneak"]);
 expect(classFeatures(character("Guerriero",1)).map(f=>f.id)).toEqual(["second-wind"]);
 expect(classContext(character("Maga",1)).id).toBe("wizard");
 expect(classContext(character("Mago",5,{multiclasse:true}))).toBeNull();
 expect(classSlots(character("Mago",5)).map(r=>r.totale)).toEqual([4,3,2]);
 expect(classSlots(character("Artefice",5)).map(r=>r.totale)).toEqual([4,2]);
 expect(classSlots(character("Paladino",1))).toEqual([]);
 expect(classSlots(character("Paladino",1,{regolamento:"2024"}))[0].totale).toBe(2);
 expect(classSlots(character("Warlock",11))).toEqual([{livello:5,totale:3,usati:0,recupero:"breve"}]);
 const custom=character("Mago",5,{slot_incantesimi:[{livello:1,totale:2,usati:1}]});
 expect(withClassSlots(custom)).toBe(custom);
});
test("barbarian rage consumes bonus and resource, ends concentration and blocks new spells; damage maintains it",()=>{
 let a=character("Barbaro",5,{effetti_attivi:[{id:"old",kind:"spell",name:"Test",concentration:true,mode:"rounds",remaining_rounds:10,note:"",duration_label:"1 minuto"}]});
 a=use(a,"rage");expect(pool(a,"rage").available).toBe(2);expect(a.effetti_attivi).toEqual([]);
 expect(turnState(a).bonus).toBe(true);expect(spellCastBlock(a,spell("Test"))).toMatch(/Ira/);
 a=merge(a,changeVitals(a,"damage",1));a=round(a);expect(classState(a).active.rage.rounds).toBe(9);
 a=round(a);expect(classState(a).active.rage).toBeUndefined();
 expect(pool(rest(a,"lungo"),"rage").available).toBe(3);
});
test("fighter heals using real die and level, then action surge allows exactly one added action",()=>{
 let a=use(character("Guerriero",5),"second-wind",{amount:7});
 expect(a.pf_attuali).toBe("32");expect(pool(a,"second-wind").available).toBe(0);
 a=merge(a,consumeTurnAction(a,"action"));a=use(a,"surge");expect(actionBlock(a,"action")).toBe("");
 expect(()=>use(a,"surge")).toThrow();a=merge(a,consumeTurnAction(a,"action"));expect(actionBlock(a,"action")).toMatch(/già/);
 expect(pool(rest(a,"breve"),"second-wind").available).toBe(1);
});
test("bard pool derives charisma and recovery; imported counter does not duplicate or refund spent uses",()=>{
 let a=character("Bardo",5,{risorse_gioco:[{id:"old",nome:"Ispirazione Bardica",totale:4,usati:1,recupero:"breve"}]});
 expect(managedClassResource(a,{name:"Ispirazione Bardica"})).toBe(true);
 a=use(a,"inspiration",{target:"A",distance:18,hears:true,otherCreature:true,noExistingDie:true});expect(a.risorse_gioco).toHaveLength(1);expect(pool(a,"inspiration").available).toBe(2);
 expect(pool(rest(a,"breve"),"inspiration").available).toBe(4);
 expect(pool(character("Bardo",1),"inspiration").available).toBe(4);
 const conflict=character("Bardo",5,{risorse_gioco:[{nome:"Ispirazione Bardica",totale:9,usati:1,recupero:"breve"}]});
 expect(()=>use(conflict,"inspiration")).toThrow(/incompatibile/);
});
test("druid and Stars share exactly one resource, transforms cannot overlap",()=>{
 let a=use(character("Druido",5,{sottoclasse:"Circolo delle Stelle"}),"wild-shape",{recordId:"Lupo",catalog});
 expect(sharedWildShape(a).available).toBe(1);expect(()=>activateStarryForm(a,"archer")).toThrow(/Selvatica/);
 expect(spellCastBlock(a,spell("Test"))).toMatch(/Selvatica/);
 a=merge(a,classEndActive(a,"wild"));a=round(a);a=merge(a,activateStarryForm(a,"archer"));expect(sharedWildShape(a).available).toBe(0);expect(a.risorse_gioco).toHaveLength(1);
});
test("rogue cunning is separate from sneak, and ki requires the attack before flurry",()=>{
 let a=character("Ladro");expect(()=>use(a,"sneak",{confirm:true})).toThrow(/dati verificati/);
 a=use(a,"cunning",{choice:"Scatto"});expect(turnState(a).bonus).toBe(true);
 expect(()=>use(a,"cunning",{choice:"Scatto"})).toThrow();
 expect(()=>use(character("Monaco"),"ki",{choice:"Raffica di Colpi",confirm:true})).toThrow(/Attacco/);
 let m=character("Monaco");m=merge(m,recordAttackAction(m,true));m=use(m,"ki",{choice:"Raffica di Colpi"});expect(pool(m,"ki").available).toBe(4);
 expect(pool(rest(m,"breve"),"ki").available).toBe(5);
});
test("paladin heals capped and smites using regular slots, ranger uses a slot for awareness",()=>{
 let p=use(character("Paladino",20),"lay",{amount:35,target:"self"});expect(p.pf_attuali).toBe("50");expect(pool(p,"lay").available).toBe(65);
 expect(()=>use(p,"smite",{slot:0,confirm:true})).toThrow(/dati verificati/);expect(p.slot_incantesimi[0].usati).toBe(0);
 const r=use(character("Ranger",5),"awareness",{slot:1});expect(r.slot_incantesimi[1].usati).toBe(1);expect(classState(r).active.awareness.rounds).toBe(20);
});
test("cleric channel and artificer tinkering/infusions and flash work automatically",()=>{
 const c=use(character("Chierico",6),"channel",{choice:"Scacciare Non Morti"});expect(pool(c,"channel").available).toBe(1);expect(pool(rest(c,"breve"),"channel").available).toBe(2);
 let a=character("Artefice",7);expect(()=>use(a,"tinker",{name:"Moneta luminosa",confirm:true})).toThrow(/dati verificati/);
 a=rest(a,"lungo");expect(()=>use(a,"infuse",{name:"Scudo",confirm:true})).toThrow(/dati verificati/);
 a=use(a,"flash");expect(pool(a,"flash").available).toBe(2);
});
test("wizard recovery limits and sorcerer created slots expire only at long rest",()=>{
 let w=character("Mago",5);w.slot_incantesimi=w.slot_incantesimi.map(r=>({...r,usati:r.totale}));
 expect(()=>use(w,"arcane",{recover:{0:1}})).toThrow(/riposo breve/);
 w=rest(w,"breve");expect(()=>use(w,"arcane",{recover:{1:2}})).toThrow(/budget/);
 w=use(w,"arcane",{recover:{1:1,0:1}});expect(w.slot_incantesimi.map(r=>r.usati)).toEqual([3,2,2]);expect(pool(w,"arcane").available).toBe(0);
 let s=use(character("Stregone"),"sorcery",{direction:"slot",level:2});expect(pool(s,"sorcery").available).toBe(2);expect(s.slot_incantesimi.at(-1).origine).toBe("tf:sorcery");
 s=round(s);s=use(s,"sorcery",{direction:"points",slot:0});expect(pool(s,"sorcery").available).toBe(3);
 expect(rest(s,"breve").slot_incantesimi.at(-1).origine).toBe("tf:sorcery");expect(rest(s,"lungo").slot_incantesimi).toHaveLength(3);
});
test("warlock pact restores on short; Arcanum uses a separate pool, chosen spell, normal spell action",()=>{
 let w=character("Warlock",11,{incantesimi:["Test A","Test B"]});
 w.slot_incantesimi[0].usati=3;w=rest(w,"breve");expect(w.slot_incantesimi[0].usati).toBe(0);
 w=merge(w,activateSpell(w,spell("Test A",6),{id:"a",arcanum:true}));expect(pool(w,"arcanum-6").available).toBe(0);expect(w.slot_incantesimi[0].usati).toBe(0);
 w=rest(w,"lungo");expect(pool(w,"arcanum-6").available).toBe(1);
 expect(()=>activateSpell(w,spell("Test B",6),{id:"b",arcanum:true})).toThrow(/già scelto/);
});
test("2024 partial recovery and extra action magic restriction are distinct from 2014",()=>{
 let f=character("Guerriero",5,{regolamento:"2024"});
 f=use(f,"second-wind",{amount:1});f=round(f);f=use(f,"second-wind",{amount:1});
 expect(pool(f,"second-wind").available).toBe(1);f=rest(f,"breve");expect(pool(f,"second-wind").available).toBe(2);
 f=merge(f,consumeTurnAction(f,"action"));f=use(f,"surge");expect(actionBlock(f,"action",{spell:true,ruleset:"2024"})).toMatch(/Magica/);expect(actionBlock(f,"action")).toBe("");
 let b=use(character("Barbaro",5,{regolamento:"2024"}),"rage");expect(classState(b).active.rage.rounds).toBe(100);b=round(b);expect(classState(b).active.rage.rounds).toBe(99);b=round(b);expect(classState(b).active.rage).toBeUndefined();
 const m=use(character("Monaco",5,{regolamento:"2024"}),"ki",{choice:"Raffica di Colpi"});expect(pool(m,"ki").available).toBe(4);
});
test("2024 ranger marks a target without a card or slot, concentration and resource are both enforced",()=>{
 let r=character("Ranger",5,{regolamento:"2024"});
 r=use(r,"hunter-mark",{name:"Lupo"});expect(pool(r,"hunter-mark").available).toBe(2);expect(r.slot_incantesimi[0].usati).toBe(0);
 expect(r.effetti_attivi[0]).toMatchObject({name:"Marchio del Cacciatore",concentration:true,remaining_rounds:600,note:"Lupo"});
 r=round(r);expect(()=>use(r,"hunter-mark",{name:"Orco"})).toThrow(/concentrazione/);
 expect(spellCastBlock(r,spell("Test",1,true),{sourceRefs:[]})).toMatch(/Concentrazione/);
});

test("rogue/fighter split uses distinct class levels, total proficiency and shared bonus/action and rest",()=>{
 let a=character("Ladro",5,{...rogueFighterComposition("Ladro",3,2),des:16});
 expect(gameClassContexts(a).map(c=>[c.id,c.level])).toEqual([["rogue",3],["fighter",2]]);
 expect(a.bonus_competenza).toBe(3);expect(a.dadi_vita).toBe("3d8 + 2d10");
 expect(rogueFighterPrerequisite(a)).toBe(true);
 expect(classFeatures(a).find(f=>f.id==="sneak").details).toContain("2d6");
 expect(classFeatures(a).map(f=>f.id)).toEqual(["sneak","cunning","second-wind","surge"]);
 a=use(a,"second-wind",{amount:5});expect(Number(a.pf_attuali)).toBe(27);
 expect(()=>use(a,"cunning",{choice:"Scatto"})).toThrow(/già utilizzata/i);
 a=use(a,"surge");expect(turnState(a).extraAction).toBe(true);expect(pool(a,"surge").available).toBe(0);
 a=rest(a,"breve");expect(pool(a,"second-wind").available).toBe(1);expect(pool(a,"surge").available).toBe(1);
 expect(gameClassContexts({...a,livello:6})).toEqual([]);
 expect(()=>rogueFighterComposition("Ladro",19,2)).toThrow();
 expect(classSlots(rogueFighterComposition("Ladro",3,2,"Mistificatore Arcano"))).toEqual([{livello:1,totale:2,usati:0,recupero:"lungo"}]);
});

const rows=(...pairs)=>pairs.map(([classe,livello,sottoclasse=""])=>({classe,livello,sottoclasse}));
const multi=(...pairs)=>withClassSlots({for:16,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:50,pf_attuali:35,...multiclassComposition(rows(...pairs))});
test("all 78 class pairs and every subset of 2–13 classes use the same generic composition",()=>{
 let count=0,pairs=0;
 for(let mask=1;mask<(1<<CLASS_NAMES.length);mask++){
  const selected=CLASS_NAMES.filter((_,i)=>mask&(1<<i));
  if(selected.length<2)continue;
  const a=multi(...selected.map(c=>[c,1]));
  expect(gameClassContexts(a).map(c=>c.name)).toEqual(selected);
  expect(a.livello).toBe(selected.length);
  expect(a.bonus_competenza).toBe(2+Math.floor((selected.length-1)/4));
  expect(multiclassPrerequisiteErrors(a)).toEqual([]);
  expect(classSlots(a).every(r=>r.totale>0&&r.livello>=1&&r.livello<=9)).toBe(true);
  if(selected.length===2)pairs++;
  count++;
 }
 expect(count).toBe(8178);expect(pairs).toBe(78);
});
test("each prerequisite is checked from all classes, including flexible fighter and double requirements",()=>{
 let a=multi(["Guerriero",2],["Paladino",3],["Ranger",2],["Monaco",2],["Artefice",1]);
 a={...a,for:12,des:13,car:12,sag:12,int:12};
 expect(multiclassPrerequisiteErrors(a)).toEqual(["Paladino: FOR almeno 13","Paladino: CAR almeno 13","Ranger: SAG almeno 13","Monaco: SAG almeno 13","Artefice: INT almeno 13"]);
 expect(()=>multiclassComposition(rows(["Druido",10],["Druido",2]))).toThrow();
 expect(()=>multiclassComposition(rows(["Druido",19],["Ranger",2]))).toThrow();
 expect(()=>multiclassComposition(rows(["Mago",1,"Invocazione"],["Ranger",2]))).toThrow();
 expect(gameClassContexts(multi(["Chierico",1,"Dominio della Vita"],["Warlock",1,"L'Immondo"])).map(c=>c.level)).toEqual([1,1]);
});
test("shared spellcasting rounds correctly, pact slots remain independent, and class ability uses total proficiency",()=>{
 const a=multi(["Druido",3],["Ranger",3],["Artefice",3],["Guerriero",3,"Cavaliere Mistico"],["Ladro",3,"Mistificatore Arcano"],["Warlock",2]);
 // 3 + floor(3/2) + ceil(3/2) + floor(3/3) + floor(3/3) = 8.
 expect(classSlots(a).map(r=>[r.livello,r.totale,r.recupero])).toEqual([[1,4,"lungo"],[2,3,"lungo"],[3,3,"lungo"],[4,2,"lungo"],[1,2,"breve"]]);
 expect(a.slot_incantesimi.at(-1).origine).toBe("tf:pact");
 expect(classSlots(multi(["Paladino",3],["Guerriero",2])).map(r=>r.totale)).toEqual([3]);
 expect(classSlots(multi(["Artefice",1],["Chierico",1])).map(r=>r.totale)).toEqual([3]);
 expect(classSpellcasting(a).find(c=>c.name==="Druido")).toMatchObject({maxSpellLevel:2,ability:"sag",dc:17,attack:9});
 expect(multiclassSpellBlock(a,{attributes:{classi:"Druido"}},4)).toMatch(/singole classi/);
 expect(multiclassSpellBlock(a,{attributes:{classi:"Druido"}},2)).toBe("");
 expect(multiclassSpellBlock(a,{attributes:{classi:"Ranger"}},2)).toMatch(/singole classi/);
 expect(multiclassSpellBlock(a,{attributes:{classi:"Warlock"}},1)).toBe("");
 const spent={...a,slot_incantesimi:a.slot_incantesimi.map(r=>({...r,usati:1}))};
 const short=rest(spent,"breve");
 expect(short.slot_incantesimi.map(r=>r.usati)).toEqual([1,1,1,1,0]);
 expect(rest(short,"lungo").slot_incantesimi.every(r=>r.usati===0)).toBe(true);
 expect(recomposeSlots(spent,a).every(r=>r.usati===1)).toBe(true);
});
test("Druid starry form and barbarian rage use their actual class level, not total",()=>{
 let d=multi(["Guerriero",8],["Druido",2,"Circolo delle Stelle"]);
 d=merge(d,activateStarryForm(d,"archer"));
 expect(d.trasformazione_attiva.variant).toBe("archer");
 expect(sharedWildShape(d).available).toBe(1);
 let b=multi(["Mago",10],["Barbaro",5]);
 b=use(b,"rage");
 expect(spellCastBlock(b,spell("Dardo Incantato"))).toMatch(/Ira/);
 b=round(b);expect(classState(b).active.rage).toBeUndefined();
});
test("cleric/paladin share Channel Divinity and sorcerer/warlock keep their slot pools separate",()=>{
 let a=multi(["Paladino",3,"Giuramento di Devozione"],["Chierico",6,"Dominio della Vita"]);
 expect(classFeatures(a).filter(f=>f.id==="channel")).toHaveLength(1);
 a=use(a,"channel",{choice:"Scacciare Non Morti"});expect(pool(a,"channel").available).toBe(1);
 let s=multi(["Stregone",3],["Warlock",2]);
 const baseline=s.slot_incantesimi.length;
 s=use(s,"sorcery",{direction:"slot",level:1});
 expect(s.slot_incantesimi).toHaveLength(baseline+1);
 expect(pool(s,"sorcery").available).toBe(1);
 expect(rest(s,"lungo").slot_incantesimi).toHaveLength(baseline);
});

test("Star Map grants Guiding Bolt casts equal to total proficiency, recovered only on long rest",()=>{
 const spellCard={...spell("Dardo Tracciante",1),attributes:{...spell("Dardo Tracciante",1).attributes,classi:"Chierico"}};
 const source={edition:"2014"},catalog={edition:"2014",spellAccess:[{name:"Dardo Tracciante",parent:"Druido",subclass:"Circolo delle Stelle",classLevel:2,spellLevel:1,mode:"prepared",source,requires:"star-map",freeFeature:"star-bolt"}]};
 let a=multi(["Druido",2,"Circolo delle Stelle"],["Guerriero",7]);
 a={...a,incantesimi:[]};
 const options={catalog,slot:"free",specialCast:true,freeFeature:"star-bolt",id:"bolt"};
 expect(pool(a,"star-bolt").total).toBe(4);
 expect(()=>activateSpell(a,spellCard,{...options,freeFeature:undefined})).toThrow(/privilegio verificato/);
 for(let i=0;i<4;i++){const patch=activateSpell(a,spellCard,{...options,id:"bolt:"+i});expect(patch.slot_incantesimi).toBeUndefined();a=round(merge(a,patch));}
 expect(pool(a,"star-bolt").available).toBe(0);
 expect(()=>activateSpell(a,spellCard,options)).toThrow(/esauriti/);
 expect(pool(rest(a,"breve"),"star-bolt").available).toBe(0);
 const ordinary=activateSpell(a,spellCard,{catalog,id:"ordinary"});
 expect(ordinary.slot_incantesimi[0].usati).toBe(1);
 a=rest(a,"lungo");
 expect(pool(a,"star-bolt").available).toBe(4);
 expect(()=>activateSpell({...a,carta_celeste_smarrita:true},spellCard,options)).toThrow();
 expect(()=>activateSpell({...a,incantesimi:["Dardo Incantato"]},spell("Dardo Incantato"),options)).toThrow(/privilegio verificato/);
});

test("every two-class level distribution through character level 20 preserves class gates and independent spell pools",()=>{
 const full=new Set(["Bardo","Chierico","Druido","Stregone","Mago"]);
 const half=new Set(["Paladino","Ranger"]);
 const third=new Set(["Guerriero","Ladro"]);
 const oracle=[[],[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
 const entry=(n,l)=>[n,l,l>=3&&n==="Guerriero"?"Cavaliere Mistico":l>=3&&n==="Ladro"?"Mistificatore Arcano":""];
 const weight=([name,l,sub],shared)=>full.has(name)?l:name==="Artefice"?Math.ceil(l/2):half.has(name)&&l>=2?(shared?Math.floor(l/2):Math.ceil(l/2)):third.has(name)&&sub?(shared?Math.floor(l/3):Math.ceil(l/3)):0;
 let count=0;
 for(let i=0;i<CLASS_NAMES.length;i++)for(let j=i+1;j<CLASS_NAMES.length;j++)for(let x=1;x<20;x++)for(let y=1;x+y<=20;y++){
  for(const order of [[entry(CLASS_NAMES[i],x),entry(CLASS_NAMES[j],y)],[entry(CLASS_NAMES[j],y),entry(CLASS_NAMES[i],x)]]){
   const a=multi(...order),ctx=gameClassContexts(a),shared=order.filter(v=>weight(v,false)>0).length>1;
   const spellLevel=order.reduce((n,v)=>n+weight(v,shared),0),slots=classSlots(a);
   const pact=order.find(v=>v[0]==="Warlock");
   const ordinary=slots.filter(s=>s.recupero==="lungo").map(s=>s.totale);
   const pactRows=slots.filter(s=>s.recupero==="breve");
   const prof=2+Math.floor((x+y-1)/4);
   const ok=a.livello===x+y&&a.bonus_competenza===prof&&ctx.length===2&&ctx.every((c,index)=>c.name===order[index][0]&&c.level===order[index][1])&&JSON.stringify(ordinary)===JSON.stringify(oracle[spellLevel])&&pactRows.length===(pact?1:0)&&(!pact||pactRows[0].livello===Math.min(5,Math.ceil(pact[1]/2))&&pactRows[0].totale===(pact[1]===1?1:pact[1]<11?2:pact[1]<17?3:4));
   if(!ok)throw Error("Composizione non conforme: "+JSON.stringify({order,ctx,slots,spellLevel}));
   count++;
  }
 }
 expect(count).toBe(29640);
});

test("optional Tasha membership only applies after setting the campaign choice",()=>{
 const a={classe:"Bardo",livello:3,car:16,regolamento:"2014",incantesimi:["Comando"]};
 const card={name:"Comando",attributes:{livello:1}};
 const catalog={edition:"2014",baseSpellAccess:[{name:"Comando",spellLevel:1,classes:["cleric","paladin"],optionalClasses:["bard"],coreIndexed:true}]};
 expect(multiclassSpellBlock(a,card,1,{catalog,learning:true})).toMatch(/non disponibile/);
 const enabled={...a,...setOptionalSpellLists(a,true)};
 expect(optionalSpellListsEnabled(enabled)).toBe(true);
 expect(multiclassSpellBlock(enabled,card,1,{catalog,learning:true})).toBe("");
 expect(multiclassSpellBlock({...enabled,...setOptionalSpellLists(enabled,false)},card,1,{catalog})).toMatch(/non disponibile/);
 expect(enabled.incantesimi).toEqual(["Comando"]);
});

test("Sorcerous Restoration at sorcerer level 20 restores up to four sorcery points per short rest",()=>{
 const a=character("Stregone",20),f=classFeatures(a).find(r=>r.id==="sorcery");
 let c=merge(a,adjustClassPool(a,f,7));
 c=rest(c,"breve");expect(pool(c,"sorcery").available).toBe(17);
 c=rest(c,"breve");expect(pool(c,"sorcery").available).toBe(20);
 const lower=character("Stregone",19),g=classFeatures(lower).find(r=>r.id==="sorcery");
 expect(pool(rest(merge(lower,adjustClassPool(lower,g,6)),"breve"),"sorcery").available).toBe(13);
});
test("Eldritch Master restores only spent pact slots after a minute, once per long rest",()=>{
 const a=character("Warlock",20),c={...a,slot_incantesimi:[{livello:5,totale:4,usati:3,recupero:"breve"},{livello:3,totale:1,usati:1,recupero:"lungo"}]};
 expect(()=>use(c,"eldritch-master",{seconds:59})).toThrow();
 const restored=use(c,"eldritch-master",{seconds:60});
 expect(restored.slot_incantesimi.map(r=>r.usati)).toEqual([0,1]);
 expect(pool(restored,"eldritch-master").available).toBe(0);
 expect(()=>use({...restored,slot_incantesimi:c.slot_incantesimi},"eldritch-master",{seconds:60})).toThrow();
 expect(pool(rest(restored,"lungo"),"eldritch-master").available).toBe(1);
 expect(()=>use(character("Warlock",19),"eldritch-master",{seconds:60})).toThrow();
});

test("Tasha optional class lists are independent and preserve legacy global choice, including multiclass slot source",()=>{
 const a={...multiclassComposition([{classe:"Bardo",livello:5},{classe:"Chierico",livello:5}]),car:16,sag:16};
 const catalog={edition:"2014",baseSpellAccess:[
  {name:"Aura di Vitalità",spellLevel:3,classes:["paladin"],optionalClasses:["cleric","druid"],coreIndexed:true,optionalIndexed:true},
  {name:"Fortezza della Mente",spellLevel:3,classes:[],optionalClasses:["bard","wizard"],coreIndexed:false,optionalIndexed:true},
  {name:"Comando",spellLevel:1,classes:["cleric","paladin"],optionalClasses:["bard"],coreIndexed:true,optionalIndexed:true},
 ]};
 const options={catalog,learning:true},card=(name,livello)=>({name,attributes:{livello}});
 const choices=(attrs,name,level)=>spellClassCandidates(attrs,card(name,level),level,options).map(r=>r.id);
 expect(choices(a,"Aura di Vitalità",3)).toEqual([]);
 const b={...a,...setOptionalSpellLists(a,true,undefined,"cleric")};
 expect(optionalSpellListsEnabled(b,"cleric")).toBe(true);
 expect(optionalSpellListsEnabled(b,"bard")).toBe(false);
 expect(choices(b,"Aura di Vitalità",3)).toEqual(["cleric"]);
 expect(choices(b,"Fortezza della Mente",3)).toEqual([]);
 expect(choices(b,"Comando",1)).toEqual(["cleric"]);
 const c={...b,...setOptionalSpellLists(b,true,undefined,"bard")};
 expect(choices(c,"Fortezza della Mente",3)).toEqual(["bard"]);
 expect(choices(c,"Comando",1)).toEqual(["bard","cleric"]);
 const global={...a,...setOptionalSpellLists(a,true)},d={...global,...setOptionalSpellLists(global,false,undefined,"cleric")};
 expect(optionalSpellListsEnabled(d,"cleric")).toBe(false);
 expect(optionalSpellListsEnabled(d,"bard")).toBe(true);
 expect(choices(d,"Aura di Vitalità",3)).toEqual([]);
 expect(spellClassCandidates(b,{...card("Fortezza della Mente",3),attributes:{livello:3,classi:["Bardo"]}},3,{catalog,learning:false})).toEqual([]);
});

test("equipped casting abilities update independent multiclass DC and attacks without affecting spell access or base values",()=>{
 const a={...multiclassComposition([{classe:"Mago",livello:3},{classe:"Chierico",livello:2}]),regolamento:"2014",int:16,sag:18};
 const dynamic={status:"ready",hasActive:true,scores:{int:22,sag:20}};
 const base=classSpellcasting(a),live=classSpellcasting(a,[],dynamic);
 expect(base.map(c=>[c.id,c.dc,c.attack])).toEqual([["wizard",14,6],["cleric",15,7]]);
 expect(live.map(c=>[c.id,c.dc,c.attack,c.maxSpellLevel])).toEqual([["wizard",17,9,2],["cleric",16,8,1]]);
 const c=spell("Individuazione del Magico",1),catalog={edition:"2014",baseSpellAccess:[{name:c.name,spellLevel:1,classes:["wizard","cleric"],coreIndexed:true}]};
 expect(spellClassCandidates(a,c,1,{catalog,dynamic}).map(r=>[r.id,r.dc])).toEqual([["wizard",17],["cleric",16]]);
 expect(classSpellcasting(a,[],{status:"loading",hasActive:true}).every(r=>r.dc===null&&r.attack===null)).toBe(true);
 expect(a.int).toBe(16);expect(a.sag).toBe(18);
});
