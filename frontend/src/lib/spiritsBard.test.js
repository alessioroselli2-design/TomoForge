import {chooseSpiritFocus,spiritState,spiritTaleRoll,spiritPool,restSpirits,spiritSession,spiritSessionKnown} from "./spiritsBard";
import {nextRound} from "./characterLivingCards";
const a={classe:"Bardo",sottoclasse:"Collegio degli Spiriti",livello:14,regolamento:"2014",car:18,for:10,des:14,cos:14,int:12,sag:12,punti_ferita:80,pf_attuali:50};
const m=(a,p)=>({...a,...p}),focus=a=>m(a,chooseSpiritFocus(a,{focus:"candela",held:true}));
test("tale roll consumes a shared inspiration, retains selected result and rest discards it",()=>{
 const b=focus(a),p=m(b,spiritTaleRoll(b,{rolls:[1,9],choice:1}));expect(spiritState(p).tale.number).toBe(9);expect(spiritPool(p).pool.available).toBe(spiritPool(b).pool.available-1);
 expect(()=>spiritTaleRoll(p,{rolls:[1,2],choice:0})).toThrow();expect(spiritState(m(p,nextRound(p))).tale.number).toBe(9);expect(spiritState(m(p,restSpirits(p,"breve"))).tale).toBeNull();
 const low=focus({...a,livello:3});expect(()=>spiritTaleRoll(low,{rolls:[1,2],choice:1})).toThrow();
});
test("session requires verified appropriate spell level/school within actual participants",()=>{
 const card={id:"detect",name:"Individuazione del Magico",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"Sì",scuola:"Divinazione"}},catalog={edition:"2014",baseSpells:[card]},b=focus(a);
 const p=m(b,spiritSession(b,{participants:2,spell:card.name,completed:true,willing:true,selfIncluded:true},catalog));
 expect(spiritSessionKnown(p,card,{catalog})).toBe(true);expect(()=>spiritSession(p,{participants:2,spell:card.name,completed:true,willing:true,selfIncluded:true},catalog)).toThrow();expect(spiritSessionKnown(m(p,restSpirits(p,"lungo")),card,{catalog})).toBe(false);
});
test("Mystical Connection doubles can choose any tale even above the current die",()=>{
 const b=focus(a),p=m(b,spiritTaleRoll(b,{rolls:[5,5],choiceNumber:12}));expect(spiritState(p).tale).toEqual({number:12,die:10});
 expect(()=>spiritTaleRoll(b,{rolls:[4,5],choiceNumber:12})).toThrow();
});
const core=require("./spiritsBard");
const target={name:"Orco",self:false,distance:5,visible:true},self={self:true};
const tale=(n,level=15)=>{const x=focus({...a,livello:level});return m(x,core.spiritTaleRoll(x,{rolls:[n,n],choice:0}));};
const ready=(n,level=15)=>m(tale(n,level),nextRound(tale(n,level)));
test("tales 1–3 actual self check, spell attack dice, shared temp HP",()=>{
 let p=ready(1);p=m(p,core.spiritTaleConfer(p,{target:self}));expect(core.spiritCheckBonus(p,"skill","int",7)).toBe(7);expect(()=>core.spiritCheckBonus(p,"save","int",7)).toThrow();
 p=ready(2);let q=m(p,core.spiritTaleConfer(p,{target,attack:{d1:20,ac:18},rolls:[2,3,4,5]}));expect(spiritState(q).last).toMatchObject({damage:18,type:"forza",attack:{outcome:"critical"}});expect(spiritState(q).tale).toBeNull();
 p=ready(3);q=m(p,core.spiritTaleConfer(p,{target,second:{self:true,distance:1,visible:true},rolls:[6]}));expect(Number(q.pf_temporanei)).toBe(10);expect(spiritState(q).last.temp).toBe(10);
});
test("tales 4–6 consume real action/reaction, record retaliation, temp and physical bonuses",()=>{
 let p=ready(4);p=m(p,core.spiritTaleConfer(p,{target:self,teleport:{use:true,reaction:true,distance:6,visible:true,unoccupied:true},allies:[]}));expect(p.turno_gioco).toMatchObject({action:true,reaction:true});expect(spiritState(p).last.teleport).toBe(6);
 p=ready(5);p=m(p,core.spiritTaleConfer(p,{target:self}));p=m(p,core.spiritRetaliation(p,{attacker:"Orco",hit:true,melee:true,roll:8,eventId:"orco1"}));expect(spiritState(p).last.damage).toBe(8);expect(()=>core.spiritRetaliation(p,{attacker:"Orco",hit:true,melee:true,roll:8,eventId:"orco1"})).toThrow();
 p=ready(6);p=m(p,core.spiritTaleConfer(p,{target:self,rolls:[7]}));expect(Number(p.pf_temporanei)).toBe(22);expect(core.spiritTravelerAC(p)).toBe(1);expect(core.spiritTravelerSpeed(p)).toBe(3);expect(core.spiritTravelerAC(m(p,core.clearSpiritTraveler(p)))).toBe(0);
});
test("tales 7–8 exact save and ghost hit",()=>{
 let p=ready(7);p=m(p,core.spiritTaleConfer(p,{target,save:{d1:3,modifier:2},rolls:[3,4]}));expect(spiritState(p).last).toMatchObject({damage:7,type:"psichico",condition:"incapacitato"});
 p=ready(8);p=m(p,core.spiritTaleConfer(p,{target:self}));expect(core.spiritGhostActive(p)).toBe(true);const ghost=core.spiritGhostHit(p,{name:"Orco",roll:6,outcome:"hit"});expect(ghost.event.damage).toBe(6);expect(core.spiritGhostActive(m(p,ghost.patch))).toBe(false);
});
test("tales 9–12 shared damage roll and half save, cure, stun",()=>{
 const victims=[{self:false,name:"A",distance:3,visible:true,inArea:true,d1:1,modifier:0},{self:false,name:"B",distance:5,visible:true,inArea:true,d1:20,modifier:0}];
 let p=ready(9);p=m(p,core.spiritTaleConfer(p,{target,targets:victims,rolls:[4,4,5]}));expect(spiritState(p).last.targets.map(t=>[t.damage,t.condition])).toEqual([[13,"prono"],[6,""]]);
 p=ready(10);p=m(p,core.spiritTaleConfer(p,{target,targets:victims,rolls:[2,3,4,5]}));expect(spiritState(p).last.targets.map(t=>t.damage)).toEqual([14,7]);
 p=ready(11);p=m(p,core.spiritTaleConfer(p,{target:self,rolls:[3,4]}));expect(Number(p.pf_attuali)).toBe(61);
 p=ready(12);p=m(p,core.spiritTaleConfer(p,{target,save:{d1:3,modifier:0},rolls:[2,3,4]}));expect(spiritState(p).last).toMatchObject({damage:9,condition:"stordito"});
});
test("focus bonus applies once to a verified spell from the Bard class with an actual focus",()=>{
 const spell={id:"shatter",type:"spell",name:"Frantumare",attributes:{livello:2,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Bardo"],scuola:"Invocazione",casting_components_verified:{material:true,verbal:true,somatic:true,materialExempt:true},danno_dadi_verificati:{count:3,sides:8,up:1,fixed:0,mode:"save",saveSuccess:"half"},tipi_danno:["tuono"]}};
 const catalog={edition:"2014",baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:2,classes:["bard"]}]},b=focus(a),opts={catalog,damageOutcome:"failure",damageRolls:{0:3,1:4,2:5},spiritFocus:{caster:"bard",throughFocus:true,kind:"damage",roll:6}};
 const {resolveSpellDamage}=require("./spellDamageRules");expect(resolveSpellDamage(b,spell,2,opts).total).toBe(18);
 const adept={...b,talenti:[{nome:"Adepto Elementale",elemento:"tuono"}]};expect(resolveSpellDamage(adept,spell,2,{...opts,damageRolls:{0:1,1:4,2:5},spiritFocus:{...opts.spiritFocus,roll:1}})).toMatchObject({total:13,onesAdjusted:2,additionalAdeptDice:{focus:1}});

 expect(()=>resolveSpellDamage(b,spell,2,{...opts,spiritFocus:{...opts.spiritFocus,roll:7}})).toThrow();
 expect(()=>resolveSpellDamage(b,spell,2,{...opts,spiritFocus:{...opts.spiritFocus,caster:"wizard"}})).toThrow();
});
test("actual character sheet hooks: self temp, AC, check, damage retaliation, spell session and rest",()=>{
 const {resolveCheck}=require("./checkRules"),{combatArmorClass}=require("./warMagic"),{resolveDamageEvent}=require("./advancedClassRules"),{changeVitals,restGame}=require("./characterPlay"),{knownSpell}=require("./characterLivingCards");
 let p=ready(1);p=m(p,core.spiritTaleConfer(p,{target:self}));expect(resolveCheck(p,{kind:"ability",ability:"int",roll:10,spiritCheckRoll:5}).total).toBe(18);
 p=ready(6);p={...p,classe_armatura:15};p=m(p,core.spiritTaleConfer(p,{target:self,rolls:[7]}));expect(combatArmorClass(p)).toBe(16);p=m(p,changeVitals(p,"temporary",24));expect(combatArmorClass(p)).toBe(15);
 p=ready(5);p=m(p,core.spiritTaleConfer(p,{target:self}));const d=resolveDamageEvent(p,{amount:5,type:"Contundente",kind:"melee-hit",spiritVendetta:{attacker:"Orco",roll:6,hit:true}});expect(d.patch.collegio_spiriti_gioco.last.damage).toBe(6);
 const card={id:"detect",name:"Individuazione del Magico",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"Sì",scuola:"Divinazione"}},catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[]};p=focus(a);p=m(p,core.spiritSession(p,{participants:2,spell:card.name,completed:true,willing:true,selfIncluded:true},catalog));expect(knownSpell(p,card,{catalog})).toBe(true);expect(knownSpell(m(p,restGame(p,"lungo")),card,{catalog})).toBe(false);
});
test("Focus Spiritual actual cast and Ghost tale on real weapon and spell hits",()=>{
 const {recordClassAttack,attackLedger}=require("./combatActions"),{classContext}=require("./classFeatures"),{activateSpell}=require("./characterLivingCards");
 const w={id:"spada",name:"Spada Lunga",source:{edition:"2014"},category:"guerra_mischia",finesse:false,thrown:false,twoHanded:false,damageDice:"1d8",damageType:"tagliente",properties:"Versatile (1d10)"};
 const zap={id:"zap",type:"spell",name:"Tiro di Prova",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Bardo"],scuola:"Invocazione",attacco_incantesimo:"ranged",casting_components_verified:{material:true,verbal:true,somatic:true},danno_dadi_verificati:{count:1,sides:8,up:0,fixed:0,mode:"attack"},tipi_danno:["fuoco"]}};
 const catalog={edition:"2014",classes:[{name:"Bardo",source:{edition:"2014"},progression:[]}],weapons:[w],baseSpells:[zap],baseSpellAccess:[{name:zap.name,spellLevel:1,classes:["bard"]}]};
 let p={...ready(8),equipaggiamento:[w.name],slot_incantesimi:[{livello:1,totale:4,usati:0}],incantesimi:[{nome:zap.name,classe_incantatrice:"bard",livello_incantesimo:1,preparato:true}]};
 p=m(p,core.spiritTaleConfer(p,{target:self}));p=m(p,nextRound(p));
 const hit={weaponId:w.id,mode:"melee",ability:"for",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,damageRolls:[5],spiritGhost:{name:"Orco",roll:4}};
 const b=m(p,recordClassAttack(p,classContext(p),catalog,hit));expect(attackLedger(b)[0]).toMatchObject({roll:"advantage",spiritGhost:{damage:4}});expect(core.spiritGhostActive(b)).toBe(false);
 const cast=m(p,activateSpell(p,zap,{catalog,id:"z",slot:0,damageOutcome:"hit",damageRolls:{0:5},spiritGhost:{name:"Orco",roll:4},spiritFocus:{caster:"bard",throughFocus:true,kind:"damage",roll:6}}));expect(cast.turno_gioco.lastSpellDamage.total).toBe(11);expect(cast.turno_gioco.lastSpiritGhostHit.damage).toBe(4);expect(core.spiritGhostActive(cast)).toBe(false);expect(cast.slot_incantesimi[0].usati).toBe(1);
});
