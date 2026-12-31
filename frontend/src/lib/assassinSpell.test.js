import {sandboxMultiCharacter} from "./classSandbox";
import {assassinSpellPlan,assassinSpellAttack,activateSpell,spellCastBlock} from "./characterLivingCards";
import {turnState} from "./turnActions";
const fire={id:"fire",name:"Dardo di Fuoco",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago, Stregone",attacco_incantesimo:"ranged",danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
const beam={...fire,id:"beam",name:"Deflagrazione Occulta",attributes:{...fire.attributes,classi:"Warlock",danno_dadi_verificati:{...fire.attributes.danno_dadi_verificati,per:"beam"}}};
const catalog={edition:"2014",baseSpells:[fire,beam]};
const a=()=>({...sandboxMultiCharacter([{classe:"Ladro",livello:17,sottoclasse:"Assassino"},{classe:"Mago",livello:1}]),int:16,des:18,incantesimi:[{nome:fire.name,classe_incantatrice:"wizard",livello_incantesimo:0}]});
const facts={target:"Goblin",status:"surprised",externalMode:"normal",roll:3,second:12,ac:17,deathStrike:{total:10}};
test("verified single cantrip attack consumes one action, critical dice from total level, doubles actual damage on failed Death Strike",()=>{
 const attrs=a(),opts={catalog,id:"firecast",assassinSpell:facts,damageRolls:Object.fromEntries(Array.from({length:8},(_,i)=>[i,5]))};
 expect(assassinSpellPlan(attrs,fire,0,opts)).toBeTruthy();
 const result=assassinSpellAttack(attrs,fire,0,opts);expect(result).toMatchObject({natural:12,total:21,outcome:"critical",mode:"advantage",deathStrike:{dc:18,multiplier:2}});
 const p=activateSpell(attrs,fire,opts);
 expect(p.turno_gioco).toMatchObject({action:true,lastAssassinSpell:{outcome:"critical",deathStrike:{multiplier:2}},lastSpellDamage:{total:80,outcome:"critical"}});
 expect(p).not.toHaveProperty("slot_incantesimi");expect(turnState({...attrs,...p}).lastAssassinSpell).toBeTruthy();
});
test("miss stays miss, disadvantage cancels and missing save/attack dice block without spending anything",()=>{
 const attrs=a(),opts={catalog,id:"firecast",assassinSpell:{...facts,externalMode:"disadvantage",roll:1,deathStrike:undefined}};
 const p=activateSpell(attrs,fire,opts);expect(p.turno_gioco.lastAssassinSpell).toMatchObject({outcome:"miss",mode:"normal"});
 expect(p.turno_gioco.lastSpellDamage.total).toBe(0);
 expect(spellCastBlock(attrs,fire,{catalog,assassinSpell:{...facts,deathStrike:undefined}})).toMatch(/TS Costituzione/);
 expect(spellCastBlock(attrs,fire,{catalog,assassinSpell:{...facts,second:""}})).toMatch(/d20/);
 expect(spellCastBlock(attrs,fire,{catalog,assassinSpell:facts})).toMatch(/8d10/);
});
test("multi-beam or unverified spell attacks cannot be treated as a single Assassin target",()=>{
 const warlock={...sandboxMultiCharacter([{classe:"Ladro",livello:3,sottoclasse:"Assassino"},{classe:"Warlock",livello:2}]),incantesimi:[beam.name]};
 expect(assassinSpellPlan(warlock,beam,0,{catalog})).toBeNull();
 expect(assassinSpellPlan(a(),fire,0,{catalog:{edition:"2014",baseSpells:[]}})).toBeNull();
 expect(()=>assassinSpellAttack(a(),fire,0,{catalog,assassinSpell:facts,metamagic:"twinned"})).toThrow(/singolo/);
});
