import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {resolvePanache,panacheAvailable,endPanache} from "./panache";
import {turnState} from "./turnActions";
import {nextRound} from "./characterLivingCards";
const a={...sandboxMultiCharacter([{classe:"Ladro",livello:9,sottoclasse:"Spadaccino"},{classe:"Guerriero",livello:2}]),competenze:["Persuasione"],maestria_abilita:["persuasione"]};
const event={name:"Capitano",heard:true,sharedLanguage:true,hostile:true,distance:12,enemyTotal:18,roll:12};
const merge=(a,p)=>({...a,...p});
test("Panache is a real contested Persuasion check, consumes one action, and uses the actual proficiency/Expertise",()=>{
 const r=resolvePanache(a,event);
 expect(r).toMatchObject({total:23,enemyTotal:18,success:true,effect:"hostile",patch:{turno_gioco:{action:true,panacheTargets:[{name:"Capitano",kind:"hostile",expiresRound:11}]}}});
 const p=merge(a,r.patch);
 expect(panacheAvailable(p)).toBe(false);expect(()=>resolvePanache(p,event)).toThrow(/non disponibile/);
 expect(resolvePanache(a,{...event,enemyTotal:23}).effect).toBe("none");
 expect(resolvePanache(a,{...event,distance:18.5}).effect).toBe("out-of-range");
 expect(()=>resolvePanache(a,{...event,heard:false})).toThrow(/lingua/);
 expect(()=>resolvePanache(a,{...event,sharedLanguage:false})).toThrow(/lingua/);
 expect(()=>resolvePanache(sandboxCharacter("Ladro",8,"Spadaccino"),event)).toThrow(/9/);
 const n=merge(p,nextRound(p));expect(turnState(n).panacheTargets).toHaveLength(1);
 expect(turnState(merge(n,endPanache(n,"Capitano"))).panacheTargets).toEqual([]);
 let i=p;for(let j=0;j<10;j++)i=merge(i,nextRound(i));expect(turnState(i).panacheTargets).toBeUndefined();
 expect(a).not.toHaveProperty("turno_gioco");
});
test("nonhostile Panache respects enchantment immunity and real outcome; hostile version need not charm",()=>{
 const friendly={...event,hostile:false};
 expect(resolvePanache(a,{...friendly,charmImmune:true}).effect).toBe("immune");
 expect(resolvePanache(a,{...friendly,charmImmune:false}).effect).toBe("friendly");
 expect(resolvePanache(a,{...friendly,charmImmune:"unknown"}).effect).toBe("conditional");
 expect(resolvePanache(a,{...event,charmImmune:true}).effect).toBe("hostile");
});
