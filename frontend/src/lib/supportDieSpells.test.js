import {supportDieProfile,supportDieCast,supportDieAvailable,supportDieUse} from './supportDieSpells';
import {activateSpell,activeEffects,spellCastBlock} from './characterLivingCards';
import {resolveCheck,resolveConcentrationSave,passiveSkillCheck} from './checkRules';
import {changeVitals,pendingConcentration} from './characterPlay';
const src={title:'Manuale del Giocatore',edition:'2014',page:240},spell=(name,id,school,page)=>({name,id:'reference:'+id,type:'spell',reference_ids:[id],source:{...src,page},attributes:{livello:0,tempo_lancio:'1 azione',gittata:'Contatto',durata:'Concentrazione, fino a 1 minuto',concentrazione:true,scuola:school,bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:false}});
const guide=spell('Guida','guide','Divinazione',240),resist=spell('Resistenza','resist','Abiurazione',270),catalog={edition:'2014',baseSpells:[guide,resist],baseSpellAccess:[guide,resist].map(r=>({name:r.name,spellLevel:0,classes:['druid'],coreIndexed:true}))};
const a={classe:'Druido',sottoclasse:'Circolo delle Stelle',livello:5,regolamento:'2014',for:12,des:14,cos:14,int:12,sag:16,car:10,punti_ferita:40,pf_attuali:40,incantesimi:[guide,resist].map(r=>({nome:r.name,reference_id:r.reference_ids[0],classe_incantatrice:'druid',livello_incantesimo:0,preparato:true}))};
const m=(a,p)=>({...a,...p}),opt={catalog,id:'guide',supportTargets:[{self:true}]};
test('verified support spells choose real willing targets and honor range and twinned targeting',()=>{
 expect(supportDieProfile(guide,catalog)).toMatchObject({kind:'guidance',check:'ability'});expect(supportDieProfile(resist,catalog)).toMatchObject({kind:'resistance',check:'save'});
 expect(spellCastBlock(a,guide,{catalog})).toMatch(/consenziente/);
 expect(()=>supportDieCast(a,guide,guide,{...opt,supportTargets:[{self:false,name:'Alleato',willing:false,touched:true}]})).toThrow(/consenziente/);
 expect(supportDieCast(a,guide,guide,{...opt,metamagic:'distant',supportTargets:[{self:false,name:'Alleato',willing:true,distance:9}]}).range).toBe(9);
 expect(()=>supportDieCast(a,guide,guide,{...opt,metamagic:'distant',supportTargets:[{self:false,name:'Alleato',willing:true,distance:10}]})).toThrow(/gittata/);
 expect(supportDieCast(a,guide,guide,{...opt,metamagic:'twinned',supportTargets:[{self:true},{self:false,name:'Alleato',willing:true,touched:true}]}).twin).toBe(true);
 expect(supportDieCast(a,guide,{...guide,attributes:{...guide.attributes,gittata:'18 m'}},{...opt,supportTargets:[{self:false,name:'Alleato',willing:true,distance:18}]}).range).toBe(18);
});
test('Guidance applies the real d4 once to any chosen ability check, not passive or saves; effect and concentration consumed',()=>{
 let b=m(a,activateSpell(a,guide,opt));expect(activeEffects(b)[0]).toMatchObject({support_die:{kind:'guidance',targets:[{self:true,name:'Te stesso',distance:0}]}});expect(supportDieAvailable(b,'skill')?.id).toBe('guide');expect(supportDieAvailable(b,'save')).toBeNull();
 const input={kind:'skill',skill:'Furtività',roll:9};expect(passiveSkillCheck(b,'Furtività')).toEqual(passiveSkillCheck(a,'Furtività'));const no=resolveCheck(b,input);expect(no.patch.effetti_attivi).toBeUndefined();
 const res=resolveCheck(b,{...input,supportDieRoll:4});expect(res.total).toBe(no.total+4);expect(res.parts).toContainEqual({label:'Guida',value:4});expect(res.patch.effetti_attivi).toEqual([]);
 b=m(b,res.patch);expect(()=>resolveCheck(b,{...input,supportDieRoll:4})).toThrow(/trucchetto/);
 const other=m(a,activateSpell(a,guide,{...opt,supportTargets:[{self:false,name:'Alleato',willing:true,touched:true}]}));expect(supportDieAvailable(other,'skill')).toBeNull();expect(()=>supportDieUse(other,'skill',3)).toThrow();
 const initiative=m(a,activateSpell(a,guide,opt));expect(resolveCheck(initiative,{kind:'initiative',roll:10,supportDieRoll:2}).parts).toContainEqual({label:'Guida',value:2});
});
test('Resistance on a real concentration saving throw ends the spell and clears pending events even on a success',()=>{
 let b=m(a,activateSpell(a,resist,{...opt,id:'resist'}));b=m(b,changeVitals(b,'damage',5));expect(pendingConcentration(b)).toHaveLength(1);
 expect(supportDieAvailable(b,'save')?.kind).toBe('resistance');expect(supportDieAvailable(b,'skill')).toBeNull();
 const r=resolveConcentrationSave(b,{roll:6,supportDieRoll:3});expect(r).toMatchObject({total:11,dc:10,success:true,concentrationEnded:true,patch:{effetti_attivi:[],prove_concentrazione:[]}});
 const fail=resolveConcentrationSave(b,{roll:1,supportDieRoll:1});expect(fail.success).toBe(false);expect(fail.patch.effetti_attivi).toEqual([]);expect(fail.patch.prove_concentrazione).toEqual([]);
 expect(()=>resolveConcentrationSave(b,{roll:10,supportDieRoll:5})).toThrow(/d4/);
 b=m(b,r.patch);expect(pendingConcentration(b)).toEqual([]);expect(supportDieAvailable(b,'save')).toBeNull();
});
