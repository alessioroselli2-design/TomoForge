import {compulsionEffect,compulsionDirection,compulsionMoveSave,compulsionSelfPending} from "./compulsionRules";
import {activateSpell,nextRound,activeEffects} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {multiclassComposition} from "./classFeatures";
import {walkingStatus,recordWalkingMovement} from "./walkingLedger";
const spell={id:"compel",type:"spell",name:"Compulsione",attributes:{livello:4,scuola:"Ammaliamento",tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 minuto",concentrazione:"Sì",gittata:"9 m",tiro_salvezza:"Saggezza"}};
const catalog={edition:"2014",baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:4,classes:["warlock","bard"],coreIndexed:true}]};
const base={...multiclassComposition([{classe:"Warlock",livello:9,sottoclasse:"L’Immondo"},{classe:"Guerriero",livello:2}]),livello:11,regolamento:"2014",car:18,for:14,des:14,cos:14,int:12,sag:12,punti_ferita:60,pf_attuali:60,velocita:"9 m",suppliche_conosciute:["bewitching-whispers"],slot_incantesimi:[{livello:5,totale:2,usati:0,recupero:"breve"}]};
const save=(name,total=12,distance=9,self=false)=>({name,total,distance,self,visible:true,immune:false,legendaryResistance:false});
const start={targets:[save("Orco"),save("Goblin",16),save("Ombra",10)]};
const m=(a,p)=>({...a,...p}),cast=(a,id="compel",input=start)=>activateSpell(a,spell,{catalog,id,invocation:true,compulsionStart:input});
const move=(a,target,total,extra={})=>m(a,compulsionMoveSave(a,"compel",{target,confirmTurn:true,serial:compulsionEffect(a).compulsion.serial,moved:3,available:3,hazard:false,total,immune:false,legendaryResistance:false,...extra}));
test("Bewitching Whispers real selected targets and charm immunity, pact slot and bonus direction, independent move/save",()=>{
 expect(()=>cast(base,"bad",{targets:[save("Orco",10,9.1)]})).toThrow(/gittata/);
 let a=m(base,cast(base));expect(a.slot_incantesimi[0].usati).toBe(1);expect(compulsionEffect(a).compulsion.targets.map(r=>r.name)).toEqual(["Orco","Ombra"]);
 expect(()=>move(a,"Orco",16)).toThrow();expect(()=>compulsionDirection(a,"compel",{direction:"Su",horizontal:false})).toThrow();
 a=m(a,compulsionDirection(a,"compel",{direction:"Nord",horizontal:true}));expect(a.turno_gioco.bonus).toBe(true);
 expect(()=>compulsionDirection(a,"compel",{direction:"Est",horizontal:true})).toThrow();
 expect(()=>move(a,"Orco",16,{moved:1,available:3,hazard:false})).toThrow(/movimento/);
 a=move(a,"Orco",16,{moved:1,available:3,hazard:true});expect(compulsionEffect(a).compulsion.targets.map(r=>r.name)).toEqual(["Ombra"]);
 a=move(a,"Ombra",10);expect(()=>move(a,"Ombra",10)).toThrow();a=m(a,nextRound(a));a=m(a,compulsionDirection(a,"compel",{direction:"Est",horizontal:true}));a=move(a,"Ombra",16);expect(activeEffects(a)).toHaveLength(0);expect(a.slot_incantesimi[0].usati).toBe(1);
 expect(()=>cast(m(a,restGame(a,"breve")),"short")).toThrow();expect(()=>cast(m(a,restGame(a,"lungo")),"long")).not.toThrow();
});
test("A self-chosen creature follows direction only on its next turn and actual movement is deducted, action remains free",()=>{
 let a=m(base,cast(base,"compel",{targets:[save("Te stesso",10,0,true)]}));a=m(a,compulsionDirection(a,"compel",{direction:"Nord",horizontal:true}));expect(compulsionSelfPending(a)).toBe(false);expect(()=>move(a,"Te stesso",10)).toThrow();
 a=m(a,nextRound(a));expect(compulsionSelfPending(a)).toBe(true);expect(()=>recordWalkingMovement(a,{distance:3,terrain:"normal"})).toThrow(/Compulsione/);expect(()=>nextRound(a)).toThrow(/Compulsione/);
 a=move(a,"Te stesso",16,{moved:6,available:6});expect(compulsionSelfPending(a)).toBe(false);expect(a.turno_gioco.action).toBe(false);expect(walkingStatus(a).remaining).toBe(3);
});

test('Ordinary Compulsion from Bard uses ordinary slot or Pact slot without invocation and actual Bard DC',()=>{
 const a={...base,...multiclassComposition([{classe:'Bardo',livello:7},{classe:'Warlock',livello:7,sottoclasse:'L’Immondo'}]),livello:14,car:18,suppliche_conosciute:['bewitching-whispers'],incantesimi:[{nome:spell.name,classe_incantatrice:'bard',livello_incantesimo:4}],slot_incantesimi:[{livello:4,totale:2,usati:0,recupero:'lungo'},{livello:4,totale:2,usati:0,recupero:'breve',origine:'tf:pact'}]};
 const c={...catalog,baseSpellAccess:[{name:spell.name,spellLevel:4,classes:['bard'],coreIndexed:true}]};
 const o={catalog:c,id:'ordinary-compulsion',compulsionStart:{targets:[save('Orco',16)]}};
 const p=activateSpell(a,spell,{...o,slot:0});expect(p.effetti_attivi[0].compulsion).toMatchObject({dc:17,slotLevel:4,caster:'bard'});
 expect(p.slot_incantesimi.map(r=>r.usati)).toEqual([1,0]);expect(p.suppliche_gioco).toBeUndefined();
 expect(activateSpell(a,spell,{...o,slot:1}).slot_incantesimi.map(r=>r.usati)).toEqual([0,1]);
 expect(()=>activateSpell(a,spell,{...o,compulsionCaster:'warlock'})).toThrow(/classe effettiva/);
 const inv=activateSpell(a,spell,{...o,invocation:true});expect(inv.slot_incantesimi.map(r=>r.usati)).toEqual([0,1]);expect(inv.suppliche_gioco.used).toEqual(['bewitching-whispers']);
});
