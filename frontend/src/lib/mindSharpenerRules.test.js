import {multiclassComposition} from "./classFeatures";
import {mindSharpenerAvailable,useInfusion,infusionActionBlock,infusionActions,infusionState} from "./artificerInfusions";
import {resolveConcentrationSave} from "./checkRules";
import {turnState} from "./turnActions";
const row={key:"mente acuta",target:"armor",name:"Mente Acuta",item:"Corazza di Cuoio",attune:false,charges:4};
const armor={card_id:"armor",name:row.item,type:"armor"};
const a={...multiclassComposition([{classe:"Mago",livello:3,sottoclasse:"Scuola di Invocazione"},{classe:"Artefice",livello:2}]),for:12,des:14,cos:14,int:16,sag:12,car:10,punti_ferita:40,pf_attuali:35,classe_armatura:13,tiri_salvezza:["Intelligenza","Saggezza"],equipaggiamento:[{card_id:"armor",nome:row.item}],equipaggiamento_attivo:{armor},infusioni_artefice:{version:1,known:[row.key],active:[row],replacedAt:0},effetti_attivi:[{id:"spell",name:"Sfocatura",kind:"spell",source_card_id:"spell",concentration:true,mode:"rounds",remaining_rounds:9,note:"",duration_label:"1 minuto"}],prove_concentrazione:[{effect:"spell",dc:10},{effect:"spell",dc:12}]};
test("Mente Acuta converts actual failed concentration roll, consumes one reaction and charge, and leaves later saves pending",()=>{
 expect(mindSharpenerAvailable(a)).toMatchObject({remaining:4,max:4});
 const fail=resolveConcentrationSave(a,{roll:3});expect(fail.success).toBe(false);expect(fail.patch.effetti_attivi).toEqual([]);expect(fail.mindSharpenerReady).toMatchObject({remaining:4});
 const saved=resolveConcentrationSave(a,{roll:3,mindSharpener:true});expect(saved.success).toBe(true);
 expect(saved.patch.prove_concentrazione).toEqual([{effect:"spell",dc:12}]);expect(saved.patch).not.toHaveProperty("effetti_attivi");
 expect(infusionState({...a,...saved.patch}).active[0].charges).toBe(3);
 expect(turnState({...a,...saved.patch})).toMatchObject({reaction:true,lastMindSharpener:{effect:"spell",dc:10,total:5,remaining:3}});
 expect(()=>resolveConcentrationSave({...a,...saved.patch},{roll:2,mindSharpener:true})).toThrow(/non disponibile/);
 expect(resolveConcentrationSave({...a,...saved.patch},{roll:2}).success).toBe(false);
});
test("no standalone charge, no charge on success, no use by an unequipped item or non-Artificer",()=>{
 expect(infusionActionBlock(a,row,infusionActions(row)[0])).toMatch(/effettivamente fallito/);
 expect(()=>useInfusion(a,row.key,"concentration")).toThrow(/effettivamente fallito/);
 expect(()=>resolveConcentrationSave(a,{roll:20,mindSharpener:true})).toThrow(/non disponibile/);
 for(const b of [{...a,equipaggiamento_attivo:{ready1:armor}},{...a,equipaggiamento_attivo:{}},{...a,infusioni_artefice:{...a.infusioni_artefice,active:[{...row,charges:0}]}},{...a,regolamento:"2024"}]){
  expect(mindSharpenerAvailable(b)).toBeNull();expect(()=>resolveConcentrationSave(b,{roll:3,mindSharpener:true})).toThrow(/non disponibile|edizione|Regole della scheda non riconosciute/);
 }
});
