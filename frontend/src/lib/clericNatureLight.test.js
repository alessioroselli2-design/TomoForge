import {charmAnimalsPlants,natureCharmDamage,masterOfNature,natureLightState,toggleCoronaLight,radianceOfDawn,preserveLife} from "./clericNatureLight";
import {classFeatures,featurePool} from "./classFeatures";
import {nextRound,activateSpell} from "./characterLivingCards";
const a={classe:"Chierico",sottoclasse:"Dominio della Natura",livello:17,regolamento:"2014",sag:16,punti_ferita:80,pf_attuali:20,incantesimi:["Fiamma Sacra"]};
test("Nature Channel actual beast/plant visible within 9m saves; command and damage termination",()=>{
 const e={targets:[{name:"Lupo",type:"beast",distance:9,sees:true,immune:false,save:12},{name:"Albero",type:"plant",distance:3,sees:true,immune:false,save:20}]};
 const p=charmAnimalsPlants(a,e),b={...a,...p};expect(p.natura_luce_gioco.charmed).toEqual([{target:"Lupo",rounds:10}]);
 expect(masterOfNature(b,{commands:[{target:"Lupo",command:"Resta qui"}]}).turno_gioco.bonus).toBe(true);
 expect(()=>masterOfNature(b,{commands:[{target:"Albero",command:"Attacca"}]})).toThrow();
 expect(natureCharmDamage(b,"Lupo").natura_luce_gioco.charmed).toHaveLength(0);
 expect(natureLightState({...b,...nextRound(b)}).charmed[0].rounds).toBe(9);
});
test("Radiance actual saves, cover and defense, darkness; Light corona saves integrated in cast",()=>{
 const b={...a,sottoclasse:"Dominio della Luce"},p=radianceOfDawn(b,{rolls:[5,5],targets:[{name:"A",distance:9,hostile:true,cover:false,save:10,defense:"normal"},{name:"B",distance:9,hostile:true,cover:false,save:20,defense:"resistant"},{name:"C",distance:1,hostile:true,cover:true,defense:"normal"}],darkness:[{name:"Oscurità",distance:5,magical:true}]});
 expect(p.natura_luce_gioco.lastRadiance.results.map(r=>r.damage)).toEqual([27,6,0]);
 const s={id:"f",type:"spell",name:"Fiamma Sacra",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",tipi_danno:["radioso"],danno_dadi_verificati:{count:1,sides:8,up:0,fixed:0,mode:"save",saveSuccess:"none"}}};
 const catalog={edition:"2014",baseSpells:[s],baseSpellAccess:[{name:s.name,spellLevel:0,classes:["cleric"],coreIndexed:true}]};
 const c={...b,...toggleCoronaLight(b,[])},d={...c,...nextRound(c)};
 const cast=activateSpell(d,s,{id:"corona",catalog,coronaSave:{target:"A",distance:9,enemy:true,d1:5,d2:20,modifier:2,advantage:false},damageRolls:{0:1,1:1,2:1,3:1}});
 expect(cast.turno_gioco.lastSpellDamage).toMatchObject({outcome:"failure",total:7,damageType:"radioso"});
 expect(natureLightState({...d,...toggleCoronaLight(d)}).corona).toBe(0);
});
test("Preserve Life only explicit living eligible targets, half HP caps and channel pool",()=>{
 const b={...a,sottoclasse:"Dominio della Vita"},e={targets:[{self:true,eligible:true,amount:20},{self:false,name:"A",distance:9,eligible:true,max:30,current:10,amount:5}]};
 const p=preserveLife(b,e),f=classFeatures(b).find(r=>r.id==="channel");
 expect(p.pf_attuali).toBe("40");expect(p.natura_luce_gioco.lastPreserve.results[1].after).toBe(15);
 expect(featurePool({...b,...p},f).available).toBe(featurePool(b,f).available-1);
 expect(()=>preserveLife(b,{targets:[{...e.targets[1],amount:6}]})).toThrow();
});
