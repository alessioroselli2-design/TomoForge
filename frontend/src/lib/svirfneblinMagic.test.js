import {svirfFeat,svirfPlan,svirfCaster,svirfBlindRepeat} from "./svirfneblinMagic";
import {racialFeatEligible} from "./racialTalentRules";
import {verifiedAdvanceFeats} from "./abilityAdvance";
import {knownSpell,grantedFreeSpell,activateSpell,nextRound,activeEffects} from "./characterLivingCards";
import {classFeatures,featurePool,spellClassCandidates} from "./classFeatures";
import {restGame} from "./characterPlay";
import {turnState} from "./turnActions";
const source={title:"Manuale",edition:"2014",page:100};
const spell=(name,level,id,durata,concentrazione="No")=>({name,id:"reference:"+id,reference_ids:[id],type:"spell",referenceOnly:true,source,attributes:{livello:level,tempo_lancio:"1 azione",durata,concentrazione}});
const anti=spell("Anti-Individuazione",3,"anti","8 ore"),disguise=spell("Camuffare Se Stesso",1,"disguise","1 ora"),blind=spell("Cecità/Sordità",2,"blind","1 minuto"),blur=spell("Sfocatura",2,"blur","Concentrazione, fino a 1 minuto","Sì");
const feat={name:"Magia degli Svirfneblin",id:"feat",source};
const catalog={edition:"2014",classes:[{name:"Guerriero",source}],feats:[feat],baseSpells:[anti,disguise,blind,blur],baseSpellAccess:[anti,disguise,blind,blur].map(r=>({name:r.name,spellLevel:r.attributes.livello,classes:["wizard"],coreIndexed:true}))};
const a={classe:"Guerriero",livello:4,regolamento:"2014",razza:"Gnomo delle Profondità",for:16,des:14,cos:14,int:16,sag:12,car:10,punti_ferita:40,pf_attuali:40,talenti:[feat.name]};
const m=(a,p)=>({...a,...p}),opt={catalog,sourceRefs:[],slot:"free",specialCast:true,id:"cast"},pool=(a,id)=>featurePool(a,classFeatures(a).find(f=>f.id===id)).available;
test("strict deep gnome prerequisite on saved feat and advancement; innate INT not class slots",()=>{
 expect(racialFeatEligible({...a,razza:"Gnomo delle Foreste"},"svirfneblin-magic")).toBe(false);
 expect(svirfFeat({...a,razza:"Gnomo"})).toBe(false);
 expect(verifiedAdvanceFeats({...a,talenti:[]},catalog)).toHaveLength(1);
 expect(verifiedAdvanceFeats({...a,razza:"Elfo",talenti:[]},catalog)).toEqual([]);
 expect(svirfPlan(a,anti,opt)).toMatchObject({available:Infinity,svirf:true,dc:13,attack:5});
 expect(knownSpell(a,anti,{catalog})).toBe(false);
 expect(knownSpell(a,anti,{...opt,freeFeature:"svirf-nondetection"})).toBe(true);
 expect(spellClassCandidates(a,blind,2,{...opt,freeFeature:"svirf-blindness"})[0]).toMatchObject({id:"feat-svirfneblin",ability:"int",dc:13});
});
test("at-will self Nondetection no slots, separate once-per-long-rest pools",()=>{
 let b=m(a,activateSpell(a,anti,{...opt,freeFeature:"svirf-nondetection"}));expect(turnState(b).action).toBe(true);expect(activeEffects(b)[0].note).toMatch(/nessuna componente materiale/);expect(b.slot_incantesimi).toBeUndefined();
 b=m(b,nextRound(b));b=m(b,activateSpell(b,disguise,{...opt,id:"disguise-use",freeFeature:"svirf-disguise"}));expect(pool(b,"svirf-disguise")).toBe(0);expect(pool(b,"svirf-blur")).toBe(1);
 b=m(b,nextRound(b));expect(()=>activateSpell(b,disguise,{...opt,id:"again",freeFeature:"svirf-disguise"})).toThrow();
 expect(pool(m(b,restGame(b,"breve")),"svirf-disguise")).toBe(0);expect(pool(m(b,restGame(b,"lungo")),"svirf-disguise")).toBe(1);
});
test("Blindness/Deafness is real CON save on visible target, repeat on target turn",()=>{
 const v={...opt,freeFeature:"svirf-blindness",svirfBlind:{target:"Orco",distance:9,visible:true,condition:"blind",saveTotal:10}};
 expect(()=>activateSpell(a,blind,{...v,svirfBlind:{...v.svirfBlind,distance:12}})).toThrow();
 let b=m(a,activateSpell(a,blind,v));expect(pool(b,"svirf-blindness")).toBe(0);expect(b.svirfneblin_gioco.lastBlind.success).toBe(false);expect(activeEffects(b)[0].note).toMatch(/Orco/);
 b=m(b,svirfBlindRepeat(b,{id:"cast",saveTotal:14,endTurn:true}));expect(activeEffects(b)).toEqual([]);
 const c=m(a,activateSpell(a,blind,{...v,svirfBlind:{...v.svirfBlind,saveTotal:15}}));expect(activeEffects(c)).toEqual([]);expect(pool(c,"svirf-blindness")).toBe(0);
});
test('equipped INT changes innate DC consistently and unresolved active equipment cannot supply stale DC',()=>{
 const dynamic={status:'ready',hasActive:true,scores:{int:22}},opts={...opt,freeFeature:'svirf-blindness',dynamic};
 expect(svirfPlan(a,blind,opts)).toMatchObject({dc:16,attack:8});
 expect(svirfPlan(a,blind,{...opts,dynamic:{status:'loading',hasActive:true}})).toBeNull();
 expect(a.int).toBe(16);
});
