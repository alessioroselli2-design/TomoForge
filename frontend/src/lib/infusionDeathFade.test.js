import {changeVitals,instantDeathEvent,restGame} from "./characterPlay";
import {nextRound,elapsedActivityPatch} from "./characterLivingCards";
import {resolveDeathSave} from "./deathSaves";
import {multiclassComposition} from "./classFeatures";
import {infusionDeathFadeInfo,markInfusionDeathTransition,elapseInfusionDeath,resolveInfusionDeathModifier,roundsPerDay} from "./infusionDeathFade";
const inf=(key,target)=>({key,target,name:key,item:target,attune:false});
const base={...multiclassComposition([{classe:"Artefice",livello:3},{classe:"Guerriero",livello:2}]),regolamento:"2014",int:16,for:14,des:14,cos:14,sag:12,car:10,punti_ferita:50,pf_attuali:50,infusioni_artefice:{version:1,known:["difesa potenziata","arma migliorata"],active:[inf("difesa potenziata","armor"),inf("arma migliorata","sword")],replacedAt:0}};
const merge=(a,p)=>({...a,...p});
test("A genuine massive death uses the equipped INT modifier, not mere zero HP or total class level",()=>{
 const equipped={...base,equipaggiamento_attivo:{worn:{card_id:"mind",name:"Amuleto",type:"item"}}},dynamic={status:"ready",hasActive:true,scores:{int:22}};
 const down=changeVitals(equipped,"damage",50,{dynamic});expect(down.tiri_salvezza_morte.status).toBe("rolling");expect(down.infusioni_artefice).toBeUndefined();
 const killed=changeVitals(equipped,"damage",100,{dynamic});expect(killed.tiri_salvezza_morte.status).toBe("dead");expect(killed.infusioni_artefice.active.map(r=>r.deathFade)).toEqual([{days:6,remaining:6*roundsPerDay},{days:6,remaining:6*roundsPerDay}]);expect(killed.int).toBeUndefined();
 const alive=merge(merge(equipped,killed),changeVitals(merge(equipped,killed),"current",1));expect(infusionDeathFadeInfo(alive).active).toHaveLength(2);expect(alive.tiri_salvezza_morte).toBeNull();
 const advanced=merge(alive,nextRound(alive));expect(advanced.infusioni_artefice.active[0].deathFade.remaining).toBe(6*roundsPerDay-1);
 const rested=merge(advanced,restGame(advanced,"lungo"));expect(rested.infusioni_artefice.active[0].deathFade.remaining).toBe(6*roundsPerDay-4801);
 const state={...rested,infusioni_artefice:{...rested.infusioni_artefice,known:[...rested.infusioni_artefice.known,"new"],active:[...rested.infusioni_artefice.active,inf("new","new-item")]}};
 const faded=merge(state,elapsedActivityPatch(state,6*roundsPerDay-4801));expect(faded.infusioni_artefice.active.map(r=>r.key)).toEqual(["new"]);expect(faded.infusioni_artefice.known).toEqual(state.infusioni_artefice.known);expect(faded.infusioni_artefice.lastDeathFade).toHaveLength(2);
});
test("Instant death and actual failed death saving throws start one minimum day, mere unconscious does not",()=>{
 const weak={...base,int:8};const instant=instantDeathEvent(weak).patch;expect(instant.infusioni_artefice.active[0].deathFade).toEqual({days:1,remaining:roundsPerDay});
 let a=merge(weak,changeVitals(weak,"damage",50));a=merge(a,nextRound(a));a=merge(a,resolveDeathSave(a,{roll:1}).patch);expect(infusionDeathFadeInfo(a).active).toHaveLength(0);a=merge(a,nextRound(a));a=merge(a,resolveDeathSave(a,{roll:2}).patch);expect(a.tiri_salvezza_morte.status).toBe("dead");expect(infusionDeathFadeInfo(a).active).toHaveLength(2);
 expect(markInfusionDeathTransition(a,{tiri_salvezza_morte:a.tiri_salvezza_morte})).not.toHaveProperty("infusioni_artefice");
});
test("Pending effective Intelligence does not fabricate a deadline; factual recorded modifier subtracts elapsed time",()=>{
 const equipped={...base,equipaggiamento_attivo:{worn:{card_id:"mind",name:"Amuleto",type:"item"}}};let a=merge(equipped,instantDeathEvent(equipped,[],{status:"loading",hasActive:true}).patch);expect(a.infusioni_artefice.active[0].deathFade).toEqual({pending:true,elapsed:0});a=merge(a,elapseInfusionDeath(a,roundsPerDay));expect(a.infusioni_artefice.active[0].deathFade.elapsed).toBe(roundsPerDay);const p=resolveInfusionDeathModifier(a,2);expect(p.infusioni_artefice.active[0].deathFade).toEqual({days:2,remaining:roundsPerDay});expect(resolveInfusionDeathModifier(a,0).infusioni_artefice.active).toEqual([]);
});
