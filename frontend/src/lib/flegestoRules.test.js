import {flegestoActive,flegestoCastPatch,flegestoCastEligible,flegestoRetaliation} from "./flegestoRules";
import {verifiedAdvanceFeats,abilityAdvancePatch} from "./abilityAdvance";
import {spellDamagePlan,resolveSpellDamage} from "./spellDamageRules";
import {resolveDamageEvent,canResolveDamage} from "./advancedClassRules";
import {nextRound,activateSpell} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {turnState} from "./turnActions";
const source={title:"Guida Onnicomprensiva di Xanathar",edition:"2014",page:75},feat={id:"flegesto",name:"Fiamme di Flegesto",source};
const fire={id:"reference:fire",reference_ids:["fire"],referenceOnly:true,type:"spell",name:"Dardo di Fuoco",source:{title:"Manuale del Giocatore",edition:"2014"},attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",gittata:"36 m",scuola:"Invocazione",attacco_incantesimo:"ranged",tipi_danno:["fuoco"],infligge_danno:true,danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
const cold={...fire,id:"reference:cold",reference_ids:["cold"],name:"Raggio di Gelo",attributes:{...fire.attributes,tipi_danno:["freddo"]}};
const cat={edition:"2014",feats:[feat],baseSpells:[fire,cold],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:["wizard"],coreIndexed:true},{name:cold.name,spellLevel:0,classes:["wizard"],coreIndexed:true}]};
const f={classe:"Mago",livello:3,regolamento:"2014",razza:"Tiefling",for:10,des:14,cos:14,int:16,sag:10,car:14,punti_ferita:28,pf_attuali:28,talenti:[],incantesimi:[{nome:fire.name,reference_id:"fire",classe_incantatrice:"wizard",livello_incantesimo:0}]};
const a={...f,livello:4,talenti:[feat.name]},merge=(x,p)=>({...x,...p});
test("Tiefling only advancement, +1 INT or CHA",()=>{
 expect(verifiedAdvanceFeats(f,cat)).toEqual([feat]);expect(verifiedAdvanceFeats({...f,razza:"Umano"},cat)).toHaveLength(0);
 for(const ability of ["int","car"]){const p=abilityAdvancePatch(f,{livello:4,punti_ferita:"32",pf_attuali:"32"},{name:"Mago",level:4,catalog:cat,choice:{mode:"feat",feat:feat.id,ability}});expect(p[ability]).toBe(String(f[ability]+1));}
});
test("only fire spell dice showing a 1 may be rerolled; repeated 1 stays, critical multiple dice supported",()=>{
 const input={damageOutcome:"critical",damageRolls:{0:1,1:1},flamesRerolls:{0:1,1:8}};
 expect(spellDamagePlan(a,fire,0,input).flamesReroll).toBe(true);
 expect(resolveSpellDamage(a,fire,0,input)).toMatchObject({total:9,final:[1,8],flamesRerolled:2});
 expect(()=>resolveSpellDamage(a,cold,0,input)).toThrow(/Flegesto/);expect(()=>resolveSpellDamage(a,fire,0,{...input,damageRolls:{0:4,1:1}})).toThrow(/Flegesto/);
 expect(()=>resolveSpellDamage({...a,razza:"Umano"},fire,0,input)).toThrow(/Flegesto/);
});
test("actual fire cast can activate flames, no concentration or new reaction, expires at end of next turn",()=>{
 expect(flegestoCastEligible(a,fire,"fuoco")).toBe(true);expect(flegestoCastEligible(a,cold,"freddo")).toBe(false);
 expect(()=>flegestoCastPatch(a,cold,"freddo",{flegestoAura:true})).toThrow();
 const p=activateSpell(a,fire,{catalog:cat,slot:"free",specialCast:false,id:"fire-cast",flegestoAura:true,damageOutcome:"hit",damageRolls:{0:1},flamesRerolls:{0:5}});
 const b=merge(a,p);expect(flegestoActive(b)).toBe(true);expect(turnState(b).action).toBe(true);expect(turnState(b).lastSpellDamage).toMatchObject({total:5,flamesRerolled:1});expect(turnState(b).reaction).toBe(false);
 const c=merge(b,nextRound(b));expect(flegestoActive(c)).toBe(true);expect(flegestoActive(merge(c,nextRound(c)))).toBe(false);expect(flegestoActive(merge(b,restGame(b,"breve")))).toBe(false);
});
test("incoming actual melee hit from creature within 1.5m returns d4 even with no personal damage, no reaction required",()=>{
 const b=merge(a,flegestoCastPatch(a,fire,"fuoco",{flegestoAura:true}));expect(canResolveDamage(b)).toBe(true);
 const event={creature:true,target:"Orco",distance:1.5,roll:4};
 const r=resolveDamageEvent(b,{amount:3,kind:"melee-hit",type:"Tagliente",flegestoHit:event});expect(r.patch.pf_attuali).toBe("25");expect(r.patch.fiamme_flegesto_gioco.last).toEqual({target:"Orco",distance:1.5,damage:4,type:"fuoco"});expect(turnState(merge(b,r.patch)).reaction).toBe(false);
 expect(flegestoRetaliation(b,{hit:false,kind:"melee-hit",input:event})).toBeNull();expect(flegestoRetaliation(b,{hit:true,kind:"melee-hit",input:{...event,distance:3,roll:""}})).toBeNull();expect(()=>flegestoRetaliation(b,{hit:true,kind:"melee-hit",input:{...event,roll:6}})).toThrow();
});
