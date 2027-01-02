import {sandboxCharacter,sandboxMultiCharacter} from "./classSandbox";
import {splitEnchantmentPlan,resolveSplitEnchantment,splitEnchantmentState} from "./enchantmentSpells";
import {activateSpell} from "./characterLivingCards";
const charm={id:"charm",type:"spell",name:"Charme su Persone",attributes:{livello:1,scuola:"Ammaliamento",tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"No",gittata:"9 m",classi:"Mago",bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:true,richiede_tiro_salvezza:true,tiro_salvezza:"Saggezza"}};
const whispers={...charm,id:"whispers",name:"Sussurri Dissonanti",attributes:{...charm.attributes,livello:1,durata:"Istantanea",gittata:"18 m",classi:"Bardo",bersagli_aumento_slot:false,danno_dadi_verificati:{count:3,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
const catalog={edition:"2014",baseSpells:[charm,whispers]};
const opts={catalog,id:"cast"};
const targets=[{name:"A",inRange:true,type:"humanoid",outcome:"failure"},{name:"B",inRange:true,type:"humanoid",outcome:"success"}];
test("Split Enchantment unlocks at actual Wizard10, only positively verified single creature non-self spell at actual slot",()=>{
 const a={...sandboxCharacter("Mago",10,"Scuola di Ammaliamento"),incantesimi:[charm.name]};
 expect(splitEnchantmentPlan(a,charm,1,opts)).toMatchObject({type:"humanoid",level:1,slotLevel:1});
 expect(splitEnchantmentPlan(a,charm,2,opts)).toBeNull();
 expect(splitEnchantmentPlan({...a,livello:9},charm,1,opts)).toBeNull();
 expect(splitEnchantmentPlan(a,charm,1,{catalog:{edition:"2014",baseSpells:[]}})).toBeNull();
 const p=activateSpell(a,charm,{...opts,slot:0,splitEnchantment:{targets}});
 expect(p.slot_incantesimi[0].usati).toBe(1);
 expect(p.turno_gioco.action).toBe(true);
 expect(splitEnchantmentState({...a,...p})).toMatchObject({name:charm.name,caster:"wizard",dc:15,targets:[{name:"A",outcome:"failure",damage:null},{name:"B",outcome:"success",damage:null}]});
 expect(()=>activateSpell(a,charm,{...opts,slot:0,splitEnchantment:{targets:[targets[0],{...targets[1],type:"beast"}]}})).toThrow(/creature distinte e valide/);
 expect(()=>activateSpell(a,charm,{...opts,slot:0,splitEnchantment:{targets:[targets[0],{...targets[1],name:"A"}]}})).toThrow(/creature distinte/);
 expect(()=>resolveSplitEnchantment(a,charm,1,{...opts,metamagic:"twinned",splitEnchantment:{targets}})).toThrow(/duplicare/);
});
test("multiclass actual Bard spell: shared damage dice, each target's actual save, slot once and Bard DC",()=>{
 const a={...sandboxMultiCharacter([{classe:"Mago",livello:10,sottoclasse:"Scuola di Ammaliamento"},{classe:"Bardo",livello:3}]),car:18,incantesimi:[{nome:whispers.name,classe_incantatrice:"bard",livello_incantesimo:1}]};
 const p=activateSpell(a,whispers,{...opts,slot:1,splitEnchantment:{targets,rolls:{0:6,1:5,2:4,3:2}}});
 expect(p.slot_incantesimi[1].usati).toBe(1);expect(p.turno_gioco.action).toBe(true);expect(p.turno_gioco.lastSpellDamage).toBeUndefined();
 expect(p.ammaliamento_condiviso_gioco).toMatchObject({caster:"bard",dc:17,slotLevel:2,targets:[{name:"A",damage:17},{name:"B",damage:8}]});
 expect(()=>activateSpell(a,whispers,{...opts,slot:1,splitEnchantment:{targets,rolls:{0:6}}})).toThrow(/risultati/);
});
