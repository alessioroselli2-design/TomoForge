import {registerHealerKit,applyHealer,healerState,resetHealerTarget} from "./healerFeat";
import {restGame} from "./characterPlay";
import {nextRound} from "./characterLivingCards";
import {createCipher,teachCipher,resolveCipher,cipherDC} from "./linguist";
const a={classe:"Guerriero",livello:6,regolamento:"2014",int:15,pf_attuali:18,punti_ferita:40,talenti:["Guaritore","Linguista"]};
const kit={...a,...registerHealerKit(a,10)};
const next=x=>({...x,...nextRound(x)});
test("healer uses actual kit, action, die and total hit dice; rest resets only that target and not supplies",()=>{
 expect(kit.equipaggiamento).toEqual(["Borsa del Guaritore"]);
 const p=applyHealer(kit,{mode:"heal",target:"self",dice:5});
 expect(p.pf_attuali).toBe("33");expect(p.turno_gioco.action).toBe(true);expect(healerState({...kit,...p}).charges).toBe(9);
 const b=next({...kit,...p});expect(()=>applyHealer(b,{mode:"heal",target:"self",dice:6})).toThrow(/riposo/);
 const q=applyHealer(b,{mode:"heal",target:"other",name:"Thal",distance:1.5,hitDice:8,dice:6});
 expect(q.pf_attuali).toBeUndefined();expect(q.guaritore_gioco.last.amount).toBe(18);
 const c={...b,...q,...restGame({...b,...q},"breve")};
 expect(healerState(c).charges).toBe(8);expect(healerState(c).treated).toEqual([{id:"target:thal",name:"Thal"}]);
 const d={...c,...resetHealerTarget(c,"target:thal")};expect(healerState(d).treated).toEqual([]);
 expect(()=>applyHealer(kit,{mode:"heal",target:"other",name:"Thal",distance:3,hitDice:8,dice:6})).toThrow();
});
test("stabilization gives one HP only to a truly dying external target, not a fictional local heal",()=>{
 const p=applyHealer(kit,{mode:"stabilize",target:"other",name:"Thal",distance:1,dying:true});
 expect(p.guaritore_gioco.last.amount).toBe(1);expect(p.guaritore_gioco.charges).toBe(9);expect(p.pf_attuali).toBeUndefined();
 expect(()=>applyHealer(kit,{mode:"stabilize",target:"other",name:"Thal",distance:1,dying:false})).toThrow();
});
test("Linguist cipher uses Intelligence score plus total proficiency; taught reader or magic bypasses the check",()=>{
 expect(cipherDC(a)).toBe(18);
 const b={...a,...createCipher(a,"Barovia")},c={...b,...teachCipher(b,"Barovia","Thal")};
 expect(resolveCipher(c,{name:"Barovia",reader:"THAL"})).toMatchObject({decoded:true,reason:"taught"});
 expect(resolveCipher(c,{name:"Barovia",reader:"Baron",total:17})).toMatchObject({decoded:false,dc:18});
 expect(resolveCipher(c,{name:"Barovia",reader:"Baron",total:18}).decoded).toBe(true);
 expect(resolveCipher(c,{name:"Barovia",reader:"Baron",magic:true}).decoded).toBe(true);
});

test("2014 Thief Fast Hands uses healer kit bonus once, retains ordinary action, and requires actual possession",()=>{
 const {healerFastHands}=require("./healerFeat"),{consumeTurnAction}=require("./turnActions");
 const base={...a,classe:"Ladro",sottoclasse:"Furfante",livello:7,livelli_classi:[{classe:"Ladro",livello:3,sottoclasse:"Furfante"},{classe:"Guerriero",livello:4,sottoclasse:"Campione"}],des:16,for:14};
 const b={...base,...registerHealerKit(base,10)};
 expect(healerFastHands(b)).toBe(true);
 const p=applyHealer(b,{mode:"heal",target:"self",dice:5,channel:"bonus"});expect(p.turno_gioco.bonus).toBe(true);expect(p.turno_gioco.action).toBe(false);expect(p.furfante_gioco.lastObject.name).toBe("Borsa del Guaritore");expect(p.guaritore_gioco.charges).toBe(9);expect(p.pf_attuali).toBe("34");
 const external={mode:"stabilize",target:"other",name:"Alleato",distance:1.5,dying:true,channel:"bonus"};
 expect(()=>applyHealer({...b,...p},external)).toThrow();
 expect(applyHealer({...b,...consumeTurnAction(b,"action")},external).guaritore_gioco.last.channel).toBe("bonus");
 expect(()=>applyHealer(kit,external)).toThrow(/Mani Veloci/);
 expect(()=>applyHealer({...b,equipaggiamento:[]},external)).toThrow(/borsa/);
});
