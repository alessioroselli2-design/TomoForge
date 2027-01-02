import {recordFamiliar,familiarDistance,familiarLifecycle,familiarSpecialAction,familiarInvocationAction,resolveFamiliarCommand,invocationFeatureInfo,restInvocationFeatures} from "./warlockInvocationFeatures";
import {advanceTurn} from "./turnActions";
const base={classe:"Warlock",livello:5,regolamento:"2014",car:18,suppliche_conosciute:["investment-chain"],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"warlock-pact":["chain"]},short:false,long:false}};
const merge=(a,p)=>({...a,...p}),start=a=>merge(a,familiarLifecycle(a,{kind:"turn-start"})),next=a=>merge(a,advanceTurn(a));
const summon=(a,form,invest=true)=>merge(a,invest?recordFamiliar(a,{name:"Nox",form,movement:"fly",distance:3}):familiarDistance(a,{name:"Nox",form,distance:3}));
test("Quasit Scare uses invested save DC and own action, target re-save disadvantage, cannot repeat until long rest",()=>{
 let a=summon(base,"Quasit");expect(()=>familiarSpecialAction(a,{target:"Orco",distance:6,first:12,mod:0})).toThrow(/turno/);a=start(a);
 const p=familiarSpecialAction(a,{target:"Orco",distance:6,first:12,mod:0});let b=merge(a,p);expect(p.suppliche_azioni_gioco.last.special).toMatchObject({kind:"scare",dc:15,frightened:true,duration:10});expect(p.turno_gioco).toBeUndefined();expect(b.suppliche_azioni_gioco.familiar.specialActionRound).toBe(1);
 expect(()=>familiarSpecialAction(b,{target:"Orco2",distance:6,first:12,mod:0})).toThrow(/azione/);
 const cmd=merge(b,familiarInvocationAction(b,{kind:"attack",target:"Orco"}));expect(()=>resolveFamiliarCommand(cmd,{distance:1,ac:10,first:12,rolls:[1]})).toThrow(/turno/);
 const r=familiarSpecialAction(b,{repeat:true,target:"Orco",lineOfSight:true,first:20,second:2,mod:0});b=merge(b,r);expect(r.suppliche_azioni_gioco.last.special).toMatchObject({mode:"disadvantage",total:2,frightened:true});
 expect(()=>familiarSpecialAction(b,{repeat:true,target:"Orco",lineOfSight:true,first:20,second:20,mod:0})).toThrow(/una volta/);
 b=next(b);const s=familiarSpecialAction(b,{repeat:true,target:"Orco",lineOfSight:true,saveMode:"advantage",first:17,mod:0});b=merge(b,s);expect(s.suppliche_azioni_gioco.last.special).toMatchObject({mode:"normal",frightened:false});expect(b.suppliche_azioni_gioco.scareEffects[0]).toBeUndefined();
 expect(merge(b,restInvocationFeatures(b,"breve")).suppliche_azioni_gioco.familiar.scareUsed).toBe(true);
 expect(merge(b,restInvocationFeatures(b,"lungo")).suppliche_azioni_gioco.familiar.scareUsed).toBe(false);
});
test("Sprite Heart Sight always senses emotion, alignment on actual failure or automatic creature type; no own actions",()=>{
 let a=start(summon(base,"Spiritello"));let p=familiarSpecialAction(a,{target:"Orco",distance:1.5,touch:true,targetType:"other",first:12,mod:1});expect(p.suppliche_azioni_gioco.last.special).toMatchObject({dc:15,emotionKnown:true,alignmentKnown:true});expect(p.turno_gioco).toBeUndefined();
 a=start(next(merge(a,p)));p=familiarSpecialAction(a,{target:"Celestiale",distance:1,touch:true,targetType:"celestial"});expect(p.suppliche_azioni_gioco.last.special).toMatchObject({automaticFailure:true,alignmentKnown:true,emotionKnown:true});
 const plain=start(summon({...base,suppliche_conosciute:[]},"Spiritello",false));expect(invocationFeatureInfo(plain).familiarSpecial.dc).toBe(10);expect(familiarSpecialAction(plain,{target:"Orco",distance:1,touch:true,targetType:"other",first:12,mod:1}).suppliche_azioni_gioco.last.special.alignmentKnown).toBe(false);
 expect(()=>familiarSpecialAction(plain,{target:"Orco",distance:2,touch:true,targetType:"other",first:12,mod:1})).toThrow(/toccata/);
});

test("Scare clock is independent of familiar dismissal and real elapsed rounds; source cannot cause disadvantage after disappearance",()=>{
 let a=start(summon(base,"Quasit"));a=merge(a,familiarSpecialAction(a,{target:"Orco",distance:6,first:12,mod:0}));const {elapseInvocationFeatures}=require("./warlockInvocationFeatures");
 expect(a.suppliche_azioni_gioco.scareEffects[0]).toMatchObject({remaining:10,dc:15});
 a=merge(a,familiarLifecycle(a,{kind:"dismiss"}));expect(a.suppliche_azioni_gioco.familiar).toBeNull();expect(invocationFeatureInfo(a).familiarScareEffects[0].sourcePresent).toBe(false);
 expect(()=>familiarSpecialAction(a,{repeat:true,target:"Orco",lineOfSight:true,first:20,second:2,mod:0})).toThrow(/presente/);
 a=merge(a,elapseInvocationFeatures(a,9));expect(a.suppliche_azioni_gioco.scareEffects[0].remaining).toBe(1);
 const p=familiarSpecialAction(a,{repeat:true,target:"Orco",lineOfSight:false,first:18,mod:0});expect(p.suppliche_azioni_gioco.scareEffects).toEqual([]);
 expect(elapseInvocationFeatures(a,1).suppliche_azioni_gioco.scareEffects).toEqual([]);
});
