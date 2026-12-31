import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {resolveDispelChecks,dispelCheckPlan} from "./dispelChecks";
import {activateSpell,nextRound,spellCastBlock} from "./characterLivingCards";
import {abjurationWard} from "./abjuration";
import {turnState} from "./turnActions";
import {powerSurgeInfo} from "./warMagic";
const spell=(name,tempo_lancio,classi)=>({id:name,type:"spell",name,attributes:{livello:3,scuola:"Abiurazione",tempo_lancio,durata:"Istantanea",concentrazione:"No",classi}});
const counter=spell("Controincantesimo","1 reazione","Mago, Stregone, Warlock"),dispel=spell("Dissolvi Magie","1 azione","Bardo, Chierico, Mago, Stregone, Druido, Warlock");
const catalog={edition:"2014",baseSpells:[counter,dispel]};
const entry=(name,level,roll="",extra={})=>({name,level,roll,...extra});
const event=(spells,extra={})=>({target:"Avversario",targetType:"creature",visibleCasting:true,spells,...extra});
const merge=(a,p)=>({...a,...p});
const a=()=>({...sandboxMultiCharacter([{classe:"Bardo",livello:5},{classe:"Mago",livello:10,sottoclasse:"Scuola di Abiurazione"}]),int:16,car:18,incantesimi:[{nome:counter.name,classe_incantatrice:"wizard",livello_incantesimo:3},{nome:dispel.name,classe_incantatrice:"wizard",livello_incantesimo:3},{nome:dispel.name,classe_incantatrice:"bard",livello_incantesimo:3}]});
test("Improved Abjuration uses real caster's ability and full proficiency from total level, not Jack of All Trades",()=>{
 const attrs=a(),v=event([entry("Protezione",6,7)],{caster:"bard"});
 const r=resolveDispelChecks(attrs,dispel,3,{catalog,dispelResolution:v});expect(r).toMatchObject({improved:true,caster:"Bardo",ended:1,entries:[{total:16,dc:16,success:true}]});
 expect(r.entries[0].parts).toEqual([{label:"carisma",value:4},{label:"Abiurazione Migliorata",value:5}]);
 expect(()=>resolveDispelChecks(attrs,dispel,3,{catalog,dispelResolution:{...v,caster:""}})).toThrow(/classe/);
 const earlier={...sandboxMultiCharacter([{classe:"Bardo",livello:5},{classe:"Mago",livello:9,sottoclasse:"Scuola di Abiurazione"}]),int:16,car:18,incantesimi:attrs.incantesimi};
 const lower=resolveDispelChecks(earlier,dispel,3,{catalog,dispelResolution:v});expect(lower.entries[0].parts).toContainEqual({label:"Factotum",value:2});expect(lower.ended).toBe(0);
});
test("Casting Counterspell spends the selected actual slot and reaction once, replenishes ward and records independent success",()=>{
 let attrs={...a(),interdizione_arcana_gioco:{version:1,hp:3}};
 const options={catalog,slot:3,reactionOutside:true,id:"counter",dispelResolution:event([entry("Incantesimo di 5°",5,7)])};
 const patch=activateSpell(attrs,counter,options);
 expect(patch.slot_incantesimi[3].usati).toBe(1);expect(patch.turno_gioco.reaction).toBe(true);
 expect(patch.turno_gioco.lastDispel).toMatchObject({slotLevel:4,ended:1,entries:[{total:15,dc:15,success:true}]});
 attrs=merge(attrs,patch);expect(abjurationWard(attrs).hp).toBe(11);expect(turnState(attrs).lastDispel.ended).toBe(1);
 expect(()=>activateSpell(attrs,counter,options)).toThrow(/Reazione/);
 const next=merge(attrs,nextRound(attrs));expect(turnState(next).lastDispel).toBeUndefined();
 expect(resolveDispelChecks(next,counter,5,{catalog,dispelResolution:event([entry("Incantesimo",5)])}).entries[0]).toMatchObject({automatic:true,total:null,success:true});
});
test("Dispel Magic handles each actual spell independently; normal abilities and advantage use actual dice",()=>{
 const attrs=a(),v=event([entry("Scudo",1),entry("Invisibilità superiore",4),entry("Globo",6,3,{externalMode:"advantage",second:10}),entry("Muro",8,5)],{caster:"wizard"});
 const r=resolveDispelChecks(attrs,dispel,4,{catalog,dispelResolution:v});
 expect(r.entries.map(e=>e.success)).toEqual([true,true,true,false]);expect(r.entries[2].total).toBe(18);
 expect(r.ended).toBe(3);
 expect(resolveDispelChecks(attrs,dispel,4,{catalog,dispelResolution:{...v,spells:[]}}).ended).toBe(0);
 expect(()=>resolveDispelChecks(attrs,counter,3,{catalog,dispelResolution:v})).toThrow(/incantesimi|classe/);
 expect(()=>resolveDispelChecks(attrs,counter,3,{catalog,dispelResolution:event([entry("Incantesimo",4,10)],{visibleCasting:false})})).toThrow(/bersaglio/);
 expect(()=>resolveDispelChecks(attrs,counter,3,{catalog,dispelResolution:event([entry("Incantesimo","",10)])})).toThrow(/livello/);
});
test("War Mage gains the exact successful count automatically, without duplicate manual confirmation",()=>{
 const attrs={...sandboxCharacter("Mago",6,"Magia della Guerra"),incantesimi:[dispel.name],int:18};
 const v=event([entry("Incantesimo basso",2),entry("Incantesimo alto",5,1)]);
 const p=activateSpell(attrs,dispel,{catalog,id:"dispel",dispelResolution:v});
 expect(powerSurgeInfo(merge(attrs,p)).available).toBe(powerSurgeInfo(attrs).available+1);
 expect(p.turno_gioco.lastDispel.ended).toBe(1);
 expect(()=>activateSpell(attrs,dispel,{catalog,id:"dispel",dispelResolution:v,powerSurgeEnded:2})).toThrow(/numero di impulsi/);
});
test("Unverified editable spell and non-counter/dispel school do not get automatic check or fake ward restoration",()=>{
 const attrs=a(),v=event([entry("Incantesimo",4,10)]);
 expect(dispelCheckPlan(attrs,counter,3,{catalog:{edition:"2014",baseSpells:[]}})).toBeNull();
 const conflict={...catalog,subclassSpells:[{...counter,attributes:{...counter.attributes,scuola:"Invocazione"}}]};
 expect(dispelCheckPlan(attrs,counter,3,{catalog:conflict})).toBeNull();
 expect(spellCastBlock(attrs,counter,{catalog:conflict,dispelResolution:v})).toMatch(/non verificate|riconosciuti/);
});
