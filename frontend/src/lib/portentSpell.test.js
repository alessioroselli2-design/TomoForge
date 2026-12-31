import {sandboxCharacter} from "./classSandbox";
import {recordPortentDice} from "./portent";
import {portentSpellAttack,portentSpellPlan,activateSpell,spellCastBlock} from "./characterLivingCards";
const fire={id:"fire",name:"Dardo di Fuoco",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged",danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
const catalog={edition:"2014",baseSpells:[fire]};
const base=()=>{const a={...sandboxCharacter("Mago",6,"Scuola di Divinazione"),int:16,incantesimi:[fire.name]};return {...a,...recordPortentDice(a,[20,1])};};
test("actual single spell attack consumes one Portento and action, real critical damage dice",()=>{
 const a=base(),opts={catalog,id:"firecast",portentSpell:{index:0,target:"Goblin",ac:30},damageRolls:{0:5,1:4,2:3,3:2}};
 expect(portentSpellAttack(a,fire,0,opts)).toMatchObject({natural:20,outcome:"critical",target:"Goblin"});
 const p=activateSpell(a,fire,opts);
 expect(p.turno_gioco).toMatchObject({action:true,lastPortentSpell:{natural:20,outcome:"critical"},lastSpellDamage:{total:14,outcome:"critical"}});
 expect(p.portento_gioco.spent[0]).toMatchObject({kind:"attack",value:20});
 expect(p).not.toHaveProperty("slot_incantesimi");
 expect(spellCastBlock(a,fire,{...opts,damageRolls:{0:3}})).toMatch(/4d10/);
});
test("Portento 1 misses irrespective of armor; ambiguous, multi-ray or combined spell correction not falsely automated",()=>{
 const a=base(),opts={catalog,id:"firecast",portentSpell:{index:1,target:"Goblin",ac:1}};
 expect(activateSpell(a,fire,opts).turno_gioco.lastSpellDamage.total).toBe(0);
 expect(portentSpellPlan(a,fire,0,{catalog:{edition:"2014",baseSpells:[]}})).toBeNull();
 const ray={...fire,attributes:{...fire.attributes,danno_dadi_verificati:{...fire.attributes.danno_dadi_verificati,per:"ray"}}};
 expect(portentSpellPlan(a,ray,0,{catalog:{edition:"2014",baseSpells:[ray]}})).toBeNull();
 expect(()=>portentSpellAttack(a,fire,0,{...opts,luckySpell:true})).toThrow(/singolo/);
});
