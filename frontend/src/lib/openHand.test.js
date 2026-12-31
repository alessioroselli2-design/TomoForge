import {openHandTechnique,openHandCandidates,openHandState,tranquilityActive,tranquilityAttempt,palmCandidates,setQuiveringPalm,releaseQuiveringPalm} from "./openHand";
import {classContext,applyClassFeature,classFeatures,featurePool} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {restGame} from "./characterPlay";
import {nextRound,elapsedActivityPatch} from "./characterLivingCards";
const a={classe:"Monaco",sottoclasse:"Via della Mano Aperta",livello:17,regolamento:"2014",for:12,des:16,cos:14,int:12,sag:16,car:10,classe_armatura:16,punti_ferita:60,pf_attuali:50,velocita:"9 m"};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:1,label:"Arti Marziali"},{level:5,label:"Attacco Extra"}]}],weapons:[]};
const hit={weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
test("Open Hand techniques only on actual Flurry hits, one option per hit and persistent no reaction",()=>{
 const b=atk(a),c={...b,...applyClassFeature(b,"ki",{choice:"Raffica di Colpi",catalog})};
 const d=atk(c,{channel:"bonus",bonusFeature:"flurry"});
 expect(openHandCandidates(d).map(r=>r.index)).toEqual([1]);
 expect(()=>openHandTechnique(d,{index:0,target:"A",kind:"prone",save:"failure"})).toThrow();
 expect(()=>openHandTechnique(d,{index:1,target:"A",kind:"push",save:"failure",pushed:5})).toThrow();
 const e={...d,...openHandTechnique(d,{index:1,target:"A",kind:"no-reaction"})};expect(openHandState(e).noReactions).toEqual([{target:"A",untilRound:2}]);expect(openHandCandidates(e)).toEqual([]);
 const f=atk(e,{channel:"bonus",bonusFeature:"flurry"});expect(openHandTechnique(f,{index:2,target:"B",kind:"push",save:"failure",pushed:4.5}).turno_gioco.attacks[2].openHand.pushed).toBe(4.5);
 const g={...e,...nextRound(e)};expect(openHandState(g).noReactions).toHaveLength(1);expect(openHandState({...g,...nextRound(g)}).noReactions).toEqual([]);
});
test("Tranquility granted after long rest, real targeted attempt, ends automatically on any attack",()=>{
 const b={...a,...restGame(a,"lungo")};expect(tranquilityActive(b)).toBe(true);
 expect(tranquilityAttempt(b,{target:"A",kind:"attack",save:"failure",redirect:"lost"}).mano_aperta_gioco.lastSanctuary).toMatchObject({dc:17,result:"lost"});
 expect(()=>tranquilityAttempt(b,{target:"A",kind:"area",save:"failure",redirect:"lost"})).toThrow();
 expect(tranquilityActive(atk(b,{outcome:"miss"}))).toBe(false);
});
test("Quivering Palm real unarmed hit costs 3 Ki, one target, elapsed days and real save",()=>{
 const b=atk(a);expect(palmCandidates(b).map(r=>r.index)).toEqual([0]);const p=setQuiveringPalm(b,{index:0,target:"A"}),c={...b,...p};
 expect(featurePool(c,classFeatures(c).find(f=>f.id==="ki")).available).toBe(14);expect(openHandState(c).palm.rounds).toBe(17*14400);expect(palmCandidates(c)).toEqual([]);
 expect(openHandState({...c,...elapsedActivityPatch(c,14400)}).palm.rounds).toBe(16*14400);
 expect(()=>releaseQuiveringPalm(c,{samePlane:true,save:"failure"})).toThrow(/azione/i);
 const d={...c,...nextRound(c)};expect(()=>releaseQuiveringPalm(d,{samePlane:false,save:"failure"})).toThrow();
 expect(releaseQuiveringPalm(d,{samePlane:true,save:"failure"}).mano_aperta_gioco.lastPalm.zeroHP).toBe(true);
 expect(releaseQuiveringPalm(d,{samePlane:true,save:"success",rolls:Array(10).fill(5)}).mano_aperta_gioco.lastPalm.damage).toBe(50);
 expect(releaseQuiveringPalm(c,{harmless:true}).mano_aperta_gioco.palm).toBeNull();
});
