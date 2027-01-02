import {shadowArtsPlan,shadowCantrip,shadowStep,startShadowCloak,shadowCloak,shadowState,endShadowCloak,shadowStepAdvantage,shadowIncoming} from "./shadowMonk";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {activateSpell,knownSpell,grantedFreeSpell,spellCastBlock,nextRound} from "./characterLivingCards";
const a={classe:"Monaco",sottoclasse:"Via dell'Ombra",livello:17,regolamento:"2014",for:12,des:18,cos:14,int:12,sag:16,car:10,classe_armatura:17,punti_ferita:60,pf_attuali:50,equipaggiamento:["Spada Corta"]};
const spell=(name,level,time="1 azione",durata="10 minuti",concentrazione="Sì")=>({name,id:name,type:"spell",attributes:{livello:level,tempo_lancio:time,durata,concentrazione}});
const darkness=spell("Oscurità",2),minor=spell("Illusione Minore",0,"1 azione","1 minuto","No"),source={edition:"2014"};
const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],baseSpells:[darkness,minor],baseSpellAccess:[],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
const hit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
const ki=x=>featurePool(x,classFeatures(x).find(f=>f.id==="ki")).available;
test("Shadow Arts virtual known verified spells use two Ki, not slot, concentration and duration standard",()=>{
 expect(knownSpell(a,darkness,{catalog})).toBe(true);expect(shadowArtsPlan(a,darkness,{catalog}).cost).toBe(2);expect(grantedFreeSpell(a,darkness,{catalog}).available).toBe(8);
 expect(spellCastBlock(a,darkness,{catalog})).toMatch(/privilegio/);
 const p=activateSpell(a,darkness,{id:"dark",catalog,slot:"free",specialCast:true,freeFeature:"ki"});
 expect(ki({...a,...p})).toBe(15);expect(p.slot_incantesimi).toBeUndefined();expect(p.effetti_attivi[0]).toMatchObject({name:"Oscurità",concentration:true,remaining_rounds:100});
 expect(()=>activateSpell(a,{...darkness,name:"Falso"},{id:"x",catalog,slot:"free",specialCast:true,freeFeature:"ki"})).toThrow();
});
test("Minor Illusion is virtual known without Ki, including pure monk",()=>{
 expect(shadowCantrip(a,minor,{catalog})).toBe(true);expect(knownSpell(a,minor,{catalog})).toBe(true);
 const p=activateSpell(a,minor,{id:"min",catalog});expect(p.turno_gioco.action).toBe(true);expect(ki({...a,...p})).toBe(17);
});
test("Shadow Step requires actual light, range and free visible destination, advantage only first melee attack",()=>{
 const input={origin:"dim",destinationLight:"dark",destination:"A",distance:18,visible:true,unoccupied:true};
 expect(()=>shadowStep(a,{...input,distance:20})).toThrow();
 expect(()=>shadowStep(a,{...input,origin:"bright"})).toThrow();
 const b={...a,...shadowStep(a,input)};expect(b.turno_gioco.bonus).toBe(true);expect(shadowStepAdvantage(b,"melee","action",false)).toBe(true);
 const c=atk(b);expect(c.turno_gioco.attacks[0].roll).toBe("advantage");expect(c.turno_gioco.shadowStep).toBe(false);expect(atk(c).turno_gioco.attacks[1].roll).toBe("normal");
});
test("Cloak gives invisibility in actual darkness, ends attack or spell, optional bright light",()=>{
 const b={...a,...startShadowCloak(a,"dim")};expect(shadowCloak(b)).toBe(true);expect(shadowCloak({...b,...endShadowCloak(b)})).toBe(false);
 const c={...b,...nextRound(b)},d=atk(c);expect(d.turno_gioco.attacks[0].roll).toBe("advantage");expect(shadowCloak(d)).toBe(false);
 const e=atk(c,{shadowSeen:true});expect(e.turno_gioco.attacks[0].roll).toBe("normal");
 expect(shadowCloak({...c,...activateSpell(c,minor,{id:"cloak-end",catalog})})).toBe(false);
});
test("Opportunist actual creature within 1.5m hit by another, melee reaction, valid ledger",()=>{
 const opts={channel:"reaction",reactionOutside:true,reactionTrigger:"shadow-opportunist",shadowTarget:"A",shadowDistance:1.5,shadowHitByOther:true};
 expect(()=>atk(a,{...opts,shadowDistance:2})).toThrow();
 const b=atk(a,opts);expect(b.turno_gioco.reaction).toBe(true);expect(b.turno_gioco.attacks[0].shadowTarget).toBe("A");
 expect(()=>atk(b,opts)).toThrow();
});

test("Cloak incoming attack uses real disadvantage and actual CA, no action consumed",()=>{
 const b={...a,...startShadowCloak(a,"dim")};
 const p=shadowIncoming(b,{target:"A",roll:19,second:4,modifier:3,seen:false});
 expect(p.ombra_monaco_gioco.lastIncoming).toMatchObject({mode:"disadvantage",total:7,dc:17,outcome:"miss"});expect(p.turno_gioco).toBeUndefined();
 expect(shadowIncoming(b,{target:"A",roll:19,modifier:3,seen:true}).ombra_monaco_gioco.lastIncoming.outcome).toBe("hit");
});

test("Patient Defense and Cloak of Shadows use separate actions; two disadvantage sources never stack",()=>{
 const {applyClassFeature}=require("./classFeatures"),b={...a,...startShadowCloak(a,"dim")},c={...b,...applyClassFeature(b,"ki",{choice:"Difesa Paziente"})};
 expect(c.turno_gioco).toMatchObject({action:true,bonus:true,dodge:true});
 const ev={target:"A",roll:19,second:4,modifier:3,seen:true};
 expect(()=>shadowIncoming(c,ev)).toThrow(/vedere/);
 expect(shadowIncoming(c,{...ev,attackerVisible:true}).ombra_monaco_gioco.lastIncoming).toMatchObject({dodge:true,mode:"disadvantage",outcome:"miss"});
 expect(shadowIncoming(c,{...ev,seen:false,attackerVisible:true,externalMode:"advantage"}).ombra_monaco_gioco.lastIncoming).toMatchObject({dodge:true,mode:"normal",total:22,outcome:"hit"});
 expect(shadowIncoming(c,{...ev,attackerVisible:false}).ombra_monaco_gioco.lastIncoming.mode).toBe("normal");
});
