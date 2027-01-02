import {rightTool,storeSpell,produceStoredSpell,storedSpellInfo,storedSpellConcentrationBlock,storedSpellState,soulArtificeSave} from "./artificerBase";
import {classState,multiclassComposition} from "./classFeatures";
import {restGame} from "./characterPlay";
import {nextRound,activeEffects,endEffect} from "./characterLivingCards";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
const a={classe:"Artefice",livello:20,regolamento:"2014",int:18,for:12,des:12,cos:14,punti_ferita:100,pf_attuali:50,equipaggiamento:["Arnesi da Scasso","Mazza","Strumenti da Fabbro"],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
const rested={...a,equipaggiamento_attivo:{main:{card_id:"ma",name:"Mazza",type:"weapon"}},privilegi_classe_gioco:{...classState(a),long:true}};
const spell=(name,livello,durata="Istantanea",concentrazione="No")=>({id:name,type:"spell",name,attributes:{livello,tempo_lancio:"1 azione",durata,concentrazione,classi:["Artefice"]}});
const cure=spell("Cura Ferite",1),web=spell("Ragnatela",2,"1 ora","Sì"),not=spell("Palla di Fuoco",3);
const source={edition:"2014"},catalog={edition:"2014",tools:[{id:"f",name:"Strumenti da Fabbro",key:"strumenti da fabbro",source},{id:"c",name:"Scorte da Calligrafo",key:"scorte da calligrafo",source}],weapons:[{name:"Mazza",source}],baseSpells:[cure,web,not],baseSpellAccess:[{name:cure.name,spellLevel:1,classes:["artificer"]},{name:web.name,spellLevel:2,classes:["artificer"]},{name:not.name,spellLevel:3,classes:["artificer"]}]};
test("Right Tool creates one set after real elapsed hour; prior created tool vanishes without deleting ordinary one",()=>{
 const equipped={...a,equipaggiamento_attivo:{main:{card_id:"tools",name:"Arnesi da Scasso",type:"item"}}};expect(()=>rightTool(a,{id:"f",completed:true,touch:true},catalog)).toThrow(/impugnati/);const p=rightTool(equipped,{id:"f",completed:true},catalog);
 expect(p.equipaggiamento).toEqual([...a.equipaggiamento,{nome:"Strumenti da Fabbro",artefice_tool:true,reference_id:"f"}]);
 const q=rightTool({...equipped,...p},{id:"c",completed:true},catalog);
 expect(q.equipaggiamento).toEqual([...a.equipaggiamento,{nome:"Scorte da Calligrafo",artefice_tool:true,reference_id:"c"}]);
 expect(()=>rightTool({...a,equipaggiamento:[]},{id:"f",completed:true,touch:true},catalog)).toThrow();
});
test("Spell storing item uses actual artificer list, a single stored spell after long rest, 2 INT uses, no slot or casting",()=>{
 const p=storeSpell(rested,{item:"inventory:1",spell:"Cura Ferite"},catalog),b={...rested,...p};
 expect(storedSpellState(b)).toMatchObject({total:8,uses:0});
 expect(()=>storeSpell(b,{item:"inventory:1",spell:"Ragnatela"},catalog)).toThrow();
 expect(()=>storeSpell(rested,{item:"inventory:1",spell:"Palla di Fuoco"},catalog)).toThrow();
 const q=produceStoredSpell(b,{id:"x",holder:"Me",self:true,held:true,healTarget:"Me stesso",healRoll:6},catalog);
 expect(q).toMatchObject({pf_attuali:"60",turno_gioco:{action:true},incantesimo_custodito_gioco:{uses:1,last:{healing:10}}});
 expect(q.slot_incantesimi).toBeUndefined();expect(q.turno_gioco.otherSpell).not.toBe(true);
 const c={...b,...q},external=produceStoredSpell(c,{holder:"Alleato",held:true,self:false,healTarget:"A",healRoll:4},catalog);
 expect(external.turno_gioco).toBeUndefined();expect(external.incantesimo_custodito_gioco.uses).toBe(2);
 const d={...c,...restGame(c,"lungo")};expect(storedSpellState(d)).toMatchObject({uses:1,created:false});
 const e={...d,...storeSpell(d,{item:"inventory:1",spell:"Ragnatela"},catalog)};
 const effect=produceStoredSpell(e,{id:"web",holder:"Me",self:true,held:true},catalog);
 expect(activeEffects({...e,...effect})[0]).toMatchObject({name:"Ragnatela",concentration:true,remaining_rounds:600});
});
test("stored item preserves existing wearer concentration; a different holder has independent concentration",()=>{
 let b={...rested,...storeSpell(rested,{item:"inventory:1",spell:"Ragnatela"},catalog)};
 const old={id:"old",name:"Benedizione",kind:"spell",mode:"rounds",remaining_rounds:10,concentration:true,note:"",duration_label:"1 minuto"};b={...b,effetti_attivi:[old]};
 const input={id:"web",holder:"Me",self:true,held:true};
 expect(storedSpellConcentrationBlock(b,web,catalog,true)).toMatch(/Concentrazione già occupata/);
 expect(()=>produceStoredSpell(b,input,catalog)).toThrow(/Concentrazione già occupata/);
 expect(storedSpellState(b).uses).toBe(0);
 const ally=produceStoredSpell(b,{...input,self:false,holder:"Alleato"},catalog);expect(ally.effetti_attivi).toBeUndefined();expect(ally.turno_gioco).toBeUndefined();expect(ally.incantesimo_custodito_gioco.uses).toBe(1);
 b={...b,...ally,...endEffect(b,"old")};const patch=produceStoredSpell(b,input,catalog);expect(patch.effetti_attivi).toMatchObject([{name:"Ragnatela",concentration:true}]);expect(patch.incantesimo_custodito_gioco.uses).toBe(2);expect(patch.slot_incantesimi).toBeUndefined();
});
test("Soul of Artifice saving throws count distinct actual attunements and real reaction prevents nonmassive drop",()=>{
 const b={...a,effetti_equipaggiamento:{attuned:[{id:"1",name:"A"},{id:"2",name:"B"}]},infusioni_artefice:{version:1,known:["x","y"],active:[{key:"x",name:"X",target:"2",item:"B",attune:true,attuned:true},{key:"y",name:"Y",target:"3",item:"C",attune:true,attuned:true}],replacedAt:0}};
 expect(soulArtificeSave(b)).toBe(3);expect(resolveCheck(b,{kind:"save",ability:"des",roll:10}).total).toBe(14);
 const offer=resolveDamageEvent(b,{amount:55,kind:"other",type:"Fuoco"});expect(offer.survivalOffer.options.map(r=>r.id)).toContain("soul-artifice:x");
 const saved=resolveDamageEvent(b,{amount:55,kind:"other",type:"Fuoco",survivalChoice:"soul-artifice:x"}).patch;
 expect(saved.pf_attuali).toBe("1");expect(saved.turno_gioco.reaction).toBe(true);expect(saved.infusioni_artefice.active.map(r=>r.key)).toEqual(["y"]);
 expect(resolveDamageEvent(b,{amount:160,kind:"other",type:"Fuoco"}).survivalOffer.options).toEqual([]);
});

test('Artificer spell focus is a proficient tool actually held, a held infused item, or active worn Arcane Armor',()=>{
 const {artificerCastingFocus}=require('./artificerBase');
 expect(artificerCastingFocus(a)).toBeNull();
 const tools={...a,equipaggiamento_attivo:{main:{card_id:'tool',name:'Arnesi da Scasso',type:'item'}}};expect(artificerCastingFocus(tools)).toEqual({kind:'tool',id:'tool',name:'Arnesi da Scasso',held:true});
 const untrained={...a,equipaggiamento_attivo:{main:{card_id:'tool',name:'Strumenti da Fabbro',type:'item'}}};expect(artificerCastingFocus(untrained)).toBeNull();
 const trained={...untrained,strumenti:['Strumenti da Fabbro']};expect(artificerCastingFocus(trained)?.kind).toBe('tool');
 const infused={...a,equipaggiamento_attivo:{off:{card_id:'mace',name:'Mazza',type:'weapon'}},infusioni_artefice:{version:1,known:['arma potenziata'],active:[{key:'arma potenziata',target:'mace',item:'Mazza',name:'Arma Potenziata',attune:false}],replacedAt:0}};expect(artificerCastingFocus(infused)).toMatchObject({kind:'infused',id:'mace',held:true});
 const armor={...a,sottoclasse:'Armaiolo',equipaggiamento_attivo:{armor:{card_id:'armor',name:'Armatura di piastre',type:'armor'}},armaiolo_gioco:{version:1,armor:{id:'armor',name:'Armatura di piastre'},model:'guardian',used:0,pullUsed:0,fieldActive:false,marks:[],last:null}};expect(artificerCastingFocus(armor)).toEqual({kind:'arcane-armor',id:'armor',name:'Armatura di piastre',held:false});expect(artificerCastingFocus({...armor,equipaggiamento_attivo:{}})).toBeNull();
});

test("Stored spell automatically requires the exact held item on a multiclass sheet, not a checkbox",()=>{
 const mixed={...rested,...multiclassComposition([{classe:"Artefice",livello:11},{classe:"Chierico",livello:2}]),equipaggiamento:[{nome:"Mazza",card_id:"ma"},{nome:"Mazza",card_id:"mb"}]};
 const b={...mixed,...storeSpell(mixed,{item:"ma",spell:"Cura Ferite"},catalog)};
 const input={holder:"Me stesso",self:true,healTarget:"Me stesso",healRoll:6};
 expect(produceStoredSpell(b,input,catalog)).toMatchObject({pf_attuali:"60",turno_gioco:{action:true},incantesimo_custodito_gioco:{uses:1,last:{healing:10,dc:17,attack:9}}});
 for(const eq of [{},{ready1:{card_id:"ma",name:"Mazza",type:"weapon"}},{main:{card_id:"mb",name:"Mazza",type:"weapon"}}]){
  const no={...b,equipaggiamento_attivo:eq};
  expect(()=>produceStoredSpell(no,{...input,held:true},catalog)).toThrow(/impugna/);
  expect(storedSpellState(no).uses).toBe(0);
 }
 const legacy={...rested,...storeSpell(rested,{item:"inventory:1",spell:"Cura Ferite"},catalog)};
 expect(()=>produceStoredSpell({...legacy,equipaggiamento:[...legacy.equipaggiamento,"Mazza"]},{...input,held:true},catalog)).toThrow();
 expect(produceStoredSpell(legacy,input,catalog).incantesimo_custodito_gioco.uses).toBe(1);
 const refOnly={...rested,equipaggiamento:[{nome:"Mazza",reference_id:"mace-ref"}],equipaggiamento_attivo:{main:{card_id:"ma",name:"Mazza",type:"weapon"}}};
 const imported={...refOnly,...storeSpell(refOnly,{item:"mace-ref",spell:"Cura Ferite"},catalog)};
 expect(produceStoredSpell(imported,input,catalog).incantesimo_custodito_gioco.uses).toBe(1);
 expect(()=>produceStoredSpell({...imported,equipaggiamento:[...imported.equipaggiamento,{nome:"Mazza",reference_id:"other"}]},{...input,held:true},catalog)).toThrow();
 expect(()=>produceStoredSpell({...b,equipaggiamento_attivo:{}},{holder:"Alleato",held:false,self:false},catalog)).toThrow();
 expect(produceStoredSpell({...b,equipaggiamento_attivo:{}},{holder:"Alleato",held:true,self:false},catalog).turno_gioco).toBeUndefined();
});

test("Spell-storing item capacity uses equipped Intelligence when stored; live DC and healing use actual Intelligence without changing stored count or base score",()=>{
 const equipped={status:"ready",hasActive:true,scores:{int:22}},base={...rested,int:16};
 expect(()=>storeSpell(base,{item:"inventory:1",spell:"Cura Ferite"},catalog,[],{status:"loading",hasActive:true})).toThrow(/Intelligenza effettiva/);
 const b={...base,...storeSpell(base,{item:"inventory:1",spell:"Cura Ferite"},catalog,[],equipped)};
 expect(storedSpellState(b)).toMatchObject({total:12,uses:0});
 expect(storedSpellInfo(b,catalog,[],equipped)).toMatchObject({available:12,dc:20,attack:12,pendingInt:false});
 const c=produceStoredSpell(b,{id:"live",holder:"Me stesso",self:true,healTarget:"Me stesso",healRoll:6},catalog,[],equipped);
 expect(c.incantesimo_custodito_gioco).toMatchObject({total:12,uses:1,last:{healing:12,dc:20,attack:12}});expect(c.pf_attuali).toBe("62");expect(c.int).toBeUndefined();
 expect(storedSpellInfo(b,catalog,[],{status:"ready",hasActive:false,scores:{int:16}})).toMatchObject({available:12,dc:17,attack:9});
 expect(()=>produceStoredSpell(b,{holder:"Me stesso",self:true,healTarget:"Me stesso",healRoll:6},catalog,[],{status:"loading",hasActive:true})).toThrow(/Intelligenza effettiva/);
});
