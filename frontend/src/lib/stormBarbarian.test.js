import {stormChoice,stormChoiceAvailable,chooseStorm,stormAuraPlan,stormAura,stormSoul,stormSoulAction,shieldingStorm,ragingStorm} from "./stormBarbarian";
import {classFeatures,applyClassFeature,featureBlock} from "./classFeatures";
import {classDefenseTraits} from "./classExtensions";
import {gameClassContexts} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
const a={classe:"Barbaro",sottoclasse:"Cammino dell'Araldo della Tempesta",livello:15,regolamento:"2014",for:18,des:16,cos:16,int:12,sag:12,car:12,punti_ferita:60,pf_attuali:50};
const choice=(mode,attrs=a)=>({...attrs,...chooseStorm(attrs,mode)});
const rage=mode=>{const b=choice(mode);return {...b,...applyClassFeature(b,"rage")};};
const target={name:"A",distance:3,other:true,visible:true,save:12};
test("Environment selection locked within class level and initial aura shares rage bonus",()=>{
 expect(featureBlock(a,classFeatures(a).find(f=>f.id==="rage"))).toMatch(/ambiente/);
 const b=choice("desert");expect(stormChoice(b)).toBe("desert");expect(stormChoiceAvailable(b)).toBe(false);expect(stormChoiceAvailable({...b,livello:16})).toBe(true);
 const c={...b,...applyClassFeature(b,"rage")};expect(stormAuraPlan(c)).toMatchObject({initial:true,amount:5});
 expect(()=>stormAura(c,{targets:[target],completeArea:false})).toThrow();
 const d={...c,...stormAura(c,{targets:[target],completeArea:true})};
 expect(d.tempesta_barbaro_gioco.lastAura.results[0].damage).toBe(5);expect(()=>stormAura(d,{targets:[target],completeArea:true})).toThrow();
 const e={...d,...nextRound(d)};expect(stormAura(e,{targets:[target],completeArea:true}).turno_gioco.bonus).toBe(true);
});
test("Sea lightning actual dice and DEX half damage, passive resistance and swim",()=>{
 const b=rage("sea");expect(stormAuraPlan(b).dice).toBe(3);
 expect(stormAura(b,{targets:[{...target,save:16}],dice:[3,3,3]}).tempesta_barbaro_gioco.lastAura.results[0].damage).toBe(4);
 expect(stormSoul(b)).toMatchObject({resistance:"fulmine",swim:9,underwater:true});
 expect(classDefenseTraits(gameClassContexts(b),b).resistance).toContain("fulmine");
 expect(()=>stormAura(b,{targets:[target,{...target,name:"B"}],dice:[1,2,3]})).toThrow();
 expect(ragingStorm(b,{target:"A",distance:3,save:5,hitTarget:true}).tempesta_barbaro_gioco.lastReaction.prone).toBe(true);
});
test("Tundra real temporary HP, separate STR freeze choice and allied resistance",()=>{
 const b=rage("tundra"),c={...b,...stormAura(b,{targets:[{...target,name:"Me",other:false,distance:0}],freezeTarget:"B",freezeDistance:3,freezeSave:1})};
 expect(c.pf_temporanei).toBe("5");expect(c.tempesta_barbaro_gioco.lastAura.freeze).toMatchObject({target:"B",speedZero:true});
 expect(shieldingStorm(c,{target:"A",distance:3,chosen:true,damage:9,type:"freddo"}).damage).toBe(4);
 expect(()=>shieldingStorm(c,{target:"A",distance:3,chosen:true,damage:9,type:"fuoco"})).toThrow();
 expect(stormSoulAction(c,{target:"Acqua",distance:0,eligible:true}).tempesta_barbaro_gioco.lastSoul.rounds).toBe(10);
});
test("Desert fury requires actual incoming hit and DEX failure, uses reaction",()=>{
 const b=rage("desert"),c={...b,...ragingStorm(b,{target:"A",distance:3,save:1,hitByTarget:true})};
 expect(c.turno_gioco.reaction).toBe(true);expect(c.tempesta_barbaro_gioco.lastReaction.damage).toBe(7);
 expect(()=>ragingStorm(c,{target:"A",distance:3,save:1,hitByTarget:true})).toThrow();
 expect(()=>ragingStorm(b,{target:"A",distance:3,save:1,hitByTarget:false})).toThrow();
});
test('Sea aura and Raging Storm use actual CON and fail closed while active equipment is unresolved',()=>{
 const b=rage('sea'),dynamic={status:'ready',hasActive:true,scores:{cos:22}};
 const p=stormAura(b,{targets:[{...target,save:18}],completeArea:true,dice:[3,4,5]},[],dynamic);
 expect(p.tempesta_barbaro_gioco.lastAura.results[0]).toMatchObject({dc:19,damage:12,save:18});
 expect(ragingStorm(b,{target:'A',distance:3,save:18,hitTarget:true},[],dynamic).tempesta_barbaro_gioco.lastReaction).toMatchObject({dc:19,prone:true});
 expect(()=>ragingStorm(b,{target:'A',distance:3,save:18,hitTarget:true},[],{status:'loading',hasActive:true})).toThrow();
 expect(b.cos).toBe(16);
});
