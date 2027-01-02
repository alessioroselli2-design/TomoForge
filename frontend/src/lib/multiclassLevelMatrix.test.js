import {CLASS_NAMES,multiclassComposition,classSlots,classSpellcasting,gameClassContexts,multiclassPrerequisiteErrors} from "./classFeatures";

// Owner PHB 2014 p.165, Tasha Artificer multiclass rounding, separate Pact
// Magic. This oracle intentionally does not import the implementation tables.
const sourceSlots=["","2","3","42","43","432","433","4331","4332","43331","43332","433321","433321","4333211","4333211","43332111","43332111","43332111","43333111","433332111","433332211"];
// Level 18+ have nine spell levels. Keep leading/trailing columns explicit.
sourceSlots[17]="433321111";
sourceSlots[18]="433331111";
sourceSlots[19]="433332111";
sourceSlots[20]="433332211";
const full=new Set(["Bardo","Chierico","Druido","Stregone","Mago"]);
const halves=new Set(["Paladino","Ranger"]);
const dice={Barbaro:12,Bardo:8,Chierico:8,Druido:8,Guerriero:10,Monaco:8,Paladino:10,Ranger:10,Ladro:8,Stregone:6,Warlock:8,Mago:6,Artefice:8};
const ability={Bardo:"car",Chierico:"sag",Druido:"sag",Stregone:"car",Mago:"int",Paladino:"car",Ranger:"sag",Artefice:"int",Warlock:"car",Guerriero:"int",Ladro:"int"};
const attrs={for:16,des:16,cos:14,int:18,sag:16,car:14,punti_ferita:50,pf_attuali:50};
const mod={int:4,sag:3,car:2};
const subclasses=(name,l)=>l>=3&&name==="Guerriero"?["","Cavaliere Mistico"]:l>=3&&name==="Ladro"?["","Mistificatore Arcano"]:[""];
const isOrdinary=r=>full.has(r.classe)||r.classe==="Artefice"||halves.has(r.classe)&&r.livello>=2||Boolean(r.sottoclasse);
const effective=(r,combined)=>full.has(r.classe)?r.livello:r.classe==="Artefice"?Math.ceil(r.livello/2):halves.has(r.classe)?(combined?Math.floor(r.livello/2):Math.ceil(r.livello/2)):(combined?Math.floor(r.livello/3):Math.ceil(r.livello/3));
const pact=(level)=>[Math.min(5,Math.ceil(level/2)),level===1?1:level<11?2:level<17?3:4];
const same=(actual,expected,context)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(context+": "+JSON.stringify(actual)+" != "+JSON.stringify(expected));};
test("every ordered two-class split at every total level 2–20, plus Eldritch Knight and Arcane Trickster variants, matches independent 2014 tables",()=>{
 let count=0,baseCount=0;
 for(const first of CLASS_NAMES)for(const second of CLASS_NAMES){
  if(first===second)continue;
  for(let l1=1;l1<=19;l1++)for(let l2=1;l1+l2<=20;l2++)for(const sub1 of subclasses(first,l1))for(const sub2 of subclasses(second,l2)){
   const rows=[{classe:first,livello:l1,sottoclasse:sub1},{classe:second,livello:l2,sottoclasse:sub2}],n=l1+l2,context=JSON.stringify(rows);
   const a={...attrs,...multiclassComposition(rows)},pb=2+Math.floor((n-1)/4);
   same([a.classe,a.livello,a.bonus_competenza,a.dadi_vita],[first,n,pb,l1+"d"+dice[first]+" + "+l2+"d"+dice[second]],context);
   same(gameClassContexts(a).map(r=>[r.name,r.level]),[[first,l1],[second,l2]],context);
   same(multiclassPrerequisiteErrors(a),[],context);
   const ordinary=rows.filter(isOrdinary),pactRow=rows.find(r=>r.classe==="Warlock");
   const effectiveTotal=ordinary.reduce((sum,r)=>sum+effective(r,ordinary.length>1),0);
   const expected=[...sourceSlots[effectiveTotal]].map((total,i)=>[i+1,Number(total),0,"lungo"]);
   if(pactRow)expected.push([...pact(pactRow.livello),0,"breve"]);
   same(classSlots(a).map(r=>[r.livello,r.totale,r.usati,r.recupero]),expected,context);
   const expectedCasting=rows.filter(r=>isOrdinary(r)||r===pactRow).map(r=>{
    const level=r===pactRow?pact(r.livello)[0]:sourceSlots[effective(r,false)].length;
    const known=r===pactRow?Math.max(level,r.livello>=17?9:r.livello>=15?8:r.livello>=13?7:r.livello>=11?6:0):level;
    return [r.classe,ability[r.classe],level,known,8+pb+mod[ability[r.classe]],pb+mod[ability[r.classe]]];
   });
   same(classSpellcasting(a).map(r=>[r.name,r.ability,r.maxSpellLevel,r.maxKnownLevel,r.dc,r.attack]),expectedCasting,context);
   count++;if(!sub1&&!sub2)baseCount++;
  }
 }
 expect(baseCount).toBe(29640);
 expect(count).toBeGreaterThan(baseCount);
 console.log("exact level/casting matrix configurations",count);
});

