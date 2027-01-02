import {eldritchBeamPlan,resolveEldritchBeams,invocationRangeCard} from "./eldritchBeams";
import {activateSpell} from "./characterLivingCards";
import {advanceTurn,turnState} from "./turnActions";
import {classSlots} from "./classFeatures";
import {elapseInvocationFeatures} from "./warlockInvocationFeatures";
const source={edition:"2014"},card={id:"beam",type:"spell",name:"Deflagrazione Occulta",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",gittata:"36 m",scuola:"Invocazione",attacco_incantesimo:"ranged",infligge_danno:true,tipi_danno:["forza"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack",per:"beam"}}};
const catalog={edition:"2014",baseSpells:[{...card,source}],baseSpellAccess:[{name:card.name,spellLevel:0,classes:["warlock"]}]};
const attrs={classe:"Warlock",livello:11,regolamento:"2014",car:18,cos:14,punti_ferita:50,pf_attuali:50,trucchetti:["Deflagrazione Occulta"],suppliche_conosciute:["agonizing","repelling","spear","lance-lethargy","grasp-hadar" ]};
const a={...attrs,slot_incantesimi:classSlots(attrs)};
const row=(name,first,rolls,extras={})=>({name,distance:30,first,ac:15,mode:"normal",extra:0,rolls,hexRolls:[],...extras});
test("three actual rays use independent d20 outcomes and target facts, agonizing applies to each hit only, slow and pull once per own turn",()=>{
 const inputs=[row("A",10,[6],{push:3,slow:true}),row("B",20,[5,7],{pull:true}),row("C",1,[])];
 const plan=eldritchBeamPlan(a,card);expect(plan).toMatchObject({count:3,attack:8,distance:90,agonizing:4});
 const result=resolveEldritchBeams(a,card,{eldritchBeams:inputs});expect(result.results.map(r=>[r.outcome,r.force,r.push,r.pull,r.slow])).toEqual([["hit",10,3,0,3],["critical",16,0,3,0],["miss",0,0,0,0]]);
 expect(result.total).toBe(26);expect(()=>resolveEldritchBeams(a,card,{eldritchBeams:[inputs[0],{...inputs[1],slow:true},inputs[2]]})).toThrow(/Letargia/);
 expect(()=>resolveEldritchBeams(a,card,{eldritchBeams:[{...inputs[0],distance:91},inputs[1],inputs[2]]})).toThrow(/gittata|entro/);
 const p=activateSpell(a,card,{catalog,id:"cast",eldritchBeams:inputs});const b={...a,...p};expect(b.turno_gioco.action).toBe(true);expect(b.turno_gioco.lastEldritchBeams).toHaveLength(3);expect(b.suppliche_azioni_gioco.beamSlow[0]).toEqual({name:"A",remaining:2});expect(p.slot_incantesimi).toBeUndefined();
 expect(elapseInvocationFeatures(b,1).suppliche_azioni_gioco.beamSlow[0].remaining).toBe(1);expect(elapseInvocationFeatures(b,2).suppliche_azioni_gioco.beamSlow).toEqual([]);
});
test("Hexblade curse crit and Hex damage are tracked per real target, not doubled modifier",()=>{
 const c={...a,sottoclasse:"Lama del Sortilegio",privilegi_classe_gioco:{version:1,active:{"hexblade-curse":{name:"Maledizione",target:"A",rounds:10}},marks:{},items:{},short:false,long:false},effetti_attivi:[{id:"hex",kind:"spell",name:"Sortilegio",source_card_id:"hex",concentration:true,mode:"rounds",remaining_rounds:10,note:"",duration_label:"1 ora",invocation_curse_target:"A"}]};
 const r=resolveEldritchBeams(c,card,{eldritchBeams:[row("A",19,[5,5],{hexRolls:[2,3]}),row("B",19,[4]),row("C",1,[])]});
 expect(r.results[0]).toMatchObject({outcome:"critical",force:18,necrotic:5});expect(r.results[1]).toMatchObject({outcome:"hit",force:8,necrotic:0});
});

test('Hadar pull and Lethargy slow forbidden outside own turn while Repelling remains per hit',()=>{
 const options={reactionOutside:true};expect(eldritchBeamPlan(a,card,options)).toMatchObject({push:true,pull:false,slow:false});
 const inputs=[row('A',10,[6],{push:3}),row('B',10,[7],{push:3}),row('C',1,[])];
 expect(resolveEldritchBeams(a,card,{...options,eldritchBeams:inputs}).results.map(r=>r.push)).toEqual([3,3,0]);
 for(const mod of [{pull:true},{slow:true}])expect(()=>resolveEldritchBeams(a,card,{...options,eldritchBeams:[{...inputs[0],...mod},inputs[1],inputs[2]]})).toThrow();
});

