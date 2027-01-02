import {mentalFeatOptions,mentalFeatFixed,mentalFeatSpellPlan,mentalFeatScores,configureMentalFeat,mentalFeatUnconfigured,telekineticPush,telepathicSpeech} from "./mentalFeats";
import {abilityAdvancePatch,verifiedAdvanceFeats} from "./abilityAdvance";
import {activateSpell,knownSpell,grantedFreeSpell,spellCastBlock} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Guerriero",livello:5,regolamento:"2014",for:16,des:16,cos:14,int:13,sag:15,car:13,punti_ferita:40,pf_attuali:30,bonus_competenza:"+3"};
const base={livello:6,punti_ferita:"48",pf_attuali:"38",bonus_competenza:3};
const source={edition:"2014"},spell=(id,name,livello,scuola,durata="Istantanea")=>({id,name,type:"spell",source,attributes:{livello,scuola,tempo_lancio:"1 azione",durata,concentrazione:"No"}});
const mist=spell("mist","Passo Velato",2,"Evocazione"),invisibility=spell("inv","Invisibilità",2,"Illusione","1 ora"),command=spell("cmd","Comando",1,"Ammaliamento","1 round"),disguise=spell("dis","Camuffare Se Stesso",1,"Illusione","1 ora"),burn=spell("burn","Mani Brucianti",1,"Invocazione"),hand=spell("hand","Mano Magica",0,"Evocazione","1 minuto"),thought=spell("thought","Individuazione dei Pensieri",2,"Divinazione","1 minuto");
const feats=["Contaminazione Fatata","Contaminazione Ombrosa","Telecinesi","Telepatia"].map((name,i)=>({name,id:"f"+i,source}));
const catalog={edition:"2014",feats,baseSpells:[mist,invisibility,command,disguise,burn,hand,thought]};
const advance=(feat,ability,featSpell)=>({...a,...abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat,ability,featSpell}})});
test("Fey and Shadow Touched positive source grants only correct first-level schools and mental ability",()=>{
 expect(verifiedAdvanceFeats(a,catalog)).toHaveLength(4);
 expect(mentalFeatOptions(feats[0].name,catalog).map(r=>r.id)).toEqual(["cmd"]);
 expect(mentalFeatOptions(feats[1].name,catalog).map(r=>r.id)).toEqual(["dis"]);
 expect(mentalFeatFixed("Contaminazione Fatata",catalog).id).toBe("mist");
 expect(()=>advance("f0","sag","burn")).toThrow();expect(()=>advance("f1","for","dis")).toThrow();
 const b=advance("f0","sag","cmd");expect(b.sag).toBe("16");expect(b.talenti[0].incantesimo_talento.name).toBe("Comando");
 expect(mentalFeatScores(b,"fey-touched")).toMatchObject({ability:"sag",dc:14,attack:6});
});
test("Actual independent free casts and slot casts, one of each spell per long rest even noncaster",()=>{
 const b=advance("f0","sag","cmd"),o={catalog,slot:"free",specialCast:true,freeFeature:"feat-fey-touched-fixed",id:"m"};
 expect(knownSpell(b,mist,{catalog})).toBe(true);expect(grantedFreeSpell(b,mist,{catalog}).available).toBe(1);
 const c={...b,...activateSpell(b,mist,o)};
 expect(mentalFeatSpellPlan(c,mist,{catalog}).available).toBe(0);
 expect(mentalFeatSpellPlan(c,command,{catalog}).available).toBe(1);
 expect(spellCastBlock(c,mist,o)).toMatch(/esauriti/);
 const d={...c,...restGame(c,"lungo")};expect(mentalFeatSpellPlan(d,mist,{catalog}).available).toBe(1);
 const multiclass={...b,classe:"Guerriero",livello:6,livelli_classi:[{classe:"Guerriero",livello:4},{classe:"Druido",livello:2}],slot_incantesimi:[{livello:1,totale:3,usati:0}]};
 expect(spellCastBlock(multiclass,command,{catalog,slot:"0"})).toBe("");
 expect(activateSpell(multiclass,command,{catalog,slot:"0",id:"cmd"}).slot_incantesimi[0].usati).toBe(1);
});
test("Legacy configuration records choices without incrementing scores a second time",()=>{
 const old={...a,talenti:"Contaminazione Fatata,Robusto"};expect(mentalFeatUnconfigured(old)).toHaveLength(1);
 const p=configureMentalFeat(old,{index:0,ability:"sag",spell:"cmd"},catalog);expect(p.sag).toBeUndefined();expect(p.talenti[0]).toMatchObject({nome:"Contaminazione Fatata",caratteristica:"sag"});
 expect(mentalFeatUnconfigured({...old,...p})).toHaveLength(0);
});
test("Telekinetic actual bonus action STR save or willing push, telepathic known language and independent thought spell",()=>{
 const b=advance("f2","int");expect(b.int).toBe("14");expect(knownSpell(b,hand,{catalog})).toBe(true);
 const c={...b,...telekineticPush(b,{target:"A",distance:9,visible:true,willing:false,save:12,direction:"away"})};
 expect(c.turno_gioco.bonus).toBe(true);expect(c.telecinesi_gioco).toMatchObject({moved:true,distance:1.5,dc:13});
 expect(()=>telekineticPush(c,{target:"A",distance:9,visible:true,willing:true,direction:"away"})).toThrow();
 const d=advance("f3","car");expect(telepathicSpeech(d,{target:"A",distance:18,visible:true,sharedLanguage:true,language:"Comune"}).telepatia_gioco.target).toBe("A");
 expect(grantedFreeSpell(d,thought,{catalog}).available).toBe(1);
});

test("Feat casting source is independent of class spell lists and uses the selected ability when both known",()=>{
 const b=advance("f0","sag","cmd"),sheet={...b,classe:"Bardo",livello:6,car:18,slot_incantesimi:[{livello:1,totale:4,usati:0}],incantesimi:[{nome:"Comando",classe_incantatrice:"bard",livello_incantesimo:1}]};
 const withList={...catalog,baseSpellAccess:[{name:"Comando",spellLevel:1,classes:["bard"],coreIndexed:true}]};
 const {spellClassCandidates}=require("./classFeatures");
 const rows=spellClassCandidates(sheet,command,1,{catalog:withList});
 expect(rows.map(r=>[r.id,r.dc])).toEqual([["bard",15],["feat-fey-touched",14]]);
 expect(spellCastBlock(sheet,command,{catalog:withList,slot:"0"})).toMatch(/fonte effettiva/);
 expect(spellCastBlock(sheet,command,{catalog:withList,slot:"0",mentalCastSource:"bard"})).toBe("");
 expect(spellClassCandidates(sheet,command,1,{catalog:withList,specialCast:true,freeFeature:"feat-fey-touched-choice"}).map(r=>r.id)).toEqual(["feat-fey-touched"]);
 const notLearned={...sheet,incantesimi:[]};
 expect(spellClassCandidates(notLearned,command,1,{catalog:withList}).map(r=>r.id)).toEqual(["feat-fey-touched"]);
 expect(spellClassCandidates(notLearned,command,1,{catalog:withList,learning:true}).map(r=>r.id)).toEqual(["bard"]);
});
