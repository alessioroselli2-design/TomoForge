import {advancementOption,multiclassLevelUpPatch} from "./multiclassLevelUp";
import {classSlots,multiclassPrerequisiteErrors,multiclassComposition,CLASS_NAMES} from "./classFeatures";
import {entryTrainingOptions} from "./multiclassTraining";
// PHB 2014 multiclass table, plus Artificer (Tasha). These are independent
// expected groups, not data imported from the implementation under test.
const ability={
 Barbaro:[["for"]],Bardo:[["car"]],Chierico:[["sag"]],Druido:[["sag"]],Guerriero:[["for","des"]],Monaco:[["des"],["sag"]],Paladino:[["for"],["car"]],Ranger:[["des"],["sag"]],Ladro:[["des"]],Stregone:[["car"]],Warlock:[["car"]],Mago:[["int"]],Artefice:[["int"]]
};
const armor={
 Barbaro:["Scudi"],Bardo:["Armature leggere"],Chierico:["Armature leggere","Armature medie","Scudi"],Druido:["Armature leggere","Armature medie","Scudi"],Guerriero:["Armature leggere","Armature medie","Scudi"],Paladino:["Armature leggere","Armature medie","Scudi"],Ranger:["Armature leggere","Armature medie","Scudi"],Ladro:["Armature leggere"],Warlock:["Armature leggere"],Artefice:["Armature leggere","Armature medie","Scudi"]
};
const weapons={
 Barbaro:["Armi semplici","Armi da guerra"],Guerriero:["Armi semplici","Armi da guerra"],Monaco:["Armi semplici","Spade corte"],Paladino:["Armi semplici","Armi da guerra"],Ranger:["Armi semplici","Armi da guerra"],Warlock:["Armi semplici"]
};
const tools={Ladro:["Arnesi da scasso"],Artefice:["Arnesi da scasso","Strumenti da inventore"]};
const sub={Barbaro:"Cammino del Berserker",Bardo:"Collegio del Valore",Chierico:"Dominio della Vita",Druido:"Circolo della Terra",Guerriero:"Campione",Monaco:"Via della Mano Aperta",Paladino:"Giuramento di Dedizione",Ranger:"Cacciatore",Ladro:"Furfante",Stregone:"Magia Selvaggia",Warlock:"L'Immondo",Mago:"Scuola di Invocazione",Artefice:"Alchimista"};
const source={edition:"2014",title:"Manuale"};
const unlock={Chierico:1,Stregone:1,Warlock:1,Druido:2,Mago:2};
const row=(classe,livello)=>({classe,livello,sottoclasse:livello>=(unlock[classe]??3)?sub[classe]:""});
const base={for:16,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:"40",pf_attuali:"30",regolamento:"2014",competenze:[],competenze_armi:[],competenze_armature:[],strumenti:""};
const catalog={edition:"2014",classes:CLASS_NAMES.map(name=>({name,source,progression:[]})),subclasses:CLASS_NAMES.map(parent=>({id:parent,name:sub[parent],parent,source,progression:[]})),tools:[{id:"f",name:"Flauto",key:"flauto",source}],weapons:[]};
const die={Barbaro:12,Bardo:8,Chierico:8,Druido:8,Guerriero:10,Monaco:8,Paladino:10,Ranger:10,Ladro:8,Stregone:6,Warlock:8,Mago:6,Artefice:8};
const same=(actual,expected,context)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(context+": "+JSON.stringify(actual)+" != "+JSON.stringify(expected));};
test("Each ordered pair enforces original and new class prerequisites on all 32 low/threshold ability patterns",()=>{
 let count=0;
 for(const first of CLASS_NAMES)for(const second of CLASS_NAMES){
  if(first===second)continue;
  for(let mask=0;mask<32;mask++){
   const scores=Object.fromEntries(["for","des","int","sag","car"].map((k,i)=>[k,mask&(1<<i)?13:12]));
   const a={...base,...scores,...row(first,1)},expected=[first,second].flatMap(c=>ability[c].filter(group=>!group.some(k=>scores[k]>=13)).map(group=>c+": "+group.map(k=>k.toUpperCase()).join(" o ")+" almeno 13"));
   const option=advancementOption(a,second),ctx=JSON.stringify({first,second,scores});
   same(option.errors,expected,ctx);same(multiclassPrerequisiteErrors({...a,...multiclassComposition(option.rows)}),expected,ctx);count++;
  }
 }
 expect(count).toBe(4992);console.log("entry prerequisite boundary patterns",count);
});
test("Actual new-class patch across all ordered pairs at starting levels 1, 5 and 19 grants only entry training and one actual hit die",()=>{
 let count=0;
 for(const first of CLASS_NAMES)for(const second of CLASS_NAMES){
  if(first===second)continue;
  for(const l of [1,5,19]){
   const a={...base,...row(first,l)},g=entryTrainingOptions(a,second,catalog),training={...(g.needsSkill?{skill:g.skills[0]}:{}),...(g.needsInstrument?{instrument:g.instruments[0]}:{})};
   const option=advancementOption(a,second),p=multiclassLevelUpPatch(a,{name:second,training,...(option.needsSubclass?{subclass:sub[second]}:{})},catalog),after={...a,...p},ctx=JSON.stringify({first,second,l});
   same(p.livelli_classi,[row(first,l),row(second,1)],ctx);
   same([p.livello,p.punti_ferita,p.pf_attuali,p.dadi_vita],[l+1,String(43+die[second]/2),String(33+die[second]/2),l+"d"+die[first]+" + 1d"+die[second]],ctx);
   same(after.competenze_armature,armor[second]??[],ctx);same(after.competenze_armi,weapons[second]??[],ctx);
   same(after.competenze,training.skill?[training.skill]:[],ctx);
   same(after.strumenti,[...(tools[second]??[]),...(training.instrument?[training.instrument]:[])].join(", "),ctx);
   same(p.slot_incantesimi.map(r=>[r.livello,r.totale,r.recupero]),classSlots(after).map(r=>[r.livello,r.totale,r.recupero]),ctx);
   count++;
  }
 }
 expect(count).toBe(468);console.log("actual new-class sheet patches",count);
});
