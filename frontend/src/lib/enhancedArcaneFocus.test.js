import {multiclassComposition,classSpellcasting,spellClassCandidates} from "./classFeatures";
import {enhancedArcaneFocusBonus} from "./artificerInfusions";
import {spellAttackCoverInfo,sniperTargetAC,spellSniperRangeCard} from "./spellSniperRules";
import {spellAttackAugment} from "./characterLivingCards";
import {eldritchBeamPlan,resolveEldritchBeams} from "./eldritchBeams";
import {starryArcherPlan,activateStarryForm} from "./starryForm";
import {sunBoltFacts} from "./sunSoul";
import {ballistaFacts,cannonInfo} from "./artificerSpecialties";
const focus={card_id:"wand",name:"Bacchetta",type:"item"},key="focus arcano potenziato";
const row={key,target:"wand",name:"Focus Arcano Potenziato",item:focus.name,attune:true,attuned:true};
const s={version:1,known:[key],active:[row],replacedAt:0};
const base=(classes)=>({...multiclassComposition(classes),for:10,des:16,cos:14,int:16,sag:16,car:14,punti_ferita:50,pf_attuali:50,classe_armatura:14,equipaggiamento:[{card_id:"wand",nome:"Bacchetta"}],equipaggiamento_attivo:{main:focus},infusioni_artefice:s});
const wiz=(n=2)=>base([{classe:"Mago",livello:3},{classe:"Artefice",livello:n,...(n>=3?{sottoclasse:"Alchimista"}:{})}]);
const source={edition:"2014",title:"Manuale del Giocatore",page:166};
const spell=(id,name,attack,profile={count:1,sides:10,up:0,fixed:0,mode:"attack"})=>({id,name,type:"spell",source,attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",gittata:"36 m",attacco_incantesimo:attack,danno_dadi_verificati:profile}});
const spark=spell("spark","Dardo di Fuoco","ranged"),blast=spell("blast","Deflagrazione Occulta","ranged",{count:1,sides:10,up:0,fixed:0,mode:"attack",per:"beam"});
const catalog={edition:"2014",baseSpells:[spark,blast],baseSpellAccess:[{name:spark.name,spellLevel:0,classes:["wizard","artificer"]},{name:blast.name,spellLevel:0,classes:["warlock"],coreIndexed:true}]};
test("an equipped attuned infusion increases spell attack only by actual Artificer level, not total level or saved casting ability",()=>{
 const a=wiz(),b=wiz(10);
 expect(enhancedArcaneFocusBonus(a)).toBe(1);expect(enhancedArcaneFocusBonus(b)).toBe(2);
 expect(classSpellcasting(a).find(c=>c.id==="wizard")).toMatchObject({attack:6,dc:14});
 expect(spellClassCandidates(a,spark,0,{catalog}).find(c=>c.id==="wizard")).toMatchObject({attack:7,dc:14});
 expect(spellClassCandidates(a,spark,0,{catalog,learning:true}).find(c=>c.id==="wizard")).toMatchObject({attack:6,dc:14});
 expect(enhancedArcaneFocusBonus({...a,equipaggiamento_attivo:{ready1:focus}})).toBe(0);
 expect(enhancedArcaneFocusBonus({...a,infusioni_artefice:{...s,active:[{...row,attuned:false}]}})).toBe(0);
 expect(enhancedArcaneFocusBonus({...a,equipaggiamento_attivo:{main:{...focus,card_id:"different"}}})).toBe(0);
 expect(enhancedArcaneFocusBonus(base([{classe:"Mago",livello:15},{classe:"Artefice",livello:1}]))).toBe(0);
});
test("half cover ignored but three quarters adds five, total cover blocks without doubling range",()=>{
 const a=wiz(),p=spellAttackCoverInfo(a,spark,{catalog});
 expect(p).toMatchObject({meters:null,halfOnly:true,ignoreCover:true});
 expect(spellSniperRangeCard(a,spark,{catalog}).attributes.gittata).toBe("36 m");
 expect(sniperTargetAC(p,{cover:"half"},14)).toBe(14);
 expect(sniperTargetAC(p,{cover:"three-quarters"},14)).toBe(19);
 expect(()=>sniperTargetAC(p,{cover:"full"},14)).toThrow(/copertura totale/);
 const spellAugment={caster:"wizard",target:"Orco",natural:7,ac:14,cover:"half",mode:"normal",extra:0};
 expect(spellAttackAugment(a,spark,0,{catalog,spellAugment}).event).toMatchObject({outcome:"hit",total:14});
 expect(spellAttackAugment(a,spark,0,{catalog,spellAugment:{...spellAugment,cover:"three-quarters"}}).outcome).toBe("miss");
});
test("each ray uses actual caster and focus bonus; no doubled range or three quarter bypass",()=>{
 const a=base([{classe:"Warlock",livello:3},{classe:"Artefice",livello:2}]),p=eldritchBeamPlan(a,blast,{catalog,beamCaster:"warlock"});
 expect(p).toMatchObject({focusBonus:1,attack:6,distance:36,count:2,sniper:false});
 const r={name:"Orco",distance:30,first:8,ac:14,cover:"half",rolls:[5],hexRolls:[]};
 expect(resolveEldritchBeams(a,blast,{catalog,beamCaster:"warlock",eldritchBeams:[r,{...r,cover:"three-quarters",rolls:[]}]}).results.map(x=>x.outcome)).toEqual(["hit","miss"]);
});
test("Radiant Sun Bolt and Force Ballista use the bonus and real half-cover treatment",()=>{
 const a=base([{classe:"Monaco",livello:3,sottoclasse:"Via dell'Anima Solare"},{classe:"Artefice",livello:2}]);
 const r={target:"A",distance:9,roll:7,ac:14,cover:"half",damageRolls:[]};
 expect(sunBoltFacts(a,r,[],undefined,true)).toMatchObject({outcome:"hit",total:14});
 const b=base([{classe:"Mago",livello:2},{classe:"Artefice",livello:3,sottoclasse:"Artigliere"}]);
 expect(cannonInfo(b)).toMatchObject({dc:14,attack:7});
 expect(ballistaFacts(b,{name:"A",distance:10,natural:7,ac:14,cover:"half"},5)).toMatchObject({hit:true,effectiveAC:14,attackTotal:14});
 expect(ballistaFacts(b,{name:"A",distance:10,natural:7,ac:14,cover:"three-quarters"},0)).toMatchObject({hit:false,effectiveAC:19});
});

test("Starry Archer spell attack benefits while the focus is held, but not from three-quarter cover",()=>{
 const a=base([{classe:"Druido",livello:2,sottoclasse:"Circolo delle Stelle"},{classe:"Artefice",livello:2}]);
 const b={...a,...activateStarryForm(a,"archer")},input={target:"A",distance:12,ac:13,first:7,cover:"half",rolls:[5]};
 expect(starryArcherPlan(b,input)).toMatchObject({bonus:6,armor:13,outcome:"hit"});
 expect(starryArcherPlan(b,{...input,cover:"three-quarters"})).toMatchObject({armor:18,outcome:"miss"});
});
