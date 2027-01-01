import {lunarContext,lunarRows,lunarState,lunarPool,chooseLunarPhase,lunarLight,lunarPhenomenon,lunarInvisible,lunarResistances} from "./lunarSorcery";
import {knownSpell,grantedFreeSpell,activateSpell,nextRound,spellCastBlock} from "./characterLivingCards";
import {spellClassCandidates} from "./classFeatures";
import {learnMetamagic,resolveDamageEvent} from "./advancedClassRules";
import {checkRollMode} from "./checkRules";
import {restGame} from "./characterPlay";
const a={classe:"Stregone",sottoclasse:"Stregoneria Lunare",livello:18,regolamento:"2014",car:18,for:12,des:14,cos:14,sag:12,int:12,punti_ferita:80,pf_attuali:50,slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
const spell=(name,livello,scuola)=>({id:name,name,type:"spell",attributes:{livello,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Stregone"],scuola}});
const shield=spell("Scudo",1,"Abiurazione"),ray=spell("Raggio di Infermità",1,"Necromanzia"),spray=spell("Spruzzo Colorato",1,"Illusione"),sacred={...spell("Fiamma Sacra",0,"Invocazione"),attributes:{...spell("Fiamma Sacra",0,"Invocazione").attributes,gittata:"18 m",tiro_salvezza:"Destrezza",danno_dadi_verificati:{count:1,sides:8,up:0,fixed:0,mode:"save"}}};
const cards=[shield,ray,spray,sacred],catalog={edition:"2014",baseSpells:cards,baseSpellAccess:[],spellAccess:cards.map(c=>({id:c.id,name:c.name,parent:"Stregone",subclass:"Stregoneria Lunare",spellLevel:c.attributes.livello,classLevel:1,mode:"prepared",originBonus:true,source:{title:"Dragonlance",edition:"2014",verification:"owner_rule_visual_20261231"}}))};
const m=(a,p)=>({...a,...p}),round=a=>m(a,nextRound(a));
test("all lunar spells known regardless of phase and actual free cast consumes only that phase pool",()=>{
 expect(lunarContext(a).level).toBe(18);expect(lunarRows(a,catalog)).toHaveLength(4);expect(knownSpell(a,sacred,{catalog})).toBe(true);
 expect(spellClassCandidates(a,ray,1,{catalog}).map(c=>c.id)).toEqual(["sorcerer"]);
 let b=m(a,chooseLunarPhase(a,"new"));expect(grantedFreeSpell(b,ray,{catalog}).available).toBe(1);expect(grantedFreeSpell(b,shield,{catalog})).toBeNull();
 b=m(b,activateSpell(b,ray,{catalog,id:"ray",slot:"free",specialCast:true,freeFeature:"lunar-free-new"}));expect(lunarPool(b,"lunar-free-new").pool.available).toBe(0);expect(b.slot_incantesimi[0].usati).toBe(0);expect(()=>activateSpell(round(b),ray,{catalog,id:"ray2",slot:"free",specialCast:true,freeFeature:"lunar-free-new"})).toThrow();
 b=m(round(b),chooseLunarPhase(round(b),"full"));expect(lunarPool(b,"sorcery").pool.available).toBe(17);
 expect(lunarState(m(b,restGame(b,"lungo"))).phase).toBe("");
});
test("metamagic lunar boon reduces actual resource cost only for matching school, long rest uses",()=>{
 let b=m(a,chooseLunarPhase(a,"new"));b=m(b,learnMetamagic(b,"subtle"));
 b=m(b,activateSpell(b,ray,{catalog,id:"ray",metamagic:"subtle",lunarBoonUses:1,slot:0}));
 expect(lunarPool(b,"sorcery").pool.available).toBe(18);expect(lunarPool(b,"lunar-boon").pool.available).toBe(5);expect(b.slot_incantesimi[0].usati).toBe(1);
 expect(()=>activateSpell(round(b),shield,{catalog,id:"shield",metamagic:"subtle",lunarBoonUses:1,slot:0})).toThrow();
});
test("full and new check advantage, crescent resistance, phenomena actual rolls and phase cost",()=>{
 let b=m(a,chooseLunarPhase(a,"full"));b=m(b,lunarLight(b,true));expect(checkRollMode(b,{kind:"skill",skill:"Percezione"}).mode).toBe("advantage");
 b=round(b);b=m(b,lunarPhenomenon(b,{phase:"new",targets:[{name:"Orco",distance:3,inArea:true,d1:3,modifier:0}],rolls:[5,6,7]}));expect(lunarState(b).last.targets[0]).toMatchObject({damage:18,success:false});expect(lunarInvisible(b)).toBe(true);expect(lunarPool(b,"sorcery").pool.available).toBe(17);
 expect(checkRollMode(b,{kind:"skill",skill:"Furtività"}).mode).toBe("advantage");
 b=round(b);b=m(b,lunarPhenomenon(b,{phase:"crescent",teleportDistance:15,visible:true,unoccupied:true}));expect(lunarResistances(b)).toContain("contundente");expect(resolveDamageEvent(b,{amount:9,type:"Fuoco"}).damage).toBe(4);
 b=round(b);expect(lunarResistances(b)).toEqual(["necrotico","radioso"]);
});
test("Moon Fire uses the real cast action, two Dex saves, shared cantrip dice; invalid distance rejected",()=>{
 const target={name:"Orco",distance:6,inArea:true,d1:4,modifier:0},moonFire={targets:[target,{...target,name:"Drago",d1:20}],separation:1.5,rolls:[3,4,5,6]};
 const b=m(a,activateSpell(a,sacred,{catalog,id:"moonfire",moonFire}));
 expect(b.turno_gioco.action).toBe(true);expect(b.turno_gioco.lastMoonFire.targets.map(r=>r.damage)).toEqual([18,0]);
 expect(spellCastBlock(a,sacred,{catalog,moonFire:{...moonFire,separation:3}})).toMatch(/Fuoco Lunare/);
});
