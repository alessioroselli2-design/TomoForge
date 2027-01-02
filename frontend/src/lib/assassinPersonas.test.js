import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {assassinPersonaState,createInfiltrationIdentity,studyImpostorPersona,adoptAssassinPersona,activeAssassinPersona} from "./assassinPersonas";
import {checkRollMode,resolveCheck} from "./checkRules";
const a=n=>sandboxMultiCharacter([{classe:"Guerriero",livello:2},{classe:"Ladro",livello:n,sottoclasse:"Assassino"}]);
const identity={name:"Mercante fittizio",history:"Viaggio immaginario",profession:"Mercante",affiliations:"Gilda immaginaria",days:7,cost:25,invented:true};
const study={name:"Nobile di Barovia",hours:3,speech:"Accento",writing:"Calligrafia",mannerisms:"Saluto"};
const merge=(a,p)=>({...a,...p});
test("Maestro Infiltrato is gated on individual Rogue 9 and actual time and gold, never invents or changes currency",()=>{
 expect(()=>createInfiltrationIdentity(a(8),identity)).toThrow(/9 livelli/);
 expect(()=>createInfiltrationIdentity(a(9),{...identity,days:6})).toThrow(/7 giorni/);
 expect(()=>createInfiltrationIdentity(a(9),{...identity,cost:24})).toThrow(/25 mo/);
 expect(()=>createInfiltrationIdentity(a(9),{...identity,invented:false})).toThrow(/non una persona esistente/);
 const attrs=a(9),p=createInfiltrationIdentity(attrs,identity);
 expect(Object.keys(p)).toEqual(["identita_assassino_gioco"]);
 const prepared=merge(attrs,p),r=assassinPersonaState(prepared).identities[0];
 expect(r).toMatchObject({name:identity.name,days:7,cost:25});
 expect(activeAssassinPersona(prepared)).toBeNull();
 const adopted=merge(prepared,adoptAssassinPersona(prepared,r.key));
 expect(activeAssassinPersona(adopted)).toMatchObject({name:identity.name,kind:"identity"});
 expect(checkRollMode(adopted,{kind:"skill",skill:"Inganno",impostorDetection:true}).mode).toBe("normal");
 expect(activeAssassinPersona(merge(adopted,adoptAssassinPersona(adopted,null)))).toBeNull();
 expect(()=>createInfiltrationIdentity(adopted,identity)).toThrow(/già registrata/);
});
test("Impostore requires actual Rogue 13 and all three observed components; only active avoidance-of-detection grants Deception advantage",()=>{
 expect(()=>studyImpostorPersona(a(12),study)).toThrow(/13 livelli/);
 expect(()=>studyImpostorPersona(a(13),{...study,hours:2.5})).toThrow(/3 ore/);
 expect(()=>studyImpostorPersona(a(13),{...study,writing:""})).toThrow(/calligrafia/);
 let attrs=merge(a(13),studyImpostorPersona(a(13),study));
 const r=assassinPersonaState(attrs).studies[0];
 const check={kind:"skill",skill:"Inganno",impostorDetection:true};
 expect(checkRollMode(attrs,check).mode).toBe("normal");
 // Class level not total: cannot adopt a study from an ineligible character.
 expect(()=>adoptAssassinPersona({...a(12),identita_assassino_gioco:attrs.identita_assassino_gioco},r.key)).toThrow(/non disponibile/);
 attrs=merge(attrs,adoptAssassinPersona(attrs,r.key));
 expect(activeAssassinPersona(attrs)).toMatchObject({name:study.name,kind:"study"});
 expect(checkRollMode(attrs,check)).toMatchObject({mode:"advantage",advantage:["Impostore"]});
 expect(checkRollMode(attrs,{...check,externalMode:"disadvantage"}).mode).toBe("normal");
 expect(checkRollMode(attrs,{...check,skill:"Persuasione"}).mode).toBe("normal");
 expect(checkRollMode(attrs,{...check,impostorDetection:false}).mode).toBe("normal");
 expect(resolveCheck(attrs,{...check,roll:2,second:13}).die).toBe(13);
 expect(activeAssassinPersona({...attrs,pf_attuali:0})).toBeNull();
});
test("unrelated character and malformed identity data are not accepted",()=>{
 expect(()=>createInfiltrationIdentity(sandboxCharacter("Ladro",15,"Furfante"),identity)).toThrow(/9 livelli/);
 expect(()=>assassinPersonaState({identita_assassino_gioco:{version:1,identities:[],studies:[],active:"study:fake"}})).toThrow(/non riconosciuto/);
});
