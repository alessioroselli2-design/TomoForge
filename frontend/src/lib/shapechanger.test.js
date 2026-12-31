import {sandboxCharacter} from "./classSandbox";
import {catalog as beasts} from "./wildShapeFixtures";
import {activateShapechanger,activePolymorph,shapechangerState,shapechangerCheck,shapechangerConcentration,shapechangerAttack,shapechangerAvailable} from "./shapechanger";
import {gameVitals,changeVitals,restGame} from "./characterPlay";
import {nextRound,activateSpell} from "./characterLivingCards";
import {liveCheckScore} from "./wildChecks";
const spell={id:"poly",type:"spell",name:"Metamorfosi",attributes:{livello:4,scuola:"Trasmutazione",tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"Sì",classi:"Mago"}};
const catalog={edition:"2014",baseSpells:[spell]},add=(a,p)=>({...a,...p}),base=(level=10)=>({...sandboxCharacter("Mago",level,"Scuola di Trasmutazione"),incantesimi:[],punti_ferita:50,pf_attuali:50,int:18,cos:14,pf_temporanei:"0"});
const activate=(a,formId="Lupo",source=beasts)=>activateShapechanger(a,spell,source,{id:"shape",formId},{catalog});
test("Shapechanger free self-only actual level, any CR≤1 verified beast including flight, all stats replaced, spell blocked",()=>{
 let a=base();
 expect(()=>activate(base(9))).toThrow(/livello 10/);
 expect(()=>activate(a,"Bestia GS 2")).toThrow(/GS/);
 const p=activate(a,"Aquila");expect(p).not.toHaveProperty("slot_incantesimi");
 a=add(a,p);expect(a.turno_gioco.action).toBe(true);expect(gameVitals(a)).toMatchObject({max:3,current:3,base:{max:50,current:50}});
 expect(liveCheckScore(a,"int")).toBe(3);expect(liveCheckScore(a,"cos")).toBe(12);
 expect(()=>activateSpell({...a,incantesimi:[spell.name]},spell,{catalog,id:"new"})).toThrow(/Metamorfosi/);
 expect(shapechangerAvailable(a)).toBe(false);a=add(a,restGame(a,"breve"));expect(activePolymorph(a)).toBeNull();expect(shapechangerAvailable(a)).toBe(true);
});
test("Beast HP and overflow restore original body, actual damage concentration uses Beast CON, not Wizard",()=>{
 let a=add(base(),activate(base()));
 const hit=changeVitals(a,"damage",4);a=add(a,hit);expect(gameVitals(a).current).toBe(7);expect(a.pf_attuali).toBe(50);
 expect(a.prove_concentrazione).toEqual([{effect:"shape",dc:10}]);
 const check=shapechangerConcentration(a,{roll:8});expect(check).toMatchObject({modifier:1,total:9,success:false});
 const failed=add(a,check.patch);expect(activePolymorph(failed)).toBeNull();expect(gameVitals(failed).current).toBe(50);
 const drop=changeVitals(a,"damage",9);const normal=add(a,drop);expect(activePolymorph(normal)).toBeNull();expect(gameVitals(normal).current).toBe(48);expect(normal.prove_concentrazione).toEqual([]);
});
test("Verified natural attack and beast checks use form stats without character class bonuses",()=>{
 const profile={id:"bite",name:"Morso",mode:"melee",attackBonus:4,count:2,sides:4,fixed:2,damageType:"perforante",range:1.5,longRange:null,weapon:true,strengthBased:true,manualRider:false};
 const source={...beasts,records:beasts.records.map(r=>r.id==="Lupo"?{...r,attackProfiles:{attacks:[profile],multiattack:null},combatTraits:{packTactics:true,acuteSenses:[]},skills:{percezione:3}}:r)};
 let a=add(base(),activate(base(),"Lupo",source));a=add(a,nextRound(a));
 expect(shapechangerCheck(a,{kind:"ability",ability:"int",roll:10}).total).toBe(6);
 expect(shapechangerCheck(a,{kind:"skill",skill:"Percezione",roll:10}).total).toBe(13);
 const hit=shapechangerAttack(a,{kind:"attack",attacks:[{profileId:"bite",target:"Goblin",distance:1.5,mode:"normal",roll:5,second:20,packAlly:true,targetCreature:true,ac:15,damageRolls:[1,2,3,4]}]});
 expect(hit.results[0]).toMatchObject({outcome:"critical",total:24,damage:12,dice:4});
 expect(hit.patch.turno_gioco.action).toBe(true);
 expect(()=>shapechangerAttack(a,{kind:"attack",attacks:[{profileId:"bite",target:"Goblin",distance:1.5,roll:12,ac:15,damageRolls:[1]}]})).toThrow(/dadi/);
});