test('Ranger 18 / Warlock 2 Feral Senses exposes all four actual rays even without a beam invocation, independently preserves close range and other disadvantage',()=>{
 const {multiclassComposition}=require('./classFeatures');
 const r={...a,...multiclassComposition([{classe:'Ranger',livello:18},{classe:'Warlock',livello:2}]),sag:16,des:14,suppliche_conosciute:[],trucchetti:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}]};
 const actualCatalog={...catalog,baseSpellAccess:[{...catalog.baseSpellAccess[0],coreIndexed:true}]};
 expect(eldritchBeamPlan(r,card,{catalog:actualCatalog})).toMatchObject({count:4,feral:true,senses:true,attack:10});
 const inputs=[row('A',8,[5],{unseenTarget:true}),row('B',8,[],{unseenTarget:true,adjacentThreat:true,second:2}),row('C',8,[],{unseenTarget:true,mode:'disadvantage',second:2}),row('D',8,[5],{unseenTarget:false})];
 const p=activateSpell(r,card,{catalog:actualCatalog,id:'feral-rays',eldritchBeams:inputs}),b={...r,...p};
 expect(turnState(b).lastEldritchBeams.map(x=>[x.outcome,x.roll??'normal',x.feralUnseen??false])).toEqual([['hit','normal',true],['miss','disadvantage',true],['miss','disadvantage',true],['hit','normal',false]]);
 expect(()=>resolveEldritchBeams(r,card,{catalog:actualCatalog,eldritchBeams:[{...inputs[0],targetCreature:false},...inputs.slice(1)]})).toThrow();
});

test('Ranger 20 with Magic Initiate Eldritch Blast spends Foe Slayer on exactly one actual ray, shared with the normal attack ledger',()=>{
 const {chooseRangerEnemy}=require('./rangerExploration'),{foeSlayerInfo}=require('./rangerFoeSlayer');
 const talent={nome:'Iniziato Alla Magia',automazione:'magic-initiate',classe_talento:'warlock',trucchetti_talento:[{name:card.name,level:0,id:card.id}]};
 let r={classe:'Ranger',livello:20,regolamento:'2014',for:14,des:16,cos:14,int:12,sag:18,car:18,punti_ferita:100,pf_attuali:85,talenti:[talent],incantesimi:[]};r={...r,...chooseRangerEnemy(r,{type:'undead'})};const cat={...catalog,baseSpellAccess:[{...catalog.baseSpellAccess[0],coreIndexed:true}]};
 const opts={catalog:cat,id:'foe-rays'};expect(eldritchBeamPlan(r,card,opts)).toMatchObject({count:4,attack:10,foeSlayer:true});
 const rows=[row('Ghoul',2,[5],{foeSlayer:{mode:'attack',type:'undead'}}),row('Goblin',8,[6]),row('Ombra',1,[]),row('Lich',8,[4])];
 const result=resolveEldritchBeams(r,card,{...opts,eldritchBeams:rows});expect(result.results.map(x=>[x.outcome,x.force])).toEqual([['hit',5],['hit',6],['miss',0],['hit',4]]);expect(result.foeSlayer).toMatchObject({mode:'attack',target:'Ghoul',bonus:4,before:12,after:16});
 expect(()=>resolveEldritchBeams(r,card,{...opts,eldritchBeams:[rows[0],{...rows[1],foeSlayer:{mode:'damage',type:'undead'}},...rows.slice(2)]})).toThrow(/soltanto un raggio/);
 expect(()=>resolveEldritchBeams(r,card,{...opts,eldritchBeams:[{...rows[0],foeSlayer:{mode:'attack',type:'fiend'}},...rows.slice(1)]})).toThrow();
 const c={...r,...activateSpell(r,card,{...opts,eldritchBeams:rows})};expect(turnState(c).lastFoeSlayer).toMatchObject({mode:'attack',target:'Ghoul',bonus:4});expect(foeSlayerInfo(c).canUse).toBe(false);expect(turnState(c).lastEldritchBeams[0].foeSlayer).toEqual(turnState(c).lastFoeSlayer);
 const next={...c,...advanceTurn(c)};const crit=[row('Ghoul',20,[5,6],{foeSlayer:{mode:'damage',type:'undead'}}),row('Goblin',8,[6]),row('Ombra',1,[]),row('Lich',8,[4])];const d=resolveEldritchBeams(next,card,{...opts,eldritchBeams:crit});expect(d.results[0]).toMatchObject({outcome:'critical',force:15,foeSlayer:{mode:'damage',bonus:4}});expect(d.total).toBe(25);expect(()=>resolveEldritchBeams(next,card,{...opts,reactionOutside:true,eldritchBeams:crit})).toThrow();
});

