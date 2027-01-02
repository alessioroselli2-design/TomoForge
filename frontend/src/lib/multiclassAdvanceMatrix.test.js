import {advancementOption,multiclassLevelUpPatch} from "./multiclassLevelUp";
import {classSlots,multiclassComposition,CLASS_NAMES,gameClassContexts} from "./classFeatures";
const source={edition:"2014",title:"Manuale"};
// One valid non-third-caster subclass for each class. The test verifies
// class progression, not subclass-specific choices already covered elsewhere.
const sub={Barbaro:"Cammino del Berserker",Bardo:"Collegio del Valore",Chierico:"Dominio della Vita",Druido:"Circolo della Terra",Guerriero:"Campione",Monaco:"Via della Mano Aperta",Paladino:"Giuramento di Dedizione",Ranger:"Cacciatore",Ladro:"Furfante",Stregone:"Magia Selvaggia",Warlock:"L'Immondo",Mago:"Scuola di Invocazione",Artefice:"Alchimista"};
const die={Barbaro:12,Bardo:8,Chierico:8,Druido:8,Guerriero:10,Monaco:8,Paladino:10,Ranger:10,Ladro:8,Stregone:6,Warlock:8,Mago:6,Artefice:8};
const unlock={Chierico:1,Stregone:1,Warlock:1,Druido:2,Mago:2};
const asi=(clazz,l)=>[4,8,12,16,19,...(clazz==="Guerriero"?[6,14]:clazz==="Ladro"?[10]:[])].includes(l);
const catalog={edition:"2014",classes:CLASS_NAMES.map(name=>({name,source,progression:[]})),subclasses:CLASS_NAMES.map(parent=>({id:parent,name:sub[parent],parent,source,progression:[]})),weapons:[]};
const base={for:16,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:"40",pf_attuali:"30"};
const row=(classe,livello)=>({classe,livello,sottoclasse:livello>=(unlock[classe]??3)?sub[classe]:""});
const same=(actual,expected,context)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(context+": "+JSON.stringify(actual)+" != "+JSON.stringify(expected));};
test("every ordered class pair, every feasible selected class level with level-one partner, advances the actual selected class and preserves existing expenditure",()=>{
 let count=0;
 for(const chosen of CLASS_NAMES)for(const other of CLASS_NAMES){
  if(chosen===other)continue;
  for(let l=1;l<=18;l++)for(const order of [0,1]){
   const rows=order?[row(other,1),row(chosen,l)]:[row(chosen,l),row(other,1)];
   const a0={...base,...multiclassComposition(rows)},a={...a0,slot_incantesimi:classSlots(a0).map(r=>({...r,usati:1}))};
   const next= l+1,total=l+2,context=JSON.stringify({rows,chosen});
   const opt=advancementOption(a,chosen);
   same([opt.name,opt.level,opt.newClass,opt.die,opt.needsSubclass],[chosen,next,false,die[chosen],next===(unlock[chosen]??3)],context);
   const p=multiclassLevelUpPatch(a,{name:chosen,...(opt.needsSubclass?{subclass:sub[chosen]}:{}),...(asi(chosen,next)?{asi:{mode:"scores",first:"for",second:"for"}}:{})},catalog);
   const after={...a,...p},expected=rows.map(r=>r.classe===chosen?row(chosen,next):r),gain=die[chosen]/2+3;
   same(p.livelli_classi,expected,context);same([p.livello,p.bonus_competenza,p.punti_ferita,p.pf_attuali,p.dadi_vita],[total,2+Math.floor((total-1)/4),String(40+gain),String(30+gain),expected.map(r=>r.livello+"d"+die[r.classe]).join(" + ")],context);
   same(gameClassContexts(after).map(r=>[r.name,r.level]),expected.map(r=>[r.classe,r.livello]),context);
   const slots=classSlots(after);
   same(p.slot_incantesimi.map(r=>[r.livello,r.totale,r.recupero]),slots.map(r=>[r.livello,r.totale,r.recupero]),context);
   for(const r of p.slot_incantesimi){
    const existed=a.slot_incantesimi.some(x=>x.recupero===r.recupero&&(r.recupero==="breve"||x.livello===r.livello));
    same(r.usati,existed?1:0,context+" spent slot");
   }
   count++;
  }
 }
 expect(count).toBe(5616);console.log("actual selected class level-up configurations",count);
},120000);
test("each possible new class entry at each starting level 1–19 is eligible for verified scores, preserves the original class and stops at 20",()=>{
 let count=0;
 for(const first of CLASS_NAMES)for(const second of CLASS_NAMES){
  if(first===second)continue;
  for(let l=1;l<=19;l++){
   const a={...base,...row(first,l),regolamento:"2014"},p=advancementOption(a,second),context=JSON.stringify({first,second,l});
   same([p.name,p.level,p.newClass,p.die,p.needsSubclass,p.errors],[second,1,true,die[second],(unlock[second]??3)===1,[]],context);
   same(p.rows,[row(first,l),{classe:second,livello:1,sottoclasse:""}],context);count++;
  }
  expect(advancementOption({...base,...row(first,20),regolamento:"2014"},second)).toBeNull();
 }
 expect(count).toBe(2964);console.log("new class entry configurations",count);
});
