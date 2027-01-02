import {orderDemand,orderDemandDamage,orderState,orderWrath} from "./orderCleric";
import {activateSpell,nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {recordClassAttack} from "./combatActions";
import {clericDivineStrike} from "./clericDomainRules";
import {classContext} from "./classFeatures";
const a={classe:"Chierico",sottoclasse:"Dominio dell'Ordine",livello:17,regolamento:"2014",for:16,des:12,sag:16,punti_ferita:80,pf_attuali:50,equipaggiamento:["Mazza"],slot_incantesimi:[{livello:1,totale:4,usati:0}],incantesimi:["Benedizione"]};
const spell={id:"b",name:"Benedizione",type:"spell",attributes:{livello:1,scuola:"Ammaliamento",tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì"}};
const w={id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}},catalog={edition:"2014",classes:[{name:"Chierico",source:{edition:"2014"},progression:[{level:1,label:"Incantesimi"}]}],weapons:[w],baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:["cleric"],coreIndexed:true}]};
test("Order law spends a real slot and wisdom use, bonus instead of action, Voice names actual ally and enemy",()=>{
 const voice={ally:"Amico",enemy:"Orco",allyTargeted:true,visible:true,reactionReady:true,outcome:"hit"};
 const p=activateSpell(a,spell,{id:"cast",catalog,slot:"0",orderLaw:true,orderVoice:voice});
 expect(p.turno_gioco).toMatchObject({bonus:true,action:false});expect(p.slot_incantesimi[0].usati).toBe(1);expect(p.ordine_gioco).toMatchObject({lawUsed:1,lastVoice:{ally:"Amico",enemy:"Orco",outcome:"hit"}});
 expect(()=>activateSpell(a,spell,{id:"bad",catalog,slot:"0",orderVoice:{...voice,visible:false}})).toThrow();
 expect(orderState({...a,...p,...restGame({...a,...p},"lungo")}).lawUsed).toBe(0);
});
test("Order Demand actual saves and drop; expires at end next turn or when hit",()=>{
 const e={targets:[{name:"A",distance:9,sees:true,hears:false,immune:false,save:12,drop:true},{name:"B",distance:5,sees:false,hears:true,immune:false,save:20,drop:true}]};
 const p=orderDemand(a,e),b={...a,...p};expect(p.ordine_gioco.lastDemand).toMatchObject({dc:17,results:[{target:"A",success:false,drop:true},{target:"B",success:true,drop:false}]});
 expect(orderDemandDamage(b,"A").ordine_gioco.charmed).toHaveLength(0);
 const c={...b,...nextRound(b)};expect(orderState(c).charmed).toHaveLength(1);expect(orderState({...c,...nextRound(c)}).charmed).toHaveLength(0);
});
test("Order's Wrath requires a real Divine Strike target and subsequent ally hit",()=>{
 const b={...a,...recordClassAttack(a,classContext(a),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false})};
 const c={...b,...clericDivineStrike(b,{index:0,type:"psichico",rolls:[1,2],orderTarget:"Orco"})};
 const e={ally:"Amico",target:"Orco",hit:true,rolls:[7,8]},p=orderWrath(c,e);expect(p.turno_gioco.orderWrath.damage).toBe(15);
 expect(()=>orderWrath({...c,...p},e)).toThrow();expect(()=>orderWrath({...c,...nextRound(c)},e)).toThrow();expect(()=>orderWrath(c,{...e,target:"Altro"})).toThrow();
});
