import {solamniaInfo,solamniaEligible,solamniaKnown,configureSolamniaAbility,squireMount,crownRally,roseRally} from "./solamniaFeats";
import {verifiedAdvanceFeats} from "./abilityAdvance";
import {classContext} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {advanceTurn} from "./turnActions";
import {restGame} from "./characterPlay";
const source={edition:"2014",title:"Dragonlance"};
const sword={id:"sword",name:"Spada Lunga",source,category:"guerra_mischia",finesse:false,thrown:false,twoHanded:false,damageDice:"1d8",damageType:"tagliente",properties:"Versatile (1d10)"};
const featNames={"solamnia-squire":"Scudiero di Solamnia","solamnia-crown":"Cavaliere della Corona","solamnia-rose":"Cavaliere della Rosa","solamnia-sword":"Cavaliere della Spada"};
const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[sword],feats:Object.entries(featNames).map(([id,name])=>({id,name,source}))};
const base={classe:"Guerriero",sottoclasse:"Campione",livello:6,regolamento:"2014",ambientazione_regole:"dragonlance",for:16,des:14,cos:14,int:12,sag:16,car:14,punti_ferita:50,pf_attuali:20,bonus_competenza:"+3",equipaggiamento:[sword.name],talenti:["Scudiero di Solamnia"]};
const successor=(id,caratteristica)=>({...base,talenti:[...base.talenti,{nome:featNames[id],caratteristica}]});
const attack=(a,over={})=>recordClassAttack(a,classContext(a),catalog,{weaponId:"sword",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,...over});
test("correct campaign, class or background, total level and Squire prerequisites",()=>{
 expect(solamniaEligible(base,"solamnia-squire")).toBe(true);
 expect(solamniaEligible({...base,ambientazione_regole:"generic"},"solamnia-squire")).toBe(false);
 expect(solamniaEligible({...base,classe:"Mago"},"solamnia-squire")).toBe(false);
 expect(solamniaKnown({...base,classe:"Mago",background:"Cavaliere di Solamnia",talenti:[]},"solamnia-squire")).toBe(true);
 expect(solamniaEligible(base,"solamnia-rose",3)).toBe(false);
 expect(solamniaEligible({...base,talenti:[]},"solamnia-rose",6)).toBe(false);
 expect(verifiedAdvanceFeats(base,catalog,6).map(r=>r.id)).toEqual(["solamnia-crown","solamnia-rose","solamnia-sword"]);
});
test("actual weapon attack: precise miss retains uses but blocks repeat, next turn critical doubles dice",()=>{
 const p=attack(base,{outcome:"miss",solamniaPrecise:true,solamniaPreciseRolls:[]});
 const a={...base,...p};expect(p.solamnia_gioco.last).toMatchObject({kind:"precise",spent:false,damage:0});
 expect(solamniaInfo(a,"solamnia-squire").pool.available).toBe(3);
 expect(()=>attack(a,{solamniaPrecise:true,solamniaPreciseRolls:[5]})).toThrow();
 const b={...a,...advanceTurn(a)},q=attack(b,{outcome:"critical",solamniaPrecise:true,solamniaPreciseRolls:[5,6]});
 expect(q.turno_gioco.attacks[0].solamniaPrecise).toMatchObject({damage:11,spent:true});
 expect(q.turno_gioco.attacks[0].roll).toBe("advantage");
 const c={...b,...q};expect(solamniaInfo(c,"solamnia-squire").pool.available).toBe(2);
 expect(solamniaInfo({...c,...restGame(c,"lungo")},"solamnia-squire").pool.available).toBe(3);
});
test("mount and dismount expend exactly 1.5 m and reject insufficient movement",()=>{
 expect(()=>squireMount(base,{name:"Cavallo",size:"large",mounted:true,remaining:1})).toThrow();
 const p=squireMount(base,{name:"Cavallo",size:"large",mounted:true,remaining:2});expect(p.cavalcatura_talento_gioco.mount.name).toBe("Cavallo");expect(p.solamnia_gioco.last.remaining).toBe(.5);
 const q=squireMount({...base,...p},{mounted:false,remaining:5});expect(q.cavalcatura_talento_gioco.mount).toBeNull();
});
test("crown actual ally reaction within distance and bonus action, critical dice",()=>{
 const a=successor("solamnia-crown","for"),data={target:"Alleato",distance:9,sees:false,hears:true,reacts:true,outcome:"critical",rolls:[5,7]};
 const p=crownRally(a,data);expect(p.solamnia_gioco.last).toMatchObject({damage:12,reactionSpent:true});expect(p.turno_gioco.bonus).toBe(true);
 expect(solamniaInfo({...a,...p},"solamnia-crown").pool.available).toBe(2);expect(()=>crownRally(a,{...data,distance:10})).toThrow();expect(()=>crownRally({...a,...p},data)).toThrow();
});
test("rose actual temporary HP and retained existing HP choice; legacy ability does not double ASI",()=>{
 const a=successor("solamnia-rose","sag"),p=roseRally(a,{self:true,roll:8});expect(p.solamnia_gioco.last).toMatchObject({temporary:14,applied:true,self:true});expect(p.pf_temporanei).toBe("14");
 const legacy={...base,talenti:[...base.talenti,featNames["solamnia-rose"]]},q=configureSolamniaAbility(legacy,"solamnia-rose","sag");expect(q.sag).toBeUndefined();expect(solamniaInfo({...legacy,...q},"solamnia-rose").modifier).toBe(3);
});
test("sword hit Wisdom save records failure or disadvantage on success",()=>{
 const a=successor("solamnia-sword","sag");expect(solamniaInfo(a,"solamnia-sword").dc).toBe(14);
 const p=attack(a,{solamniaSword:{target:"Orco",saveTotal:13}});expect(p.solamnia_gioco.last).toMatchObject({success:false,frightenedUntil:2,disadvantageNextAttack:false});
 const q=attack(a,{solamniaSword:{target:"Orco",saveTotal:14}});expect(q.solamnia_gioco.last).toMatchObject({success:true,frightenedUntil:null,disadvantageNextAttack:true});
 expect(()=>attack(a,{outcome:"miss",solamniaSword:{target:"Orco",saveTotal:1}})).toThrow();
});
