import {confusionEffect,confusionEvent,confusionSelf,confusionSelfPending,confusionActionBlock} from "./confusionRules";
import {activateSpell,nextRound,activeEffects} from "./characterLivingCards";
import {actionBlock} from "./turnActions";
import {movementRestriction} from "./classMovementSpeed";
import {restGame} from "./characterPlay";
import {multiclassComposition} from "./classFeatures";
const spell={id:"confuse",type:"spell",name:"Confusione",attributes:{livello:4,scuola:"Ammaliamento",tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 minuto",concentrazione:"Sì",gittata:"27 m",tiro_salvezza:"Saggezza"}};
const catalog={edition:"2014",baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:4,classes:["warlock","wizard"],coreIndexed:true}]};
const base={...multiclassComposition([{classe:"Warlock",livello:9,sottoclasse:"L’Immondo"},{classe:"Guerriero",livello:2}]),livello:11,regolamento:"2014",car:18,for:14,des:14,cos:14,int:12,sag:12,punti_ferita:60,pf_attuali:60,velocita:"9 m",suppliche_conosciute:["dreadful-word"],slot_incantesimi:[{livello:5,totale:2,usati:0,recupero:"breve"}]};
const save=(name,total=12,distance=4,self=false)=>({name,total,distance,self,immune:false,legendaryResistance:false});
const start={center:"Sala",centerDistance:27,clearPath:true,targets:[save("Orco"),save("Goblin",16),save("Ombra",10)]};
const m=(a,p)=>({...a,...p}),cast=(a,id="confuse",input=start)=>activateSpell(a,spell,{catalog,id,invocation:true,confusionStart:input});
const event=(a,input)=>m(a,confusionEvent(a,"confuse",input));
test("Dreadful Word actual pact slot 5 enlarges area, per-target saves, random behavior, repeats independently and long-rest resource",()=>{
 expect(()=>cast(base,"bad",{...start,targets:[save("Orco",12,4.6)]})).toThrow(/sfera/);
 let a=m(base,cast(base));expect(a.slot_incantesimi[0].usati).toBe(1);expect(confusionEffect(a).confusion).toMatchObject({slotLevel:5,radius:4.5,dc:16});expect(confusionEffect(a).confusion.targets.map(x=>x.name)).toEqual(["Orco","Ombra"]);
 a=event(a,{kind:"start",target:"Orco",turn:1,confirmTurn:true,roll:1,directionRoll:2});expect(confusionEffect(a).confusion.targets[0].behavior.direction).toBe("Nord-est");
 expect(()=>event(a,{kind:"end",target:"Orco",confirmTurn:true,total:16,immune:false,legendaryResistance:false})).toThrow(/comportamento/);
 expect(()=>event(a,{kind:"resolve",target:"Orco",confirmBehavior:true,moved:3,available:9,obstructed:false})).toThrow(/movimento/);
 a=event(a,{kind:"resolve",target:"Orco",confirmBehavior:true,moved:3,available:9,obstructed:true});a=event(a,{kind:"end",target:"Orco",confirmTurn:true,total:16,immune:false,legendaryResistance:false});expect(confusionEffect(a).confusion.targets.map(x=>x.name)).toEqual(["Ombra"]);expect(a.turno_gioco.action).toBe(true);
 a=event(a,{kind:"start",target:"Ombra",turn:1,confirmTurn:true,roll:7,candidates:["A","B"],choice:2});expect(confusionEffect(a).confusion.targets[0].behavior.target).toBe("B");
 a=event(a,{kind:"resolve",target:"Ombra",confirmBehavior:true,outcome:"hit"});a=event(a,{kind:"end",target:"Ombra",confirmTurn:true,total:10,immune:false,legendaryResistance:false});
 expect(()=>event(a,{kind:"start",target:"Ombra",turn:1,confirmTurn:true,roll:9})).toThrow(/prossimo/);a=event(a,{kind:"start",target:"Ombra",turn:2,confirmTurn:true,roll:9});expect(confusionEffect(a).confusion.targets[0].behavior.kind).toBe("normal");a=event(a,{kind:"end",target:"Ombra",confirmTurn:true,total:10,immune:false,legendaryResistance:true});expect(activeEffects(a)).toHaveLength(0);expect(a.slot_incantesimi[0].usati).toBe(1);
 expect(()=>cast(m(a,restGame(a,"breve")),"short")).toThrow();expect(()=>cast(m(a,restGame(a,"lungo")),"long")).not.toThrow();
});
test("all creatures include self inside area; self reaction and turn gates, mandatory idle behavior then normal turn",()=>{
 expect(()=>cast(base,"bad",{...start,centerDistance:3,targets:[save("Orco",10,2)]})).toThrow(/includi te stesso/);
 let a=m(base,cast(base,"confuse",{...start,centerDistance:3,targets:[save("Te stesso",10,3,true)]}));expect(confusionSelf(a).phase).toBe("end");expect(actionBlock(a,"reaction")).toMatch(/Confusione/);expect(()=>nextRound(a)).toThrow(/Confusione/);
 a=event(a,{kind:"end",target:"Te stesso",confirmTurn:true,total:10,immune:false,legendaryResistance:false});a=m(a,nextRound(a));expect(actionBlock(a,"action")).toMatch(/d10/);
 a=event(a,{kind:"start",target:"Te stesso",turn:1,confirmTurn:true,roll:3});expect(actionBlock(a,"action")).toMatch(/obbligatorio/);expect(actionBlock(a,"bonus")).toMatch(/obbligatorio/);expect(movementRestriction(a).factor).toBe(0);
 a=event(a,{kind:"end",target:"Te stesso",confirmTurn:true,total:10,immune:false,legendaryResistance:false});a=m(a,nextRound(a));a=event(a,{kind:"start",target:"Te stesso",turn:2,confirmTurn:true,roll:10});expect(actionBlock(a,"action")).toBe("");expect(actionBlock(a,"reaction")).toMatch(/Confusione/);expect(movementRestriction(a).factor).toBe(1);
});
test("self forced melee uses one actual weapon attack against random target; no Extra Attack afterward",()=>{
 const {recordClassAttack,attackLedger,attackRemaining}=require("./combatActions"),{gameClassContexts}=require("./classFeatures");
 let a=m(base,cast(base,"confuse",{...start,centerDistance:3,targets:[save("Te stesso",10,3,true)]}));a=event(a,{kind:"end",target:"Te stesso",confirmTurn:true,total:10,immune:false,legendaryResistance:false});a=m(a,nextRound(a));a=event(a,{kind:"start",target:"Te stesso",confirmTurn:true,turn:1,roll:7,candidates:["A","B"],choice:2});
 const weapon={id:"axe",name:"Ascia",source:{edition:"2014"},category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente",properties:"Versatile"};a={...a,equipaggiamento:["Ascia"]};
 const c={...catalog,weapons:[weapon],classes:[{name:"Warlock",source:{edition:"2014"},progression:[]},{name:"Guerriero",source:{edition:"2014"},progression:[]}]},context=gameClassContexts(a).find(x=>x.id==="fighter"),input={weaponId:"axe",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,confusionTarget:"B"};
 expect(attackRemaining(a,context,c)).toBe(1);expect(()=>recordClassAttack(a,context,c,{...input,confusionTarget:"A"})).toThrow(/creatura estratta/);
 a=m(a,recordClassAttack(a,context,c,input));expect(attackLedger(a)).toHaveLength(1);expect(confusionSelf(a).behavior.outcome).toBe("hit");expect(confusionSelf(a).phase).toBe("end");expect(attackRemaining(a,context,c)).toBe(0);
});

test('Ordinary Wizard Sorcerer Confusion chooses actual class DC and seventh-slot area',()=>{
 const a={...base,...multiclassComposition([{classe:'Mago',livello:7},{classe:'Stregone',livello:7}]),livello:14,int:18,car:14,suppliche_conosciute:[],incantesimi:[{nome:spell.name,classe_incantatrice:'wizard',livello_incantesimo:4},{nome:spell.name,classe_incantatrice:'sorcerer',livello_incantesimo:4}],slot_incantesimi:[{livello:7,totale:1,usati:0,recupero:'lungo'}]};
 const c={...catalog,baseSpellAccess:[{name:spell.name,spellLevel:4,classes:['wizard','sorcerer'],coreIndexed:true}]};
 const options={catalog:c,id:'ordinary-confusion',confusionStart:{...start,targets:[save('Orco',16,7.5)]}};
 expect(()=>activateSpell(a,spell,options)).toThrow(/classe effettiva/);
 const w=activateSpell(a,spell,{...options,confusionCaster:'wizard'}),s=activateSpell(a,spell,{...options,confusionCaster:'sorcerer'});
 expect(w.effetti_attivi[0].confusion).toMatchObject({dc:17,slotLevel:7,radius:7.5,caster:'wizard'});
 expect(s.effetti_attivi??[]).toHaveLength(0);expect(w.slot_incantesimi[0].usati).toBe(1);
 expect(()=>activateSpell(a,spell,{...options,confusionCaster:'wizard',confusionStart:{...start,targets:[save('Orco',10,7.6)]}})).toThrow(/sfera/);
});
