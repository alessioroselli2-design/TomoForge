import {pathToGrave,graveCurseHit,graveState,keeperOfSouls} from "./graveCleric";
import {nextRound} from "./characterLivingCards";
import {classFeatures,featurePool} from "./classFeatures";
const a={classe:"Chierico",sottoclasse:"Dominio della Tomba",livello:17,regolamento:"2014",sag:16,punti_ferita:80,pf_attuali:50};
test("Path to Grave actual visible target and next hit all damage vulnerable, resistance and immunity",()=>{
 const p=pathToGrave(a,{target:"Orco",distance:9,visible:true}),b={...a,...p},f=classFeatures(a).find(r=>r.id==="channel");
 expect(featurePool(b,f).available).toBe(featurePool(a,f).available-1);
 const e={target:"Orco",attacker:"Amico",hit:true,damages:[{type:"tagliente",amount:11,resistant:false,immune:false},{type:"fuoco",amount:11,resistant:true,immune:false},{type:"veleno",amount:11,resistant:false,immune:true}]};
 expect(()=>graveCurseHit(b,{...e,hit:false})).toThrow();
 const q=graveCurseHit(b,e);expect(q.tomba_gioco.lastCurse.total).toBe(32);expect(q.tomba_gioco.curse).toBeNull();
 expect(()=>graveCurseHit({...b,...q},e)).toThrow();
 const c={...b,...nextRound(b)};expect(graveState(c).curse.rounds).toBe(1);expect(graveState({...c,...nextRound(c)}).curse).toBeNull();
});
test("Keeper heals number of hit dice, not rolled dice, once per turn, named hostile death range",()=>{
 const e={enemy:"Orco",distance:18,visible:true,hostile:true,died:true,hitDice:8,self:true},p=keeperOfSouls(a,e);
 expect(p.pf_attuali).toBe("58");expect(p.tomba_gioco.lastKeeper.healing).toBe(8);
 expect(()=>keeperOfSouls({...a,...p},e)).toThrow();expect(()=>keeperOfSouls(a,{...e,distance:19})).toThrow();
 const b={...a,...p,...nextRound({...a,...p})};expect(keeperOfSouls(b,{...e,self:false,target:"Amico",targetDistance:18}).tomba_gioco.lastKeeper.healing).toBe(8);
});
