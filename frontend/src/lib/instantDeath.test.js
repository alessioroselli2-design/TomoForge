import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {instantDeathEvent,changeVitals} from "./characterPlay";
import {deathSaveState} from "./deathSaves";
import {applyClassFeature,classState,rageBeyondDeathActive} from "./classFeatures";
import {actionBlock} from "./turnActions";
import {receiveDeathWard} from "./deathWard";
const merge=(a,p)=>({...a,...p});
const base={...sandboxMultiCharacter([{classe:"Barbaro",livello:14,sottoclasse:"Cammino dello Zelota"},{classe:"Guerriero",livello:2}]),punti_ferita:100,pf_attuali:50,pf_temporanei:4};
test("confirmed instant death bypasses Zealot rage, ends effects that cannot persist and does not roll damage or spend resources",()=>{
 const a=merge(base,applyClassFeature(base,"rage"));
 expect(rageBeyondDeathActive(a)).toBe(true);
 const r=instantDeathEvent(a);
 const b=merge(a,r.patch);
 expect(r.negated).toBe(false);expect(deathSaveState(b)).toMatchObject({status:"dead",cause:"instant"});
 expect(classState(b).active).toEqual({});expect(actionBlock(b,"action")).toBeTruthy();expect(b.pf_temporanei).toBe("0");
 expect(()=>changeVitals(b,"heal",5)).toThrow(/morto/);expect(()=>instantDeathEvent(b)).toThrow(/morto/);
 expect(merge(b,changeVitals(b,"current",1)).tiri_salvezza_morte).toBeNull();
});
test("instant death consumes received ward only and otherwise retains unrelated nonconcentration effects",()=>{
 const w={id:"w",type:"spell",name:"Interdizione alla morte",attributes:{livello:4,tempo_lancio:"1 azione",durata:"8 ore",death_ward_verified:true}};
 const normal={kind:"spell",id:"a",name:"Armatura magica",concentration:false,mode:"rounds",remaining_rounds:100,note:"",duration_label:"8 ore"};
 const conc={...normal,id:"b",name:"Benedizione",concentration:true,remaining_rounds:10};
 const a={...sandboxCharacter("Chierico",7),punti_ferita:50,pf_attuali:20,pf_temporanei:3,effetti_attivi:[normal,conc],prove_concentrazione:[{effect:"b",dc:10}]};
 const b=merge(a,receiveDeathWard(a,{edition:"2014",baseSpells:[w]},{id:"ward",caster:"Ally",rounds:50}));
 const negated=instantDeathEvent(b);
 expect(negated).toEqual({negated:true,patch:{effetti_attivi:[normal,conc]}});expect(merge(b,negated.patch).pf_attuali).toBe(20);
 const killed=instantDeathEvent(merge(b,negated.patch));expect(killed.patch.effetti_attivi).toEqual([normal]);expect(killed.patch.prove_concentrazione).toEqual([]);expect(killed.patch).not.toHaveProperty("slot_incantesimi");
 expect(()=>instantDeathEvent({...a,regolamento:"2024"})).toThrow(/2014/);
});