test('Fortunato chooses actual dice independently on multiple rays and spends one shared point per selected ray',()=>{
 const {multiclassComposition,classFeatures,featurePool,adjustClassPool}=require('./classFeatures');
 const c={...a,...multiclassComposition([{classe:'Warlock',livello:9},{classe:'Guerriero',livello:2}]),talenti:['Fortunato'],incantesimi:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}],slot_incantesimi:classSlots({...a,...multiclassComposition([{classe:'Warlock',livello:9},{classe:'Guerriero',livello:2}])})};
 const opts={catalog,id:'lucky-beams'},f=classFeatures(c).find(x=>x.id==='lucky');expect(eldritchBeamPlan(c,card,opts)).toMatchObject({count:3,luckyAvailable:3,attack:8});
 const inputs=[row('A',15,[6],{mode:'disadvantage',second:2,lucky:{extra:4,choice:'first'}}),row('B',1,[5,6],{lucky:{extra:20,choice:'extra'}}),row('C',1,[])];
 const r=resolveEldritchBeams(c,card,{...opts,eldritchBeams:inputs});expect(r.luckyCount).toBe(2);expect(r.results.map(x=>[x.natural,x.outcome,x.force])).toEqual([[15,'hit',10],[20,'critical',15],[1,'miss',0]]);
 const b={...c,...activateSpell(c,card,{...opts,eldritchBeams:inputs})};expect(featurePool(b,f).available).toBe(1);expect(turnState(b).lastEldritchBeams[0].lucky).toEqual({first:15,second:2,extra:4,mode:'disadvantage',choice:'first'});expect(turnState(b).lastEldritchBeams[1].lucky.second).toBeNull();expect(turnState(b).lastEldritchBeams[2]).not.toHaveProperty('lucky');
 const spent={...c,...adjustClassPool(c,f,2)};expect(()=>resolveEldritchBeams(spent,card,{...opts,eldritchBeams:inputs})).toThrow(/Fortunato/);
 expect(()=>resolveEldritchBeams(c,card,{...opts,eldritchBeams:[inputs[0],{...inputs[1],lucky:{extra:20,choice:'second'}},inputs[2]]})).toThrow();
 expect(()=>turnState({...b,turno_gioco:{...b.turno_gioco,lastEldritchBeams:[{...b.turno_gioco.lastEldritchBeams[0],natural:4},...b.turno_gioco.lastEldritchBeams.slice(1)]}})).toThrow(/Fortunato/);
});

