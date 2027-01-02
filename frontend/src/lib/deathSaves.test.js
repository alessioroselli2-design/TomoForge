import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {changeVitals,restGame} from "./characterPlay";
import {nextRound} from "./characterLivingCards";
import {deathSaveState,deathSaveOptions,resolveDeathSave,stabilizeDeathSave,recoverStableDeathSave} from "./deathSaves";
import {resolveDamageEvent} from "./advancedClassRules";
const merge=(a,p)=>({...a,...p});
const base=()=>({...sandboxMultiCharacter([{classe:"Druido",livello:3},{classe:"Guerriero",livello:2}]),punti_ferita:30,pf_attuali:5,pf_temporanei:2});
const down=()=>merge(base(),changeVitals(base(),"damage",7));
const next=a=>merge(a,nextRound(a));
const save=(a,roll,more={})=>merge(a,resolveDeathSave(a,{roll,...more}).patch);
test("drops at 0, waits for next start, one roll per turn, three successes reset counters and stabilize",()=>{
 let a=down();expect(a.pf_attuali).toBe("0");expect(deathSaveOptions(a).ready).toBe(false);
 expect(()=>resolveDeathSave(a,{roll:20})).toThrow(/prossimo turno/);
 a=next(a);expect(()=>next(a)).toThrow(/tiro salvezza/);
 a=save(a,10);expect(deathSaveState(a).successes).toBe(1);expect(()=>resolveDeathSave(a,{roll:20})).toThrow();
 a=save(next(a),19);a=save(next(a),11);expect(deathSaveState(a)).toMatchObject({status:"stable",successes:0,failures:0});
 expect(()=>resolveDeathSave(a,{roll:20})).toThrow();expect(()=>recoverStableDeathSave(a,3,2)).toThrow();expect(recoverStableDeathSave(a,3,3)).toEqual({pf_attuali:"1",tiri_salvezza_morte:null});
});
test("natural 1 gives two failures even with bonuses; natural 20 restores 1 HP despite modifiers",()=>{
 let a=save(next(down()),1,{bonus:20});expect(deathSaveState(a).failures).toBe(2);
 const recovered=save(next(a),20,{bonus:-20});expect(recovered.pf_attuali).toBe("1");expect(recovered.tiri_salvezza_morte).toBeNull();
 a=save(next(a),9);expect(deathSaveState(a)).toMatchObject({status:"dead",failures:3,cause:"failed"});expect(()=>changeVitals(a,"heal",5)).toThrow(/morto/);expect(()=>restGame(a,"lungo")).toThrow();
 expect(changeVitals(a,"current",1)).toMatchObject({pf_attuali:"1",tiri_salvezza_morte:null});
});
test("massive damage, temporary HP, critical damage at zero and stabilization are recorded without phantom failures on initial hit",()=>{
 expect(deathSaveState(merge(base(),changeVitals(base(),"damage",37)))).toMatchObject({status:"dead",cause:"massive"});
 expect(deathSaveState(merge(base(),changeVitals(base(),"damage",36))).status).toBe("rolling");
 const a=down();expect(deathSaveState(a).failures).toBe(0);
 const stable=merge(a,stabilizeDeathSave(a));expect(deathSaveState(stable).status).toBe("stable");
 const withTemp={...stable,pf_temporanei:5};const hit=resolveDamageEvent(withTemp,{kind:"melee-hit",amount:2,critical:true});expect(hit.patch.pf_temporanei).toBe("3");expect(deathSaveState(merge(withTemp,hit.patch))).toMatchObject({status:"rolling",failures:2});
 const healed=merge(a,changeVitals(a,"heal",2));expect(deathSaveState(healed)).toBeNull();expect(healed.tiri_salvezza_morte).toBeNull();
});
test("legacy zero HP starts an unrecorded saving throw, no class ability applies; Diamond Soul uses total-character proficiency",()=>{
 const a={...base(),pf_attuali:0,sag:20,cos:20};expect(deathSaveOptions(a).proficiency).toBe(0);expect(resolveDeathSave(a,{roll:9}).result).toBe("failure");
 const monk={...sandboxMultiCharacter([{classe:"Monaco",livello:14},{classe:"Guerriero",livello:3}]),pf_attuali:0};expect(deathSaveOptions(monk).proficiency).toBe(6);expect(resolveDeathSave(monk,{roll:4}).result).toBe("success");
 const reroll=resolveDeathSave(monk,{roll:1,feature:"diamond-soul",featureRoll:20});expect(reroll.result).toBe("revived");expect(reroll.patch.risorse_gioco.find(r=>r.id==="tf:ki").usati).toBe(1);
});

test("Fortunato can be spent on a death save and uses the same long-rest pool, no action required",()=>{
 const a={...base(),pf_attuali:0,talenti:["Fortunato"]};
 expect(deathSaveOptions(a).options.some(r=>r.id==="lucky")).toBe(true);
 const r=resolveDeathSave(a,{roll:1,mode:"disadvantage",second:15,feature:"lucky",featureRoll:20,luckyChoice:"extra"});
 expect(r.result).toBe("revived");expect(r.patch.risorse_gioco.find(r=>r.id==="tf:lucky").usati).toBe(1);expect(r.patch).not.toHaveProperty("turno_gioco");
});
test("a non-attack cannot be recorded as a critical hit",()=>{
 expect(()=>resolveDamageEvent(down(),{kind:"fall",amount:1,critical:true})).toThrow(/non validi/);
});

test("Indomito, Prescelto dagli Dèi and Fortuna dell’Oscuro use actual rolls with the same class pools",()=>{
 const fighter={...sandboxMultiCharacter([{classe:"Guerriero",livello:9},{classe:"Ladro",livello:2}]),pf_attuali:0};
 const r=resolveDeathSave(fighter,{roll:1,feature:"indomitable",featureRoll:20});expect(r.result).toBe("revived");expect(r.patch.risorse_gioco.find(r=>r.id==="tf:indomitable").usati).toBe(1);
 const divine={...sandboxMultiCharacter([{classe:"Stregone",livello:1,sottoclasse:"Anima Divina"},{classe:"Guerriero",livello:2}]),pf_attuali:0};
 const f=resolveDeathSave(divine,{roll:5,feature:"favored-gods",featureRoll:3,extraRoll:2});expect(f.result).toBe("success");expect(f.total).toBe(10);expect(f.patch.risorse_gioco.find(r=>r.id==="tf:favored-gods").usati).toBe(1);
 const w={...sandboxMultiCharacter([{classe:"Warlock",livello:6,sottoclasse:"L'Immondo"},{classe:"Guerriero",livello:1}]),pf_attuali:0};
 const d=resolveDeathSave(w,{roll:4,feature:"dark-luck",featureRoll:6});expect(d.result).toBe("success");expect(d.patch.risorse_gioco.find(r=>r.id==="tf:dark-luck").usati).toBe(1);
});
