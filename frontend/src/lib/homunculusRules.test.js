import {multiclassComposition,classSlots} from "./classFeatures";
import {registerHomunculus,homunculusInfo,homunculusCommand,homunculusAction,homunculusDamage,homunculusCondition,homunculusSkipTurn,homunculusDeliveryAvailable,homunculusDelivery,homunculusMending,homunculusOwnerDeath} from "./homunculusRules";
import {useInfusion} from "./artificerInfusions";
import {turnState} from "./turnActions";
import {activateSpell} from "./characterLivingCards";
const key="servo omuncolo",heart={key,target:"gem",name:"Servo Omuncolo",item:"Gemma",attune:false};
const source={edition:"2014"},cure={id:"cure",name:"Cura Ferite",type:"spell",source,attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",gittata:"Contatto"}},mending={id:"mend",name:"Riparare",type:"spell",source,attributes:{livello:0,tempo_lancio:"1 minuto",durata:"Istantanea",gittata:"Contatto"}};
const catalog={edition:"2014",classes:[{name:"Chierico",source,progression:[]},{name:"Artefice",source,progression:[]}],baseSpells:[cure,mending],baseSpellAccess:[{name:cure.name,spellLevel:1,classes:["cleric"],coreIndexed:true},{name:mending.name,spellLevel:0,classes:["artificer"],coreIndexed:true}],weapons:[]};
const initial=(l=6)=>{const a={...multiclassComposition([{classe:"Chierico",livello:2},{classe:"Artefice",livello:l,...(l>=3?{sottoclasse:"Alchimista"}:{})}]),for:14,des:14,cos:14,int:18,sag:16,car:10,punti_ferita:50,pf_attuali:20,classe_armatura:14,infusioni_artefice:{version:1,known:[key],active:[heart],replacedAt:0},incantesimi:[{nome:"Cura Ferite",classe_incantatrice:"cleric",livello_incantesimo:1,preparato:true},{nome:"Riparare",classe_incantatrice:"artificer",livello_incantesimo:0,preparato:true}]};return {...a,slot_incantesimi:classSlots(a)};};
const make=()=>{const a=initial();return {...a,...registerHomunculus(a,{name:"Nox"})};};
const strike={kind:"strike",target:"Orco",visible:true,distance:9,ac:17,natural:10,rollMode:"normal",cover:"none",move:9,movementMode:"fly",damageRolls:[4]};
test("one actual heart, class-level HP and total proficiency; own turn, command bonus, attack roll and damage",()=>{
 const a=make();expect(homunculusInfo(a)).toMatchObject({level:6,pb:3,max:11,attack:7,ac:13,dexSave:5,stealth:5,perception:6,passivePerception:16,companion:{name:"Nox",hp:11}});
 expect(()=>registerHomunculus(a,{name:"Altro"})).toThrow();expect(()=>useInfusion(a,key,"command")).toThrow(/ordine/);
 expect(()=>homunculusAction(a,strike)).toThrow(/ordine/);
 const b={...a,...homunculusCommand(a,"strike")};
 expect(turnState(b)).toMatchObject({bonus:true,action:false,reaction:false});
 const p=homunculusAction(b,strike);expect(p.servo_omuncolo_gioco.last).toMatchObject({hit:true,critical:false,damage:7,total:17,move:9});
 expect(()=>homunculusAction({...b,...p},strike)).toThrow();
 expect(()=>homunculusAction(b,{...strike,distance:10})).toThrow();
 expect(()=>homunculusAction(b,{...strike,visible:false})).toThrow();
 const critical=homunculusAction(b,{...strike,natural:20,damageRolls:[2,3],defense:"resistant"});expect(critical.servo_omuncolo_gioco.last).toMatchObject({critical:true,raw:8,damage:4});
 const dodge=homunculusAction(a,{kind:"dodge",movementMode:"walk",move:6});expect(dodge.servo_omuncolo_gioco.last.kind).toBe("dodge");
 const unable={...a,pf_attuali:0};expect(homunculusAction(unable,strike).servo_omuncolo_gioco.last.hit).toBe(true);
});
test("poison immune, Evasion on real Dexterity save, incapacitated loses Evasion and turn is skipped",()=>{
 let a=make();
 expect(homunculusDamage(a,{amount:10,type:"Veleno"}).servo_omuncolo_gioco.hp).toBe(11);
 expect(homunculusDamage(a,{amount:10,type:"Fuoco",dexHalf:true,save:15,dc:15}).servo_omuncolo_gioco.hp).toBe(11);
 expect(homunculusDamage(a,{amount:10,type:"Fuoco",dexHalf:true,save:14,dc:15}).servo_omuncolo_gioco.hp).toBe(6);
 a={...a,...homunculusCondition(a,{incapacitated:true})};
 expect(homunculusDamage(a,{amount:10,type:"Fuoco",dexHalf:true,save:15,dc:15}).servo_omuncolo_gioco.hp).toBe(6);
 expect(()=>homunculusAction(a,{kind:"dodge"})).toThrow();
 expect(homunculusSkipTurn(a).servo_omuncolo_gioco.last.kind).toBe("skip");
 expect(homunculusDamage(a,{amount:20,type:"Fuoco"}).servo_omuncolo_gioco.status).toBe("vanished");
 const dead={...a,...homunculusOwnerDeath(a)};expect(homunculusInfo(dead).companion.hp).toBe(0);
});
test("actual Cleric touch spell through homunculus reaction consumes caster action/slot not own reaction; independent refresh",()=>{
 const a=make(),opts={catalog,id:"cure1",healTarget:"self",healClass:"cleric",healRoll:4,homunculusDelivery:{target:"Te stesso",distance:36,touch:true}};
 expect(homunculusDeliveryAvailable(a,cure,opts)).toBe(true);
 const p=activateSpell(a,cure,opts),b={...a,...p};expect(p.pf_attuali).toBe("27");expect(p.turno_gioco.action).toBe(true);expect(p.turno_gioco.reaction).toBe(false);expect(p.slot_incantesimi[0].usati).toBe(1);expect(p.servo_omuncolo_gioco.reactionUsed).toBe(true);
 expect(()=>homunculusDelivery(b,cure,opts)).toThrow();expect(()=>homunculusDelivery(a,cure,{...opts,homunculusDelivery:{...opts.homunculusDelivery,target:"Orco"}})).toThrow();expect(homunculusDeliveryAvailable(a,cure,{...opts,metamagic:"distant"})).toBe(false);expect(()=>homunculusDelivery(a,cure,{...opts,metamagic:"twinned"})).toThrow(/due creature/);expect(homunculusDelivery(a,cure,{...opts,metamagic:"twinned",homunculusDelivery:{...opts.homunculusDelivery,secondTarget:"Alleato",secondTouch:true},twinnedHealing:[{self:true},{self:false,name:"Alleato"}]}).servo_omuncolo_gioco.last.secondTarget).toBe("Alleato");expect(()=>homunculusDelivery(a,cure,{...opts,homunculusDelivery:{...opts.homunculusDelivery,distance:36.1}})).toThrow();expect(()=>homunculusDelivery(a,cure,{...opts,pactFamiliarDelivery:{target:"Te stesso",touch:true}})).toThrow();
 const c={...b,...homunculusAction(b,{kind:"dodge"})};expect(homunculusDeliveryAvailable(c,cure,opts)).toBe(true);
});
test("actual known Mending heals 2d6, not a vanished creature",()=>{
 const a=make(),b={...a,...homunculusDamage(a,{amount:7,type:"Forza"})};
 const p=homunculusMending(b,{rolls:[3,3],touch:true,completed:true,card:mending,catalog});expect(p.servo_omuncolo_gioco.hp).toBe(10);expect(p.servo_omuncolo_gioco.last.kind).toBe("mending");
 expect(()=>homunculusMending({...a,...homunculusDamage(a,{amount:50,type:"Forza"})},{rolls:[3,3],touch:true,completed:true,card:mending,catalog})).toThrow();
});
test("an Artificer / Cleric / Sorcerer twinned touch spell verifies both actual contacts, one reaction and one slot",()=>{
 const a0={...initial(),...multiclassComposition([{classe:"Chierico",livello:2},{classe:"Artefice",livello:6,sottoclasse:"Alchimista"},{classe:"Stregone",livello:3}]),car:16,metamagia_conosciuta:["twinned"]};
 const a={...a0,slot_incantesimi:classSlots(a0),...registerHomunculus(a0,{name:"Nox"})};
 const card={...cure,attributes:{...cure.attributes,concentrazione:"No",bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:false}};
 const cat={...catalog,baseSpells:[card,mending]},opts={catalog:cat,id:"twinned-homunculus",metamagic:"twinned",healClass:"cleric",twinnedHealing:[{self:true,roll:4},{self:false,name:"Alleato",touched:true,roll:5}],homunculusDelivery:{target:"Te stesso",secondTarget:"Alleato",touch:true,secondTouch:true,distance:36}};
 const result=activateSpell(a,card,opts);expect(result.servo_omuncolo_gioco.last).toMatchObject({kind:"delivery",secondTarget:"Alleato"});expect(result.servo_omuncolo_gioco.reactionUsed).toBe(true);expect(result.slot_incantesimi[0].usati).toBe(1);expect(result.turno_gioco.reaction).toBe(false);expect(result.turno_gioco.lastTwinnedHealing.targets).toHaveLength(2);
 expect(()=>activateSpell(a,card,{...opts,homunculusDelivery:{...opts.homunculusDelivery,secondTarget:"Altra"}})).toThrow(/bersagli/);
});
