import {multiclassComposition} from "./classFeatures";
import {infusionRetaliationOptions,infusionState,useInfusion} from "./artificerInfusions";
import {resolveDamageEvent,damageReactionOptions,canResolveDamage} from "./advancedClassRules";
import {turnState} from "./turnActions";
const weapon={card_id:"sword",name:"Spada Lunga",type:"weapon"},shield={card_id:"shield",name:"Scudo",type:"armor"};
const radiant={key:"arma splendente",target:weapon.card_id,name:"Arma Splendente",item:weapon.name,attune:true,attuned:true,charges:4};
const repel={key:"scudo repellente",target:shield.card_id,name:"Scudo Repellente",item:shield.name,attune:true,attuned:true,charges:4};
const a={...multiclassComposition([{classe:"Guerriero",livello:2},{classe:"Artefice",livello:6,sottoclasse:"Alchimista"}]),for:16,des:14,cos:14,int:18,sag:12,car:10,punti_ferita:60,pf_attuali:50,classe_armatura:17,equipaggiamento:[{card_id:"sword",nome:weapon.name},{card_id:"shield",nome:shield.name}],equipaggiamento_attivo:{main:weapon,off:shield},infusioni_artefice:{version:1,known:[radiant.key,repel.key],active:[radiant,repel],replacedAt:0}};
const hit=(a,reaction,input,extra={})=>resolveDamageEvent(a,{kind:"melee-hit",amount:8,type:"Tagliente",reaction,infusionRetaliationInput:input,...extra});
test("actual held attuned radiant weapon uses Artificer DC on attacker Constitution save after a hit, one reaction and one charge",()=>{
 expect(canResolveDamage(a)).toBe(true);
 expect(damageReactionOptions(a,"melee-hit",[],undefined,undefined,"Tagliente").map(r=>r.key)).toEqual(expect.arrayContaining(["infusion-blind","infusion-repel"]));
 expect(infusionRetaliationOptions(a,"ranged-weapon-hit").map(r=>r.id)).toEqual(["infusion-blind"]);
 const p=hit(a,"infusion-blind",{target:"Orco",immune:false,save:10});
 expect(p.damage).toBe(8);const b={...a,...p.patch};
 expect(turnState(b)).toMatchObject({reaction:true,lastInfusionRetaliation:{kind:"blind",target:"Orco",dc:15,save:10,blinded:true,remaining:3}});
 expect(infusionState(b).active.map(r=>r.charges)).toEqual([3,4]);expect(b.pf_attuali).toBe("42");
 expect(()=>hit(b,"infusion-repel",{target:"Orco",distance:3})).toThrow(/non è disponibile|Reazione/);
 const saved=hit(a,"infusion-blind",{target:"Orco",immune:false,save:15});expect(turnState({...a,...saved.patch}).lastInfusionRetaliation.blinded).toBe(false);
 const immune=hit(a,"infusion-blind",{target:"Orco",immune:true,save:""});expect(turnState({...a,...immune.patch}).lastInfusionRetaliation).toMatchObject({immune:true,save:null,blinded:false});
 expect(()=>useInfusion(a,radiant.key,"blind")).toThrow(/registrazione/);
});
test("Repelling Shield requires actual melee hit and factual displacement, not a save or direct unrelated resource spend",()=>{
 const p=hit(a,"infusion-repel",{target:"Ogre",distance:4.5}),b={...a,...p.patch};
 expect(turnState(b).lastInfusionRetaliation).toMatchObject({kind:"repel",target:"Ogre",distance:4.5,remaining:3});expect(infusionState(b).active.map(r=>r.charges)).toEqual([4,3]);expect(b.pf_attuali).toBe("42");
 expect(()=>hit(a,"infusion-repel",{target:"Ogre",distance:5})).toThrow(/distanza/);
 expect(()=>hit(a,"infusion-repel",{target:"Ogre",distance:4.5},{kind:"ranged-weapon-hit"})).toThrow(/disponibile/);
 expect(()=>useInfusion(a,repel.key,"repel")).toThrow(/registrazione/);
 expect(infusionRetaliationOptions({...a,equipaggiamento_attivo:{main:weapon}},"melee-hit").map(r=>r.id)).toEqual(["infusion-blind"]);
});
test("a hit prevented by an active illusion does not trigger a reaction or spend charges; a harmless real hit can still trigger",()=>{
 const row={id:"mirror",kind:"spell",name:"Immagine Speculare",source_card_id:"mirror",concentration:false,mode:"rounds",remaining_rounds:9,note:"",duration_label:"1 minuto",illusion_defense:{version:1,kind:"mirror",duplicates:3}};
 expect(()=>hit({...a,effetti_attivi:[row]},"infusion-repel",{target:"Orco",distance:3},{attackTotal:15,illusionInput:{sight:"normal",natural:12,redirect:6}})).toThrow(/illusione/);
 const p=hit(a,"infusion-repel",{target:"Orco",distance:3},{amount:0});expect(p.damage).toBe(0);expect(infusionState({...a,...p.patch}).active[1].charges).toBe(3);
 expect(()=>useInfusion({...a,equipaggiamento_attivo:{off:shield}},radiant.key,"light")).toThrow(/Impugna/);
 expect(turnState({...a,...useInfusion(a,radiant.key,"light")}).bonus).toBe(true);
});
