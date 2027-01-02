import {chooseGenie,genieInfo,genieWrath,elementalGift,enterGenieVessel,exitGenieVessel,sanctuaryRest,genieVesselDamage,replaceGenieVessel,limitedWishConcentrationBlock,limitedWish} from "./geniePatron";
import {nextRound,activateSpell,activeEffects} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {spendHitDie} from "./hitDice";
import {resolveDamageEvent} from "./advancedClassRules";
import {recordClassAttack} from "./combatActions";
import {classContext} from "./classFeatures";
const a={classe:"Warlock",sottoclasse:"Il Genio",livello:14,regolamento:"2014",car:18,for:12,des:14,cos:14,punti_ferita:80,pf_attuali:50,equipaggiamento:["Pugnale"],slot_incantesimi:[{livello:5,totale:3,usati:2,recupero:"breve",origine:"tf:pact"}]};
const w={name:"Pugnale",id:"p",category:"semplice_mischia",finesse:true,damageDice:"1d4",damageType:"perforante",source:{edition:"2014"}};
const c={name:"Dardo di Fuoco",id:"d",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Warlock"],tipi_danno:["fuoco"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
const wish={name:"Volare",id:"v",type:"spell",attributes:{livello:3,tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"Sì"}};
const catalog={edition:"2014",classes:[{name:"Warlock",source:{edition:"2014"},progression:[]}],weapons:[w],baseSpells:[c,wish],baseSpellAccess:[{name:c.name,spellLevel:0,classes:["warlock"]},{name:wish.name,spellLevel:3,classes:["wizard"]}]};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
test("Genie choice fixed, real attack applies distinct proficiency damage once in own turn; resistance and flight",()=>{
 let b=merge(a,chooseGenie(a,{type:"dao",shape:"lamp"}));expect(genieInfo(b)).toMatchObject({pb:5,dc:17,vessel:{hp:19,max:19}});
 expect(()=>chooseGenie(b,{type:"marid",shape:"ring"})).toThrow();
 const p=recordClassAttack(b,classContext(b),catalog,{weaponId:"p",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false});
 b=merge(b,p);expect(p.turno_gioco.attacks[0].genieWrath).toEqual({amount:5,type:"contundente"});expect(genieWrath(b,{outcome:"hit"})).toBeNull();expect(genieWrath(round(b),{outcome:"hit",outside:true})).toBeNull();
 expect(resolveDamageEvent(b,{amount:11,kind:"other",type:"Contundente"}).damage).toBe(5);
 b=merge(b,elementalGift(b));expect(genieInfo(b).state.flight).toBe(100);expect(genieInfo(round(b)).state.flight).toBe(99);
});
test("Vessel shelter, short rest after 10 minutes, real additional HP per hit die",()=>{
 let b=merge(a,chooseGenie(a,{type:"marid",shape:"bottle"}));b=merge(b,enterGenieVessel(b,[{name:"A",visible:true,willing:true,distance:9}]));
 expect(genieInfo(b).state.inside.remaining).toBe(6000);expect(()=>enterGenieVessel(b,[])).toThrow();
 const p=sanctuaryRest(b);b=merge(b,p);expect(b.slot_incantesimi[0].usati).toBe(0);
 expect(genieInfo(b).state.inside).toMatchObject({remaining:5900,rested:true});expect(spendHitDie(b,{classId:"warlock",roll:5}).healing).toBe(12);
 b=merge(b,exitGenieVessel(b));expect(genieInfo(b).state.inside).toBeNull();expect(()=>enterGenieVessel(round(b),[])).toThrow();
 expect(genieInfo(merge(b,restGame(b,"lungo"))).state.used).toBe(false);
});
test("Vessel damage immunity/destruction and actual recreation ceremony",()=>{
 let b=merge(a,chooseGenie(a,{type:"efreeti",shape:"urn"}));b=merge(b,genieVesselDamage(b,{amount:20,type:"veleno"}));expect(genieInfo(b).vessel.hp).toBe(19);
 b=merge(b,genieVesselDamage(b,{amount:20,type:"fuoco"}));expect(genieInfo(b).vessel.hp).toBe(0);
 expect(genieInfo(merge(b,replaceGenieVessel(b,{completed:true}))).vessel.hp).toBe(19);
});
test("Actual spell hit consumes turn Wrath separately from ordinary damage; limited wish cooldown and concentration",()=>{
 let b=merge({...a,trucchetti:[c.name]},chooseGenie(a,{type:"djinni",shape:"ring"}));
 const p=activateSpell(b,c,{id:"fire",catalog,damageOutcome:"hit",damageRolls:[5,5,5]});expect(p.turno_gioco.lastSpellDamage).toMatchObject({total:15,genieWrath:{amount:5,type:"tuono"}});
 b=round(merge(b,p));const q=limitedWish(b,{spell:wish.name,die:2,id:"wish"},catalog);expect(q.slot_incantesimi).toBeUndefined();expect(activeEffects(merge(b,q))[0]).toMatchObject({name:"Volare",concentration:true,remaining_rounds:100});
 b=merge(b,q);expect(genieInfo(b).state.wishWait).toBe(2);b=merge(b,restGame(b,"lungo"));expect(genieInfo(b).state.wishWait).toBe(1);
});

test("limited wish concentration refusal preserves the old effect and cooldown",()=>{
 let b=merge(a,chooseGenie(a,{type:"djinni",shape:"ring"}));
 b={...b,effetti_attivi:[{id:"old",name:"Benedizione",kind:"spell",mode:"rounds",remaining_rounds:10,concentration:true,note:"",duration_label:"1 minuto"}]};
 const input={spell:wish.name,die:2,id:"wish"};
 expect(limitedWishConcentrationBlock(b,wish,catalog)).toMatch(/Concentrazione già occupata/);
 expect(()=>limitedWish(b,input,catalog)).toThrow(/Concentrazione già occupata/);expect(genieInfo(b).state.wishWait).toBe(0);
 const q=limitedWish({...b,effetti_attivi:[]},input,catalog);expect(q.patrono_genio_gioco).toMatchObject({wishWait:2});expect(q.effetti_attivi).toMatchObject([{name:"Volare",concentration:true}]);expect(q.slot_incantesimi).toBeUndefined();
});
