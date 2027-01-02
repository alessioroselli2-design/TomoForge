import {deathTouchAttack,reaperPlan,resolveReaper} from "./deathCleric";
import {recordClassAttack} from "./combatActions";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {activateSpell} from "./characterLivingCards";
import {resolveSpellDamage} from "./spellDamageRules";
const a={classe:"Chierico",sottoclasse:"Dominio della Morte",livello:17,regolamento:"2014",for:16,des:12,sag:16,punti_ferita:80,pf_attuali:50,equipaggiamento:["Mazza"],slot_incantesimi:[{livello:1,totale:4,usati:0}],incantesimi:["Infliggi Ferite","Rintocco dei Morti"]};
const spell={id:"i",name:"Infliggi Ferite",type:"spell",attributes:{livello:1,scuola:"Necromanzia",tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",gittata:"Contatto",bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:false,tipi_danno:["necrotico"],attacco_incantesimo:"melee",casting_components_verified:{material:false,materialExempt:true},danno_dadi_verificati:{count:3,sides:10,up:1,fixed:0,mode:"attack"}}};
const cantrip={id:"c",name:"Rintocco dei Morti",type:"spell",attributes:{...spell.attributes,livello:0,gittata:"18 m",attacco_incantesimo:null,richiede_tiro_salvezza:true,danno_dadi_verificati:{count:1,sides:8,up:0,fixed:0,mode:"save",saveSuccess:"none"}}};
const w={id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}},catalog={edition:"2014",classes:[{name:"Chierico",source:{edition:"2014"},progression:[{level:1,label:"Incantesimi"}]}],weapons:[w],baseSpells:[spell,cantrip],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:["cleric"],coreIndexed:true},{name:cantrip.name,spellLevel:0,classes:["cleric"],coreIndexed:true}]};
test("Touch of Death actual melee hit, spend Channel, ignore resistance from level six, never immunity",()=>{
 const b={...a,...recordClassAttack(a,classContext(a),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"critical",target:"other",nearbyEnemy:false})};
 const p=deathTouchAttack(b,{index:0,defense:"resistant"}),f=classFeatures(a).find(r=>r.id==="channel");
 expect(p.turno_gioco.attacks[0].deathTouch.damage).toBe(39);
 expect(deathTouchAttack(b,{index:0,defense:"immune"}).turno_gioco.attacks[0].deathTouch.damage).toBe(0);
 expect(featurePool({...b,...p},f).available).toBe(featurePool(b,f).available-1);expect(()=>deathTouchAttack({...b,...p},{index:0,defense:"normal"})).toThrow();
 const q=activateSpell(a,spell,{id:"touch",catalog,slot:"0",damageOutcome:"hit",damageRolls:{0:1,1:2,2:3},deathTouchSpell:{defense:"resistant"},deathTargetDefense:"resistant"});expect(q.turno_gioco.lastDeathTouch.damage).toBe(39);
});
test("Inescapable Destruction applies to recorded cleric necrotic damage, not immunity",()=>{
 const input={catalog,damageOutcome:"hit",damageRolls:{0:5,1:5,2:5}};
 expect(resolveSpellDamage(a,spell,1,{...input,deathTargetDefense:"resistant"}).total).toBe(15);
 expect(resolveSpellDamage(a,spell,1,{...input,deathTargetDefense:"immune"}).total).toBe(0);
});
test("Reaper verified one-creature necromancy, nearby separate targets, independent attack rolls, single slot",()=>{
 expect(reaperPlan({...a,livello:16},spell,1,{catalog})).toBeNull();
 const t=(name,outcome,rolls)=>({name,outcome,inRange:true,rolls});
 const deathReaper={between:1.5,caster:"cleric",targets:[t("A","hit",{0:3,1:3,2:3}),t("B","miss",{})]};
 const p=activateSpell(a,spell,{id:"reaper",slot:"0",catalog,deathReaper});
 expect(p.slot_incantesimi[0].usati).toBe(1);expect(p.mietitore_gioco.targets).toEqual([{target:"A",outcome:"hit",damage:9},{target:"B",outcome:"miss",damage:0}]);
 expect(()=>resolveReaper(a,spell,1,{catalog,deathReaper:{...deathReaper,between:2}})).toThrow();
 const shared={between:1,caster:"cleric",targets:[t("A","failure"),t("B","success")],rolls:{0:2,1:2,2:2,3:2}};
 expect(resolveReaper(a,cantrip,0,{catalog,deathReaper:shared}).state.targets.map(x=>x.damage)).toEqual([8,0]);
});
