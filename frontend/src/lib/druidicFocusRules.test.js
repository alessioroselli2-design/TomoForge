import {druidicFocusReference} from "./druidicFocusReference";
import {druidicFocusInfo,druidicFocusCastEvent} from "./druidicFocusRules";
import {setRangerOption,rangerOption,rangerOptionsState} from "./optionalRanger";
import {multiclassComposition,classSlots} from "./classFeatures";
import {activateSpell} from "./characterLivingCards";
const ref={id:"ref-focus",name:"Bastone di Legno (Focus Druidico)",reference_type:"equipment",review_status:"verified",is_trusted:true,source_refs:[{page:150,role:"focus_from_original_table_20261026",filename:"Manuale_del_giocatore__1787259882002.pdf",language:"it"}]};
const focus={card_id:"focus",name:ref.name,type:"item"};
const dynamic={status:"ready",heldDruidicFocuses:[{...focus,slot:"main",druidicFocusReference:druidicFocusReference(ref)}]};
const spell={id:"spell",name:"Bacche Benefiche",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:false,casting_components_verified:{verbal:true,somatic:true,material:true,materialExempt:true}}};
const catalog={edition:"2014",baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:["ranger","druid"],coreIndexed:true}]};
const make=(ranger,fighter=1)=>({...multiclassComposition([{classe:"Ranger",livello:ranger},{classe:"Guerriero",livello:fighter}]),des:16,sag:16,for:14,cos:14,punti_ferita:40,pf_attuali:40,incantesimi:[{nome:spell.name,classe_incantatrice:"ranger",livello_incantesimo:1,preparato:true}],equipaggiamento_attivo:{main:focus}});
test("optional Ranger focus uses actual class level 2, accepts old saved option state and projects only linked reviewed equipment",()=>{
 expect(druidicFocusReference(ref)).toEqual({id:ref.id,name:ref.name,edition:"2014"});
 for(const bad of [{...ref,is_trusted:false},{...ref,review_status:"needs_review"},{...ref,name:"Bastone magico"},{...ref,source_refs:[{...ref.source_refs[0],page:151}]}])expect(druidicFocusReference(bad)).toBeNull();
 const low=make(1,5),base=make(2);
 expect(()=>setRangerOption(low,"focus",true)).toThrow();
 expect(rangerOption(base,"focus")).toBe(false);expect(rangerOptionsState({...base,ranger_opzioni_gioco:{version:1,foe:false,primal:false,veil:false}}).focus).toBe(false);
 const a={...base,...setRangerOption(base,"focus",true)};
 expect(druidicFocusInfo(a,spell,{catalog,dynamic})).toMatchObject({available:true,caster:"ranger",item:{id:"focus",referenceId:ref.id}});
 expect(druidicFocusInfo(a,spell,{catalog,dynamic:{status:"loading"}}).available).toBe(false);
 expect(druidicFocusInfo({...a,equipaggiamento_attivo:{}},spell,{catalog,dynamic}).available).toBe(false);
 expect(druidicFocusInfo({...a,regolamento:"2024"},spell,{catalog,dynamic})).toBeNull();
});
test("ordinary linked material focus is saved automatically only for actual Ranger spell and no costly material, no fake alternate class",()=>{
 const base=make(2),a={...base,...setRangerOption(base,"focus",true)};a.slot_incantesimi=classSlots(a);
 const event=druidicFocusCastEvent(a,spell,{catalog,dynamic});expect(event).toMatchObject({caster:"ranger",focus:ref.name,referenceId:ref.id});
 const costly={...spell,attributes:{...spell.attributes,casting_components_verified:{...spell.attributes.casting_components_verified,materialExempt:false}}};
 expect(druidicFocusCastEvent(a,costly,{catalog:{...catalog,baseSpells:[costly]},dynamic})).toBeNull();
 expect(druidicFocusCastEvent(a,spell,{catalog,dynamic,mentalCastSource:"wizard"})).toBeNull();
 const b={...a,...activateSpell(a,spell,{catalog,dynamic,id:"ordinary"})};expect(b.turno_gioco.lastDruidicFocus).toEqual(event);expect(b.slot_incantesimi[0].usati).toBe(1);
});
test("Druid has its own focus independent of optional Ranger and ambiguous actual caster is not invented",()=>{
 const multi={...make(2),...multiclassComposition([{classe:"Druido",livello:2},{classe:"Ranger",livello:2}]),incantesimi:[{nome:spell.name,classe_incantatrice:"druid",livello_incantesimo:1,preparato:true}]};
 expect(druidicFocusInfo(multi,spell,{catalog,dynamic})).toMatchObject({available:true,caster:"druid"});
 const both={...multi,...setRangerOption(multi,"focus",true),incantesimi:[...multi.incantesimi,{...multi.incantesimi[0],classe_incantatrice:"ranger"}]};
 expect(druidicFocusInfo(both,spell,{catalog,dynamic}).available).toBe(false);
 expect(druidicFocusInfo(both,spell,{catalog,dynamic,mentalCastSource:"ranger"})).toMatchObject({available:true,caster:"ranger"});
});

test("live equipment verifies a held mundane focus separately from numerical wearable effects; a worn focus cannot substitute materials",()=>{
 const {deriveEquipment}=require("./dynamicEquipment");
 const a=make(2),card={id:"focus",type:"item",name:ref.name,reference_ids:[ref.id],attributes:{}};
 const loaded={focus:{card,reference:ref}};
 const d=deriveEquipment(a,loaded);
 expect(d.enabled).toBe(true);expect(d.heldDruidicFocuses).toHaveLength(1);
 expect(d.heldDruidicFocuses[0].druidicFocusReference.id).toBe(ref.id);expect(d.rows).toEqual([]);
 expect(deriveEquipment({...a,equipaggiamento_attivo:{worn:focus}},loaded).heldDruidicFocuses).toEqual([]);
 expect(deriveEquipment(a,{focus:{card,reference:{...ref,is_trusted:false}}}).heldDruidicFocuses).toEqual([]);
});
