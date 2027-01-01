import {speechSpellKind,deadSpeechHistory,deadSpeechPlan,elapseDeadSpeech,recordSpeechQuestion} from "./speechSpellRules";
import {activateSpell,activeEffects,nextRound,elapsedActivityPatch,spellCastBlock} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {multiclassComposition} from "./classFeatures";
const dead={id:"dead",type:"spell",name:"Parlare con i Morti",attributes:{livello:3,scuola:"Necromanzia",tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"No",gittata:"3 m"}};
const beast={id:"beast",type:"spell",name:"Parlare con gli Animali",attributes:{livello:1,scuola:"Divinazione",tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"No",gittata:"Personale",rituale:true}};
const catalog={edition:"2014",baseSpells:[dead,beast],baseSpellAccess:[{name:dead.name,spellLevel:3,classes:["cleric","bard"],coreIndexed:true},{name:beast.name,spellLevel:1,classes:["druid","bard"],coreIndexed:true}]};
const base={...multiclassComposition([{classe:"Warlock",livello:9,sottoclasse:"L’Immondo"},{classe:"Guerriero",livello:2}]),livello:11,regolamento:"2014",car:18,for:14,des:14,cos:14,int:12,sag:12,punti_ferita:50,pf_attuali:50,suppliche_conosciute:["whispers-grave","beast-speech"],slot_incantesimi:[{livello:5,totale:2,usati:0,recupero:"breve"}]};
const input={name:"Custode",distance:3,hasMouth:true,undead:false,recentOther:false};
const merge=(a,p)=>({...a,...p}),cast=(a,card,extra={})=>activateSpell(a,card,{catalog,id:card.id+"-"+(a.turno_gioco?.round??1),invocation:true,...extra});
test("Whispers of the Grave actual corpse, five questions, cooldown and no slot use",()=>{
 expect(speechSpellKind(base,dead,{catalog})).toBe("dead");
 expect(spellCastBlock(base,dead,{catalog,invocation:true})).toMatch(/cadavere/i);
 for(const d of [{...input,distance:3.1},{...input,hasMouth:false},{...input,undead:true},{...input,recentOther:true}])expect(()=>cast(base,dead,{deadSpeech:d})).toThrow(/cadavere/);
 let a=merge(base,cast(base,dead,{deadSpeech:input}));expect(a.slot_incantesimi[0].usati).toBe(0);
 expect(deadSpeechHistory(a)).toEqual([{name:"Custode",remaining:144000}]);const id=activeEffects(a)[0].id;
 for(let i=0;i<5;i++)a=merge(a,recordSpeechQuestion(a,id,{question:"Domanda "+i,answer:i?"":"Risposta effettiva"}));
 expect(activeEffects(a)[0].speech_dialogue.questions).toHaveLength(5);expect(()=>recordSpeechQuestion(a,id,{question:"Sesta"})).toThrow(/Limite/);
 a=merge(a,nextRound(a));expect(()=>cast(a,dead,{deadSpeech:input})).toThrow(/già stato bersaglio/);
 a=merge(a,elapsedActivityPatch(a,99));expect(activeEffects(a)).toEqual([]);expect(deadSpeechHistory(a)[0].remaining).toBe(143900);
 expect(()=>cast(a,dead,{deadSpeech:{...input,name:"custode"}})).toThrow(/già stato/);
 a=merge(a,elapseDeadSpeech(a,143900));expect(deadSpeechHistory(a)).toEqual([]);expect(deadSpeechPlan(a,dead,{catalog,deadSpeech:input}).target).toBe("Custode");
});
test("Beast Speech at will creates one self effect, records actual beast dialogue, expires on rest",()=>{
 let a=merge(base,cast(base,beast));expect(activeEffects(a)[0]).toMatchObject({remaining_rounds:100,speech_dialogue:{kind:"beast",questions:[]}});
 expect(()=>recordSpeechQuestion(a,activeEffects(a)[0].id,{target:"Orco",beast:false,question:"Dove?"})).toThrow(/bestia/);
 a=merge(a,recordSpeechQuestion(a,activeEffects(a)[0].id,{target:"Lupo",beast:true,question:"Dove?",answer:"Bosco"}));expect(activeEffects(a)[0].speech_dialogue.questions[0]).toEqual({target:"Lupo",question:"Dove?",answer:"Bosco"});
 a=merge(a,nextRound(a));a=merge(a,cast(a,beast));expect(activeEffects(a)).toHaveLength(1);expect(a.slot_incantesimi[0].usati).toBe(0);expect(merge(a,restGame(a,"breve")).effetti_attivi).toEqual([]);
});
