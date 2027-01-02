import {applyClassFeature,classFeatures,featurePool,multiclassComposition,classSlots} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {chooseGenie,enterGenieVessel,sanctuaryRest,genieInfo,exitGenieVessel} from "./geniePatron";
const merge=(a,p)=>({...a,...p}),pool=a=>featurePool(a,classFeatures(a).find(f=>f.id==="ki"));
const character=(classes,edition="2014")=>({...(classes.length===1?classes[0]:multiclassComposition(classes)),regolamento:edition,for:14,des:16,cos:14,int:12,sag:16,car:18,punti_ferita:"40",pf_attuali:"30",velocita:"9 m"});
test("2014 Monk multiclass ordinary rest includes meditation by default; skipping preserves only Ki and still resets other class resources",()=>{
 let a=character([{classe:"Monaco",livello:2},{classe:"Guerriero",livello:3}]);
 a=merge(a,applyClassFeature(a,"ki",{choice:"Difesa Paziente"}));
 a=merge(a,nextRound(a));a=merge(a,applyClassFeature(a,"second-wind",{amount:4}));
 expect(pool(a).used).toBe(1);
 const no=merge(a,restGame(a,"breve",[],{monkMeditation:false}));
 expect(pool(no).used).toBe(1);expect(no.risorse_gioco.find(r=>r.id==="tf:second-wind").usati).toBe(0);
 expect(pool(merge(a,restGame(a,"lungo",[],{monkMeditation:false}))).used).toBe(1);
 expect(pool(merge(no,restGame(no,"breve"))).used).toBe(0);
 expect(()=>restGame(a,"breve",[],{monkMeditation:"false"})).toThrow(/Meditazione/);
});
test("2014 Genie 10-minute rest restores Pact slots but cannot supply 30 minutes meditation; normal rest afterward restores Ki",()=>{
 let a=character([{classe:"Warlock",livello:10,sottoclasse:"Il Genio"},{classe:"Monaco",livello:2}]);
 a.slot_incantesimi=classSlots(a).map(r=>({...r,usati:1}));
 a=merge(a,applyClassFeature(a,"ki",{choice:"Difesa Paziente"}));
 a=merge(a,chooseGenie(a,{type:"marid",shape:"bottle"}));a=merge(a,enterGenieVessel(a,[]));
 a=merge(a,sanctuaryRest(a));expect(pool(a).used).toBe(1);expect(a.slot_incantesimi.every(r=>r.usati===0)).toBe(true);
 expect(genieInfo(a).state.inside.rested).toBe(true);
 a=merge(a,exitGenieVessel(a));a=merge(a,restGame(a,"breve"));expect(pool(a).used).toBe(0);
});
test("2024 Focus does not inherit 2014 Ki meditation",()=>{
 let a=character([{classe:"Monaco",livello:3}], "2024");
 a=merge(a,applyClassFeature(a,"ki",{choice:"Raffica di Colpi"}));expect(pool(a).used).toBe(1);
 expect(pool(merge(a,restGame(a,"breve",[],{monkMeditation:false}))).used).toBe(0);
});