test('every subset of three to thirteen classes at every feasible total level matches independent slot and proficiency tables, including third-caster variants',()=>{
 let count=0;
 for(let mask=1;mask<(1<<CLASS_NAMES.length);mask++){
  const names=CLASS_NAMES.filter((_,i)=>mask&(1<<i));if(names.length<3)continue;
  for(let targetLevel=names.length;targetLevel<=20;targetLevel++)for(let variant=0;variant<2;variant++){
   const ordered=variant?[...names].reverse():names,levels=ordered.map(()=>1);
   for(let j=0;j<targetLevel-ordered.length;j++)levels[(mask+(variant?Math.floor(j/3):j*7)+targetLevel)%ordered.length]++;
   const rows=ordered.map((classe,i)=>({classe,livello:levels[i],sottoclasse:variant&&levels[i]>=3?(classe==='Guerriero'?'Cavaliere Mistico':classe==='Ladro'?'Mistificatore Arcano':''):''}));
   const a={...attrs,...multiclassComposition(rows)},context=JSON.stringify(rows);
   const pb=2+Math.floor((targetLevel-1)/4);
   same([a.classe,a.livello,a.bonus_competenza,a.dadi_vita],[ordered[0],targetLevel,pb,rows.map(r=>r.livello+'d'+dice[r.classe]).join(' + ')],context);
   same(gameClassContexts(a).map(r=>[r.name,r.level]),rows.map(r=>[r.classe,r.livello]),context);
   same(multiclassPrerequisiteErrors(a),[],context);
   const ordinary=rows.filter(isOrdinary),pactRow=rows.find(r=>r.classe==='Warlock');
   const total=ordinary.reduce((sum,r)=>sum+effective(r,ordinary.length>1),0);
   const expected=[...sourceSlots[total]].map((n,i)=>[i+1,Number(n),0,'lungo']);
   if(pactRow)expected.push([...pact(pactRow.livello),0,'breve']);
   same(classSlots(a).map(r=>[r.livello,r.totale,r.usati,r.recupero]),expected,context);
   const expectedCasting=rows.filter(r=>isOrdinary(r)||r===pactRow).map(r=>{
    const level=r===pactRow?pact(r.livello)[0]:sourceSlots[effective(r,false)].length;
    const known=r===pactRow?Math.max(level,r.livello>=17?9:r.livello>=15?8:r.livello>=13?7:r.livello>=11?6:0):level;
    return [r.classe,ability[r.classe],level,known,8+pb+mod[ability[r.classe]],pb+mod[ability[r.classe]]];
   });
   same(classSpellcasting(a).map(r=>[r.name,r.ability,r.maxSpellLevel,r.maxKnownLevel,r.dc,r.attack]),expectedCasting,context);
   count++;
  }
 }
 expect(count).toBe(234042);
 console.log('exact three-to-thirteen class subset configurations across all feasible total levels',count);
},120000);
