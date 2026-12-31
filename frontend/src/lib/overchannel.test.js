import {sandboxCharacter,sandboxMultiCharacter} from "./classSandbox";
import {activateSpell,nextRound,spellCastBlock} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {overchannelUses} from "./overchannelState";
import {spellDamagePlan} from "./spellDamageRules";
const fire={id:"fire",name:"Palla di Fuoco",type:"spell",attributes:{livello:3,scuola:"Invocazione",tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",richiede_tiro_salvezza:true,danno_dadi_verificati:{count:8,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
const catalog={edition:"2014",baseSpells:[fire]};
const base=()=>({...sandboxCharacter("Mago",14,"Scuola di Invocazione"),int:16,punti_ferita:50,pf_attuali:50,pf_temporanei:4,resistenze:["Necrotico"],incantesimi:[fire.name]});
const opts={catalog,id:"burst",overchannel:true,damageOutcome:"failure",slot:2};
const merge=(a,p)=>({...a,...p}),next=a=>merge(a,nextRound(a));
test("first real Wizard 14 cast maxes actual dice, spends slot once and records no recoil",()=>{
 const a=base();
 const p=activateSpell(a,fire,opts);
 expect(p.turno_gioco).toMatchObject({action:true,lastSpellDamage:{total:51},lastOverchannel:{uses:1,damage:0}});
 expect(p.slot_incantesimi[2].usati).toBe(1);expect(p).not.toHaveProperty("pf_attuali");expect(overchannelUses(merge(a,p))).toBe(1);
 expect(()=>activateSpell(a,fire,{...opts,damageRolls:{0:6}})).toThrow(/non tirare/);
});
test("second and third use actual escalating d12s, ignores necrotic resistance, consumes temp HP and prompts concentration; long rest resets",()=>{
 const concentration={id:"bless",name:"Benedizione",kind:"spell",concentration:true,mode:"rounds",remaining_rounds:10,note:"",duration_label:"1 minuto"};
 let a=next(merge({...base(),effetti_attivi:[concentration]},activateSpell(base(),fire,opts)));
 expect(spellDamagePlan(a,fire,3,{...opts}).overchannel.recoilDice).toBe(6);
 expect(spellCastBlock(a,fire,opts)).toMatch(/6d12/);
 const p=activateSpell(a,fire,{...opts,overchannelRolls:Array(6).fill(5),damageOutcome:"success"});
 expect(p).toMatchObject({pf_attuali:"24",pf_temporanei:"0",prove_concentrazione:[{effect:"bless",dc:15}],saturazione_magica_gioco:{uses:2},turno_gioco:{lastSpellDamage:{total:25},lastOverchannel:{damage:30,uses:2}}});
 a=next(merge(a,p));expect(spellDamagePlan(a,fire,3,opts).overchannel.recoilDice).toBe(9);
 a=merge(a,activateSpell(a,fire,{...opts,overchannelRolls:Array(9).fill(1)}));expect(a.pf_attuali).toBe("15");
 expect(overchannelUses(merge(a,restGame(a,"breve")))).toBe(3);
 expect(overchannelUses(merge(a,restGame(a,"lungo")))).toBe(0);
});
test("when recoil would drop to zero, real survival privilege choice is required, not silently lost",()=>{
 const a={...base(),razza:"Mezzorco",pf_attuali:5,pf_temporanei:0,saturazione_magica_gioco:{version:1,uses:1}};
 const input={...opts,overchannelRolls:Array(6).fill(2)};
 expect(spellCastBlock(a,fire,input)).toMatch(/privilegio di sopravvivenza/);
 const p=activateSpell(a,fire,{...input,overchannelSurvival:{choice:"relentless-endurance"}});
 expect(p.pf_attuali).toBe("1");
 expect(p.risorse_gioco.find(r=>r.id==="tf:relentless-endurance").usati).toBe(1);
 const declined=activateSpell(a,fire,{...input,overchannelSurvival:{choice:"none"}});
 expect(declined.pf_attuali).toBe("0");
});
test("actual Wizard level, range, source and class gate: other caster, 6th-level slot, non-instant and unverified profile blocked",()=>{
 const a={...sandboxMultiCharacter([{classe:"Mago",livello:13,sottoclasse:"Scuola di Invocazione"},{classe:"Guerriero",livello:1}]),incantesimi:[fire.name]};
 expect(spellCastBlock(a,fire,opts)).toMatch(/da Mago verificato|Saturazione/);
 const high=base();
 expect(spellDamagePlan(high,fire,6,{catalog,overchannel:true}).maximized).toBe(false);
 const persistent={...fire,attributes:{...fire.attributes,durata:"1 minuto"}};
 expect(spellDamagePlan(high,persistent,3,{catalog:{edition:"2014",baseSpells:[persistent]},overchannel:true}).maximized).toBe(false);
 expect(spellDamagePlan(high,fire,3,{catalog:{edition:"2014",baseSpells:[]},overchannel:true}).maximized).toBe(false);
});
