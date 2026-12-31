import {sandboxMultiCharacter} from "./classSandbox";
import {activateSpell,nextRound,activeEffects} from "./characterLivingCards";
import {changeVitals,restGame} from "./characterPlay";
import {canResolveDamage,resolveDamageEvent,learnMetamagic} from "./advancedClassRules";
import {deathSaveState} from "./deathSaves";
import {deathWardProfile,selfWard,negateInstantDeath,receiveDeathWard} from "./deathWard";
import {featurePool,classFeatures} from "./classFeatures";
const ward={id:"ward",type:"spell",name:"Interdizione alla morte",attributes:{livello:4,tempo_lancio:"1 azione",durata:"8 ore",concentrazione:"No",gittata:"Contatto",classi:"Chierico, Paladino",death_ward_verified:true,bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:false}};
const catalog={edition:"2014",baseSpells:[ward]};
const merge=(a,p)=>({...a,...p});
const base=(extra={})=>({...sandboxMultiCharacter([{classe:"Chierico",livello:7},{classe:"Guerriero",livello:2}]),punti_ferita:50,pf_attuali:5,pf_temporanei:2,incantesimi:[{nome:ward.name,classe_incantatrice:"cleric",livello_incantesimo:4}],...extra});
const cast=(a,more={})=>merge(a,activateSpell(a,ward,{catalog,id:"fx",wardTarget:"self",...more}));
test("self protection uses actual slot once, absorbs lethal/massive damage without spending another slot, and keeps concentration",()=>{
 const concentration={id:"concentration",name:"Benedizione",kind:"spell",concentration:true,mode:"rounds",remaining_rounds:10,note:"",duration_label:"1 minuto"};
 let a=cast(base({effetti_attivi:[concentration]}));
 expect(selfWard(a).remaining_rounds).toBe(4800);expect(canResolveDamage(a)).toBe(true);
 expect(a.slot_incantesimi.find(r=>r.livello===4).usati).toBe(1);
 expect(changeVitals(a,"damage",6)).not.toHaveProperty("effetti_attivi");
 const r=resolveDamageEvent(a,{amount:200,type:"Fuoco"});expect(r.effects).toContain("Interdizione alla morte: rimani a 1 PF");
 expect(r.patch).toMatchObject({pf_attuali:"1",pf_temporanei:"0",effetti_attivi:[concentration]});
 expect(r.patch).not.toHaveProperty("slot_incantesimi");expect(r.patch.prove_concentrazione[0].dc).toBe(100);
 a=merge(a,r.patch);expect(deathSaveState(a)).toBeNull();expect(merge(a,changeVitals(a,"damage",200)).tiri_salvezza_morte.status).toBe("dead");
});
test("ally only is never a personal ward, missing recipient rejected, and legacy or editable markers cannot create protection",()=>{
 expect(()=>cast(base(),{wardTarget:""})).toThrow(/bersaglio/);
 const a=cast(base(),{wardTarget:"other",wardOther:"Alleato"});
 expect(selfWard(a)).toBeNull();expect(changeVitals(a,"damage",7).pf_attuali).toBe("0");
 expect(deathWardProfile(ward,{edition:"2014",baseSpells:[]})).toBe(false);
 expect(deathWardProfile(ward,{edition:"2024",baseSpells:[ward]})).toBe(false);
 expect(deathWardProfile(ward,{...catalog,subclassSpells:[{...ward,attributes:{...ward.attributes,death_ward_verified:false}}]})).toBe(false);
 const legacy={...a.effetti_attivi[0]};delete legacy.death_ward;
 expect(selfWard({...a,effetti_attivi:[legacy]})).toBeNull();
 expect(()=>activeEffects({...a,effetti_attivi:[{...a.effetti_attivi[0],death_ward:{version:1,self:"true",others:[]}}]})).toThrow();
});
test("received ward no own slot; real instant death consumes only one ward while preserving HP and other recipients",()=>{
 let a=base();a=merge(a,receiveDeathWard(a,catalog,{id:"external",rounds:90,caster:"Alleato"}));
 expect(a.slot_incantesimi.find(r=>r.livello===4).usati).toBe(0);
 a=cast(a);const r=negateInstantDeath(a);expect(r.effetti_attivi.map(e=>e.id)).toEqual(["external"]);expect(r).not.toHaveProperty("pf_attuali");
 a=merge(a,r);a=merge(a,negateInstantDeath(a));expect(selfWard(a)).toBeNull();expect(()=>negateInstantDeath(a)).toThrow();
 expect(()=>receiveDeathWard(a,catalog,{id:"external",rounds:4801,caster:"Alleato"})).toThrow();
});
test("rounds expire, minimum rest durations elapse but unrelated effects stay, extended and twins preserve correct recipients",()=>{
 const a=cast(base());expect(selfWard(merge(a,nextRound(a))).remaining_rounds).toBe(4799);
 expect(selfWard(merge(a,restGame(a,"breve"))).remaining_rounds).toBe(4200);
 expect(selfWard(merge(a,restGame(a,"lungo")))).toBeNull();
 const b=merge(base(),receiveDeathWard(base(),catalog,{id:"w",rounds:9600,caster:"Alleato",extended:true}));expect(selfWard(merge(b,restGame(b,"lungo"))).remaining_rounds).toBe(4800);
 let c={...sandboxMultiCharacter([{classe:"Chierico",livello:7},{classe:"Stregone",livello:4}]),incantesimi:base().incantesimi,punti_ferita:50,pf_attuali:5,pf_temporanei:2};
 c=merge(c,learnMetamagic(c,"twinned"));c=cast(c,{metamagic:"twinned",wardSecond:"Alleato"});
 expect(selfWard(c).death_ward.others).toEqual(["Alleato"]);
 const p=changeVitals(c,"damage",7);expect(p.pf_attuali).toBe("1");expect(p.effetti_attivi[0].death_ward).toEqual({version:1,self:false,others:["Alleato"]});
});
test("optional legal class protection can replace the drop before the ward, without spending both",()=>{
 const a=cast(base({razza:"Mezzorco"}));const p=resolveDamageEvent(a,{amount:7,type:"Fuoco",survivalChoice:"relentless-endurance"}).patch;
 const b=merge(a,p);expect(b.pf_attuali).toBe("1");expect(selfWard(b)).toBeTruthy();expect(featurePool(b,classFeatures(b).find(f=>f.id==="relentless-endurance")).available).toBe(0);
});

test("extended casting records sixteen hours and spends just the actual metamagic point",()=>{
 let a={...sandboxMultiCharacter([{classe:"Chierico",livello:7},{classe:"Stregone",livello:3}]),incantesimi:base().incantesimi};
 a=merge(a,learnMetamagic(a,"extended"));const b=cast(a,{metamagic:"extended"});
 expect(selfWard(b).remaining_rounds).toBe(9600);expect(featurePool(b,classFeatures(b).find(f=>f.id==="sorcery")).available).toBe(2);
});