test('actual Lucky die and Ranger Foe Slayer can change the same ray without spending or duplicating another ray',()=>{
 const {chooseRangerEnemy}=require('./rangerExploration'),{classFeatures,featurePool}=require('./classFeatures');
 const talent={nome:'Iniziato Alla Magia',automazione:'magic-initiate',classe_talento:'warlock',trucchetti_talento:[{name:card.name,level:0,id:card.id}]};
 let a={classe:'Ranger',livello:20,regolamento:'2014',for:14,des:16,cos:14,int:12,sag:18,car:18,punti_ferita:100,pf_attuali:85,talenti:[talent,'Fortunato'],incantesimi:[]};a={...a,...chooseRangerEnemy(a,{type:'undead'})};
 const opts={catalog:{...catalog,baseSpellAccess:[{...catalog.baseSpellAccess[0],coreIndexed:true}]},id:'lucky-foe'},inputs=[row('Ghoul',2,[5],{ac:18,lucky:{extra:4,choice:'extra'},foeSlayer:{mode:'attack',type:'undead'}}),row('B',8,[6]),row('C',1,[]),row('D',8,[4])];
 const p=activateSpell(a,card,{...opts,eldritchBeams:inputs}),b={...a,...p};expect(turnState(b).lastEldritchBeams[0]).toMatchObject({natural:4,attack:18,outcome:'hit',lucky:{extra:4},foeSlayer:{before:14,after:18}});expect(featurePool(b,classFeatures(b).find(f=>f.id==='lucky')).available).toBe(2);expect(turnState(b).lastEldritchBeams[1]).not.toHaveProperty('lucky');
});
test('Warlock Sorcerer shares actual Seeking and Empowered dice across Eldritch Blast, one action no slot',()=>{
 const {multiclassComposition,classFeatures,featurePool}=require('./classFeatures');
 const hero={...a,...multiclassComposition([{classe:'Warlock',livello:2},{classe:'Stregone',livello:3}]),car:18,suppliche_conosciute:['agonizing','repelling'],metamagia_conosciuta:['seeking','empowered'],trucchetti:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}],incantesimi:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}]};
 const cat={...catalog,baseSpellAccess:[{...catalog.baseSpellAccess[0],coreIndexed:true}]};const options={catalog:cat,metamagic:'empowered',seeking:true};
 expect(eldritchBeamPlan(hero,card,options)).toMatchObject({count:2,attack:7,agonizing:4,seeking:true,empowered:true});
 const rows=[row('A',1,[1,8],{seeking:{reroll:20},empoweredRerolls:{0:9},push:3}),row('B',12,[4])];const result=resolveEldritchBeams(hero,card,{...options,eldritchBeams:rows});expect(result.results.map(r=>[r.outcome,r.force])).toEqual([['critical',21],['hit',8]]);expect(result.rerolled).toBe(1);expect(result.total).toBe(29);
 const patch=activateSpell(hero,card,{...options,id:'meta-blast',eldritchBeams:rows}),next={...hero,...patch};expect(patch.slot_incantesimi).toBeUndefined();expect(turnState(next).action).toBe(true);expect(featurePool(next,classFeatures(next).find(f=>f.id==='sorcery')).available).toBe(0);expect(turnState(next).lastEldritchBeams[0]).toMatchObject({seeking:{original:1,selected:20},rerolled:1,push:3});
 expect(()=>resolveEldritchBeams(hero,card,{...options,eldritchBeams:rows,seekingOriginal:1,seekingReroll:20})).toThrow();expect(()=>resolveEldritchBeams(hero,card,{...options,eldritchBeams:[{...rows[0],first:20},rows[1]]})).toThrow();
 expect(()=>turnState({...next,turno_gioco:{...next.turno_gioco,lastEldritchBeams:[{...next.turno_gioco.lastEldritchBeams[0],seeking:{...result.seekingAttack,total:999}},next.turno_gioco.lastEldritchBeams[1]]}})).toThrow(/Metamagia/);
});
test('Metamagic enables real Eldritch Blast rays even without a beam invocation',()=>{
 const {multiclassComposition}=require('./classFeatures');const hero={...a,...multiclassComposition([{classe:'Warlock',livello:2},{classe:'Stregone',livello:3}]),car:16,suppliche_conosciute:[],metamagia_conosciuta:['empowered','subtle'],trucchetti:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}],incantesimi:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}]};
 const cat={...catalog,baseSpellAccess:[{...catalog.baseSpellAccess[0],coreIndexed:true}]};const options={catalog:cat,metamagic:'empowered'};expect(eldritchBeamPlan(hero,card,options)).toMatchObject({count:2,empowered:true,agonizing:0});
 const rows=[row('A',12,[1],{empoweredRerolls:{0:7}}),row('B',20,[3,4],{empoweredRerolls:{1:6}})];expect(resolveEldritchBeams(hero,card,{...options,eldritchBeams:rows}).results.map(r=>r.force)).toEqual([7,9]);expect(()=>resolveEldritchBeams({...hero,car:10},card,{...options,eldritchBeams:rows})).toThrow(/Potenziato/);
});

