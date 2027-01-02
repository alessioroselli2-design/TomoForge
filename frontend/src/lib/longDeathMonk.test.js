import {longDeathInfo,longDeathState,longDeathDrop,hourOfReaping,touchOfLongDeath} from "./longDeathMonk";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {recordClassAttack,attackLedger} from "./combatActions";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {resolveDamageEvent} from "./advancedClassRules";
import {turnState} from "./turnActions";
const a={classe:"Monaco",sottoclasse:"Via della Lunga Morte",regolamento:"2014",livello:17,sag:16,des:16,cos:14,for:10,int:10,car:10,punti_ferita:100,pf_attuali:95,pf_temporanei:0};
const src={title:"Manuale",edition:"2014"},catalog={edition:"2014",classes:[{name:"Monaco",source:src,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[]},m=(a,p)=>({...a,...p});
test("Touch of Death class level and WIS, real attack from within 1.5m, no stacking",()=>{
 const multi={...a,livello:7,livelli_classi:[{classe:"Monaco",livello:3,sottoclasse:a.sottoclasse},{classe:"Guerriero",livello:4,sottoclasse:""}]};
 expect(longDeathInfo(multi)).toMatchObject({level:3,temporary:6,dc:14});
 const base={weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,targetDropped:true,longDeathDrop:{target:"Orco",distance:1.5}};
 let x=m(a,recordClassAttack(a,classContext(a),catalog,base));expect(x.pf_temporanei).toBe("20");expect(attackLedger(x)[0].longDeathDrop).toMatchObject({temporary:20,target:"Orco"});
 expect(()=>recordClassAttack(x,classContext(x),catalog,base)).toThrow(/scegli/);
 const y=m(x,recordClassAttack(x,classContext(x),catalog,{...base,longDeathDrop:{target:"Goblin",distance:1.5,choice:"keep"}}));expect(y.pf_temporanei).toBe("20");expect(longDeathState(y).lastDrop.kept).toBe(true);
 expect(()=>longDeathDrop(x,{target:"Orco",distance:1.5,dropped:true,selfDamage:true,eventId:"attack:1:0",choice:"replace"})).toThrow();
});
test("Hour of Reaping all actual creatures, including allies, immune or save, ends next turn",()=>{
 const input={allIncluded:true,creatures:[{target:"Orco",distance:9,canSee:true,saveTotal:12},{target:"Alleato",distance:3,canSee:true,saveTotal:14},{target:"Costrutto",distance:5,canSee:true,immune:true}]};
 let x=m(a,hourOfReaping(a,input));expect(turnState(x).action).toBe(true);expect(longDeathState(x).fear.map(r=>r.target)).toEqual(["Orco","Alleato"]);expect(longDeathState(x).lastHour[2].immune).toBe(true);
 expect(()=>hourOfReaping(a,{...input,allIncluded:false})).toThrow();x=m(x,nextRound(x));expect(longDeathState(x).fear).toHaveLength(2);expect(longDeathState(m(x,nextRound(x))).fear).toEqual([]);
});
test("Touch of Long Death actual Ki and 2d10 per Ki, Constitution save half, mastery existing",()=>{
 let x=m(a,touchOfLongDeath(a,{target:"Orco",distance:1.5,touched:true,ki:2,saveTotal:18,rolls:[5,6,7,3]}));expect(longDeathState(x).lastTouch).toMatchObject({ki:2,dice:4,damage:10,success:true,type:"necrotico"});expect(turnState(x).action).toBe(true);
 expect(featurePool(x,classFeatures(x).find(f=>f.id==="ki")).available).toBe(15);
 expect(()=>touchOfLongDeath(a,{target:"Orco",distance:1.5,touched:true,ki:2,saveTotal:18,rolls:[5,6]})).toThrow();
 x={...x,pf_attuali:"2"};x=m(x,resolveDamageEvent(x,{amount:3,kind:"other",type:"Fuoco",survivalChoice:"mastery-of-death"}).patch);expect(x.pf_attuali).toBe("1");expect(featurePool(x,classFeatures(x).find(f=>f.id==="ki")).available).toBe(14);
 expect(featurePool(m(x,restGame(x,"breve")),classFeatures(x).find(f=>f.id==="ki")).available).toBe(17);
});


test("Long Death uses live equipped Wisdom for actual multiclass drop, save DC and necrotic damage after save",()=>{
 const {multiclassComposition,gameClassContexts}=require('./classFeatures');
 const hero={...a,...multiclassComposition([{classe:'Monaco',livello:17,sottoclasse:'Via della Lunga Morte'},{classe:'Guerriero',livello:2}])};const dynamic={enabled:true,hasActive:true,status:'ready',scores:{sag:22}};
 expect(longDeathInfo(hero,[],dynamic)).toMatchObject({level:17,temporary:23,dc:20});expect(longDeathInfo(hero,[],{...dynamic,status:'loading'})).toBeNull();
 const event={weaponId:'unarmed',mode:'melee',roll:'normal',outcome:'hit',target:'other',nearbyEnemy:false,targetCreature:true,targetDropped:true,longDeathDrop:{target:'Orco',distance:1.5}};
 const dropped=m(hero,recordClassAttack(hero,gameClassContexts(hero)[0],catalog,event,dynamic));expect(dropped.pf_temporanei).toBe('23');expect(longDeathState(dropped).lastDrop.amount).toBe(23);expect(()=>recordClassAttack(hero,gameClassContexts(hero)[0],catalog,event,{...dynamic,status:'loading'})).toThrow();
 const hour={allIncluded:true,creatures:[{target:'Alleato',distance:9,canSee:true,saveTotal:19},{target:'Orco',distance:3,canSee:true,saveTotal:20}]};const scared=m(hero,hourOfReaping(hero,hour,[],dynamic));expect(longDeathState(scared).fear.map(r=>r.target)).toEqual(['Alleato']);
 const touch={target:'Orco',distance:1.5,touched:true,ki:2,saveTotal:20,rolls:[5,6,7,3]};for(const [defense,damage] of [['normal',10],['resistant',5],['immune',0],['vulnerable',20]]){const b=m(hero,touchOfLongDeath(hero,{...touch,defense},[],dynamic));expect(longDeathState(b).lastTouch).toMatchObject({dc:20,raw:21,afterSave:10,defense,damage});expect(featurePool(b,classFeatures(b).find(f=>f.id==='ki')).available).toBe(15);}
 expect(()=>touchOfLongDeath(hero,{...touch,defense:'invalid'},[],dynamic)).toThrow();expect(()=>touchOfLongDeath(hero,touch,[],{...dynamic,status:'loading'})).toThrow();
});
