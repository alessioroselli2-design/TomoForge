import {learnInvocation,knownInvocations,invocationEffect,invocationSpell} from "./warlockInvocations";
import {activateSpell} from "./characterLivingCards";
import {classSlots} from "./classFeatures";
const catalog={edition:"2014",invocations:[{key:"armor",name:"Armatura delle Ombre",source:{edition:"2014"}},{key:"agonizing",name:"Deflagrazione Agonizzante",source:{edition:"2014"}}]};
const a={classe:"Warlock",livello:3,car:16,cos:14,punti_ferita:20,pf_attuali:20,incantesimi:["Deflagrazione Occulta"]};
const spell={id:"armor",type:"spell",name:"Armatura Magica",attributes:{livello:1,tempo_lancio:"1 azione",durata:"8 ore"}};
test("verified known invocation grants its spell without an ordinary or pact slot",()=>{
 expect(()=>learnInvocation({...a,incantesimi:[]},catalog,"agonizing")).toThrow();
 let b={...a,slot_incantesimi:classSlots(a),...learnInvocation(a,catalog,"armor")};
 b={...b,...learnInvocation(b,catalog,"agonizing")};
 expect(knownInvocations(b)).toEqual(["armor","agonizing"]);expect(invocationEffect(b,{name:"Deflagrazione Occulta"})).toContain("+3");
 expect(invocationSpell(b,spell).name).toBe("Armatura delle Ombre");
 const p=activateSpell(b,spell,{invocation:true,id:"i"});expect(p.turno_gioco.action).toBe(true);expect(p).not.toHaveProperty("slot_incantesimi");
 expect(()=>activateSpell(a,spell,{invocation:true,id:"i"})).toThrow();
});
