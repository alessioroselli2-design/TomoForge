import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {interventionInfo,invokeDivineIntervention,elapseInterventionDays,recordInterventionEffect,reconcileIntervention} from "./divineIntervention";
import {restGame} from "./characterPlay";
import {nextRound} from "./characterLivingCards";
import {turnState} from "./turnActions";
const a=n=>sandboxMultiCharacter([{classe:"Guerriero",livello:2},{classe:"Chierico",livello:n}]);
const merge=(a,p)=>({...a,...p}),request="Aiuto per proteggere il villaggio";
test("uses true cleric level, spends one real action with no slot, failure retries only after completed long rest",()=>{
 expect(interventionInfo(a(9))).toBeNull();
 const attrs=a(10);expect(interventionInfo(attrs)).toMatchObject({level:10,automatic:false,block:""});
 const p=invokeDivineIntervention(attrs,{request,roll:11});
 expect(p.last.success).toBe(false);expect(p.patch.turno_gioco.action).toBe(true);expect(p.patch).not.toHaveProperty("slot_incantesimi");
 let failed=merge(attrs,p.patch);failed=merge(failed,nextRound(failed));expect(interventionInfo(failed).block).toMatch(/riposo lungo/);
 failed=merge(failed,restGame(failed,"breve"));expect(interventionInfo(failed).cooldown).toBe("long");
 failed=merge(failed,restGame(failed,"lungo"));expect(interventionInfo(failed)).toMatchObject({cooldown:"ready",block:""});
 expect(invokeDivineIntervention(failed,{request,roll:10}).last.success).toBe(true);
 expect(()=>invokeDivineIntervention(attrs,{request,roll:0})).toThrow(/d100/);
});
test("success locks for seven actual in-game days; long rests alone do not release; DM result is recorded, never a fake spell",()=>{
 let attrs=a(10);attrs=merge(attrs,invokeDivineIntervention(attrs,{request,roll:1}).patch);
 attrs=merge(attrs,recordInterventionEffect(attrs,"Il Master decide una protezione"));
 expect(interventionInfo(attrs).last.effect).toBe("Il Master decide una protezione");
 attrs=merge(attrs,restGame(attrs,"lungo"));expect(interventionInfo(attrs).days).toBe(7);
 attrs=merge(attrs,elapseInterventionDays(attrs,6));expect(interventionInfo(attrs).days).toBe(1);
 expect(()=>invokeDivineIntervention(attrs,{request,roll:1})).toThrow(/giorni/);
 attrs=merge(attrs,elapseInterventionDays(attrs,1));expect(interventionInfo(attrs)).toMatchObject({cooldown:"ready",days:0});
 expect(invokeDivineIntervention(attrs,{request,roll:100}).last.success).toBe(false);
});
test("level 20 cleric automatic with no dice, level 20 multiclass character below Cleric20 does not get it",()=>{
 const cleric=sandboxCharacter("Chierico",20);
 expect(interventionInfo(cleric).automatic).toBe(true);
 expect(invokeDivineIntervention(cleric,{request}).last).toMatchObject({roll:null,success:true});
 expect(()=>invokeDivineIntervention(cleric,{request,roll:1})).toThrow(/non occorre/);
 expect(interventionInfo(a(18)).automatic).toBe(false);
 expect(invokeDivineIntervention(a(18),{request,roll:19}).last.success).toBe(false);
});
test("already used manual legacy counter cannot create duplicate use or reset on a rest before actual reconciliation",()=>{
 const attrs={...a(10),risorse_gioco:[{id:"old",nome:"Intervento Divino",totale:1,usati:1,recupero:"lungo"}]};
 expect(interventionInfo(attrs).legacy).toBe(true);
 expect(()=>invokeDivineIntervention(attrs,{request,roll:1})).toThrow(/precedente/);
 const rested=merge(attrs,restGame(attrs,"lungo"));expect(interventionInfo(rested).legacy).toBe(true);
 const reconciled=merge(rested,reconcileIntervention(rested,{outcome:"success",daysElapsed:4}));
 expect(interventionInfo(reconciled)).toMatchObject({legacy:false,days:3,cooldown:"days"});
 expect(turnState(reconciled).action).toBe(false);
});
