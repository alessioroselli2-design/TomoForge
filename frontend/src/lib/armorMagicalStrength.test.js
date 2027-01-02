import {multiclassComposition} from "./classFeatures";
import {armorStrengthAvailable,armorProneAvailable,infusionState,infusionActionBlock,infusionActions,useInfusion} from "./artificerInfusions";
import {resolveCheck} from "./checkRules";
import {addCondition} from "./characterLivingCards";
import {turnState} from "./turnActions";
const row={key:"armatura della forza magica",target:"armor",name:"Armatura Della Forza Magica",item:"Corazza di Cuoio",attune:true,attuned:true,charges:6};
const armor={card_id:"armor",name:row.item,type:"armor"};
const a={...multiclassComposition([{classe:"Guerriero",livello:3,sottoclasse:"Campione"},{classe:"Artefice",livello:2}]),for:16,des:14,cos:14,int:18,sag:12,car:10,punti_ferita:40,pf_attuali:35,classe_armatura:13,tiri_salvezza:["Forza","Costituzione"],abilita:["Atletica"],equipaggiamento:[{card_id:"armor",nome:row.item}],equipaggiamento_attivo:{armor},infusioni_artefice:{version:1,known:[row.key],active:[row],replacedAt:0}};
test("actual Strength check, Athletics or save consumes one charge and adds Intelligence, no action or reaction",()=>{
 expect(armorStrengthAvailable(a,{kind:"save",key:"for"})).toMatchObject({bonus:4,remaining:6});
 for(const input of [{kind:"ability",ability:"for"},{kind:"skill",skill:"Atletica"},{kind:"save",ability:"for"}]){
  const ordinary=resolveCheck(a,{...input,roll:12}),enhanced=resolveCheck(a,{...input,roll:12,armorStrength:true});
  expect(enhanced.total).toBe(ordinary.total+4);expect(enhanced.parts).toContainEqual({label:"Armatura della Forza Magica",value:4});
  expect(infusionState({...a,...enhanced.patch}).active[0].charges).toBe(5);expect(turnState({...a,...enhanced.patch}).reaction).toBe(false);expect(turnState({...a,...enhanced.patch}).action).toBe(false);
 }
 expect(()=>resolveCheck(a,{kind:"save",ability:"des",roll:12,armorStrength:true})).toThrow(/non disponibile/);
 expect(armorStrengthAvailable(a,{kind:"save",key:"for"},[],{status:"ready",scores:{int:20}}).bonus).toBe(5);
 expect(()=>useInfusion(a,row.key,"strength")).toThrow(/prova o nel TS Forza/);
});
test("actual imminent Prone is prevented with one reaction and one charge, not direct recovery of existing prone",()=>{
 expect(armorProneAvailable(a)).not.toBeNull();
 const condition={id:"prone",name:"Prono",mode:"manual",note:""};
 const normal=addCondition(a,condition);expect(normal.effetti_attivi[0].name).toBe("Prono");
 const p=addCondition(a,{...condition,armorProne:true});expect(p.effetti_attivi).toBeUndefined();expect(turnState({...a,...p})).toMatchObject({reaction:true,lastArmorProne:{item:row.item,remaining:5}});expect(infusionState({...a,...p}).active[0].charges).toBe(5);
 expect(()=>addCondition({...a,...normal},{...condition,armorProne:true})).toThrow(/già attivo/);
 expect(()=>addCondition({...a,...p},{...condition,armorProne:true})).toThrow(/reazione/);
 expect(()=>addCondition(a,{...condition,name:"Accecato",armorProne:true})).toThrow(/soltanto/);
 expect(()=>useInfusion(a,row.key,"prone")).toThrow(/buttato prono/);
});
test("requires actual worn attuned armor and current user charge; no fabricated external holder",()=>{
 for(const b of [{...a,equipaggiamento_attivo:{main:armor}},{...a,equipaggiamento_attivo:{}},{...a,infusioni_artefice:{...a.infusioni_artefice,active:[{...row,attuned:false}]}},{...a,infusioni_artefice:{...a.infusioni_artefice,active:[{...row,charges:0}]}}]){
  expect(armorStrengthAvailable(b,{kind:"save",key:"for"})).toBeNull();expect(armorProneAvailable(b)).toBeNull();
 }
});
test("Armorer chest infusion matches the actual worn arcane armor, not an item in a different slot",()=>{
 const chest={...row,target:"arcane:armor:chest",item:row.item+" · Torace"};
 const body={...a,...multiclassComposition([{classe:"Guerriero",livello:3,sottoclasse:"Campione"},{classe:"Artefice",livello:9,sottoclasse:"Armaiolo"}]),infusioni_artefice:{...a.infusioni_artefice,active:[chest]}};
 expect(armorStrengthAvailable(body,{kind:"save",key:"for"})).toMatchObject({bonus:4,remaining:6});
 expect(armorStrengthAvailable({...body,equipaggiamento_attivo:{main:armor}},{kind:"save",key:"for"})).toBeNull();
});
