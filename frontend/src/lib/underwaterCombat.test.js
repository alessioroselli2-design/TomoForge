import {underwaterAttackFacts} from "./underwaterCombat";
import {combatFeatAttackFacts} from "./combatFeats";
const base={regolamento:"2014",velocita:"9 m",livello:9,classe:"Warlock",car:18,for:14,des:14,punti_ferita:60,pf_attuali:60};
const active={...base,effetti_attivi:[{id:"free",kind:"spell",name:"Libertà di Movimento",concentration:false,mode:"rounds",remaining_rounds:600,freedom_movement:{version:1,self:true,origin:"tricksters-escape"}}]};
const axe={name:"Ascia da battaglia",damageDice:"1d8",damageType:"tagliente"},bow={name:"Arco lungo",damageDice:"1d8",damageType:"perforante"};
test("underwater melee disadvantage without swim speed; Freedom negates water alone, not external or long range disadvantage",()=>{
 const inWater={mode:"melee",underwater:true};
 expect(underwaterAttackFacts(base,axe,inWater)).toMatchObject({disadvantage:true,autoMiss:false});
 expect(underwaterAttackFacts({...base,velocita:"9 m, nuotare 9 m"},axe,inWater).disadvantage).toBe(false);
 expect(underwaterAttackFacts(base,{name:"Pugnale"},inWater).disadvantage).toBe(false);
 expect(combatFeatAttackFacts(base,axe,inWater,"hit","normal").roll).toBe("disadvantage");
 expect(combatFeatAttackFacts(active,axe,inWater,"hit","normal").roll).toBe("normal");
 expect(combatFeatAttackFacts(active,axe,inWater,"hit","disadvantage").roll).toBe("disadvantage");
 expect(combatFeatAttackFacts(active,bow,{mode:"ranged",rangeBand:"long",underwater:true},"hit","normal").roll).toBe("disadvantage");
});
test("ordinary underwater ranged reach cannot hit beyond normal; Freedom allows ordinary long range and crossbow ignores within-normal water",()=>{
 const long={mode:"ranged",rangeBand:"long",underwater:true};
 expect(underwaterAttackFacts(base,bow,long).autoMiss).toBe(true);
 expect(()=>combatFeatAttackFacts(base,bow,long,"hit","normal")).toThrow(/automaticamente/);
 expect(combatFeatAttackFacts(base,bow,long,"miss","normal").featNotes).toContain("Attacco subacqueo oltre gittata normale: mancato automatico");
 expect(underwaterAttackFacts(active,bow,long).autoMiss).toBe(false);
 expect(underwaterAttackFacts(base,{name:"Balestra pesante"},{...long,rangeBand:"normal"}).disadvantage).toBe(false);
});