test('verified ordinary Eldritch Blast also exposes independent real rays without any invocation or talent',()=>{
 const hero={...a,suppliche_conosciute:[],incantesimi:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}]};const cat={...catalog,baseSpellAccess:[{...catalog.baseSpellAccess[0],coreIndexed:true}]};
 expect(eldritchBeamPlan(hero,card,{catalog:cat})).toMatchObject({count:3,attack:8,agonizing:0});expect(resolveEldritchBeams(hero,card,{catalog:cat,eldritchBeams:[row('A',20,[1,2]),row('B',1,[]),row('C',12,[4])]}).results.map(r=>r.force)).toEqual([3,0,4]);
});
test('Deflagrazione applies independent real force, Hex necrotic and Genie defenses per target',()=>{
 const {multiclassComposition}=require('./classFeatures'),{chooseGenie}=require('./geniePatron');
 let hero={...a,...multiclassComposition([{classe:'Warlock',livello:2,sottoclasse:'Il Genio'},{classe:'Stregone',livello:3}]),car:18,suppliche_conosciute:['agonizing','repelling'],trucchetti:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}],incantesimi:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}],effetti_attivi:[{id:'hex',kind:'spell',name:'Sortilegio',source_card_id:'hex',concentration:true,mode:'rounds',remaining_rounds:10,note:'',duration_label:'1 ora',invocation_curse_target:'A'}]};hero={...hero,...chooseGenie(hero,{type:'efreeti',shape:'ring'})};
 const cat={...catalog,baseSpellAccess:[{...catalog.baseSpellAccess[0],coreIndexed:true}]};expect(eldritchBeamPlan(hero,card,{catalog:cat})).toMatchObject({genieType:'fuoco'});
 const rows=[row('A',12,[6],{defense:'resistant',hexRolls:[5],hexDefense:'immune',genieDefense:'vulnerable'}),row('B',20,[7,8],{defense:'immune'})],opts={catalog:cat,id:'defensive-rays',eldritchBeams:rows};
 const v=resolveEldritchBeams(hero,card,opts);expect(v.results[0]).toMatchObject({rawForce:10,force:5,rawNecrotic:5,necrotic:0,genieDamage:6,genieWrath:{amount:3,type:'fuoco'}});expect(v.results[1]).toMatchObject({rawForce:19,force:0});expect(v.total).toBe(11);
 const next={...hero,...activateSpell(hero,card,opts)};expect(turnState(next).lastEldritchBeams[0].genieDamage).toBe(6);expect(turnState(next).genieWrath).toBe(true);expect(()=>turnState({...next,turno_gioco:{...next.turno_gioco,lastEldritchBeams:[{...v.results[0],force:100},v.results[1]]}})).toThrow();
 expect(()=>resolveEldritchBeams(hero,card,{...opts,eldritchBeams:[{...rows[0],defense:'invalid'},rows[1]]})).toThrow(/Difesa/);expect(()=>resolveEldritchBeams(hero,card,{...opts,eldritchBeams:[{...rows[0],cover:'full'},rows[1]]})).toThrow();
 const declined=resolveEldritchBeams(hero,card,{...opts,eldritchBeams:[{...rows[0],genieDecline:true},{...rows[1],genieDefense:'resistant'}]});expect(declined.results[0].genieWrath).toBeUndefined();expect(declined.results[1].genieDamage).toBe(1);
});

test('Fortunato opposing cancellation on one actual ray preserves original advantage and spends shared point once',()=>{
 const {multiclassComposition,classFeatures,featurePool}=require('./classFeatures'),hero={...a,...multiclassComposition([{classe:'Warlock',livello:2},{classe:'Guerriero',livello:3}]),car:18,suppliche_conosciute:['agonizing'],talenti:['Fortunato'],incantesimi:[{nome:card.name,classe_incantatrice:'warlock',livello_incantesimo:0}]};const cat={...catalog,baseSpellAccess:[{...catalog.baseSpellAccess[0],coreIndexed:true}]};
 const rows=[row('A',1,[6],{mode:'advantage',second:18,lucky:{opposingLuck:true,extra:'',choice:'original'}}),row('B',1,[])];const opts={catalog:cat,id:'cancel-lucky-rays',eldritchBeams:rows};const result=resolveEldritchBeams(hero,card,opts);expect(result.results[0]).toMatchObject({natural:18,outcome:'hit',lucky:{opposingLuck:true,extra:null,choice:'original'},force:10});expect(result.results[1].outcome).toBe('miss');const p=activateSpell(hero,card,opts),next={...hero,...p};expect(featurePool(next,classFeatures(next).find(f=>f.id==='lucky')).available).toBe(2);expect(turnState(next).lastEldritchBeams[0].lucky.opposingLuck).toBe(true);expect(()=>resolveEldritchBeams(hero,card,{...opts,eldritchBeams:[{...rows[0],lucky:{...rows[0].lucky,extra:20}},rows[1]]})).toThrow();
});

test("equipped Charisma updates ranged spell attack and Agonizing Blast per actual hit",()=>{
 const dynamic={status:"ready",hasActive:true,scores:{car:22}};
 const p=eldritchBeamPlan(a,card,{catalog,dynamic});expect(p).toMatchObject({attack:10,agonizing:6});
 const r=resolveEldritchBeams(a,card,{catalog,dynamic,eldritchBeams:[row("A",5,[4]),row("B",1,[]),row("C",1,[])]});
 expect(r.results[0]).toMatchObject({attack:15,outcome:"hit",force:10});expect(a.car).toBe(18);
 expect(eldritchBeamPlan(a,card,{catalog,dynamic:{status:"loading",hasActive:true}})).toBeNull();
});
