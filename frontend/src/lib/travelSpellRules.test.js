import {travelSpellProfile,travelSpellCast,travelSelfBonuses,validTravelSpellEffect} from './travelSpellRules';
import {activateSpell,nextRound,activeEffects,endEffect,spellCastBlock} from './characterLivingCards';
import {currentWalkingSpeed} from './effectiveMovement';
import {movementDeclaredModes} from './classMovementSpeed';
import {resolveCheck,passiveSkillCheck} from './checkRules';
import {classSlots} from './classFeatures';
const source={title:'Manuale del Giocatore',edition:'2014',page:260};
const long={id:'reference:long',type:'spell',name:'Passo Veloce',reference_ids:['long'],source,attributes:{livello:1,tempo_lancio:'1 azione',durata:'1 ora',concentrazione:false,gittata:'Contatto',scuola:'Trasmutazione',bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:true}};
const trace={id:'reference:trace',type:'spell',name:'Passare Senza Tracce',reference_ids:['trace'],source:{...source,page:259},attributes:{livello:2,tempo_lancio:'1 azione',durata:'Concentrazione, fino a 1 ora',concentrazione:null,gittata:'Incantatore',scuola:'Abiurazione'}};
const c={edition:'2014',baseSpells:[long,trace],baseSpellAccess:[long,trace].map(r=>({name:r.name,spellLevel:r.attributes.livello,classes:['druid'],coreIndexed:true}))};
const raw={classe:'Druido',sottoclasse:'Circolo delle Stelle',livello:5,regolamento:'2014',for:12,des:14,cos:14,int:12,sag:16,car:10,velocita:'9 m, nuotare 6 m',punti_ferita:40,pf_attuali:40,incantesimi:[...c.baseSpells.map(r=>({nome:r.name,reference_id:r.reference_ids[0],classe_incantatrice:'druid',livello_incantesimo:r.attributes.livello,preparato:true}))]};
const a={...raw,slot_incantesimi:classSlots(raw)},o={catalog:c,id:'long',slot:'auto'},m=(a,p)=>({...a,...p}),self={self:true};
test('verified travel effects use actual recipient choices and actual slot level; distant and twinned have exact caps',()=>{
 expect(travelSpellProfile(long,c)).toMatchObject({kind:'longstrider',bonus:3});expect(travelSpellProfile(trace,c)).toMatchObject({kind:'trace',bonus:10});expect(travelSpellProfile(long,{edition:'2014'})).toBeNull();
 expect(spellCastBlock(a,long,{...o})).toMatch(/scegli le creature/i);expect(()=>travelSpellCast(a,long,1,{...o,travelTargets:[self,{self:false,name:'Alleato',touched:true}]})).toThrow(/una creatura/);
 expect(travelSpellCast(a,long,2,{...o,travelTargets:[self,{self:false,name:'Alleato',touched:true}]}).targets).toHaveLength(2);
 expect(travelSpellCast(a,long,1,{...o,metamagic:'twinned',travelTargets:[self,{self:false,name:'Alleato',touched:true}]}).twin).toBe(true);
 expect(()=>travelSpellCast(a,long,2,{...o,metamagic:'twinned',travelTargets:[self,{self:false,name:'Alleato',touched:true}]})).toThrow();
 expect(travelSpellCast(a,long,1,{...o,metamagic:'distant',travelTargets:[{self:false,name:'Alleato',distance:9}]})).toMatchObject({distant:true,targets:[{distance:9}]});expect(()=>travelSpellCast(a,long,1,{...o,metamagic:'distant',travelTargets:[{self:false,name:'Alleato',distance:10}]})).toThrow();
 expect(()=>travelSpellCast(a,trace,2,{...o,travelTargets:[self,{self:false,name:'Alleato',distance:10}]})).toThrow(/9 m/);expect(()=>travelSpellCast(a,trace,2,{...o,travelTargets:[self,self]})).toThrow();
});
test('Longstrider effect +3m to positive speeds, never stacks, respects exhaustion and end of effect; ally-only does not alter self',()=>{
 const p=activateSpell(a,long,{...o,travelTargets:[self]});let b=m(a,p);expect(activeEffects(b)[0]).toMatchObject({travel_spell:{kind:'longstrider',targets:[{self:true,name:'Te stesso',distance:0}]}});expect(currentWalkingSpeed(b)).toBe(12);expect(movementDeclaredModes(b).swim).toBe(9);expect(currentWalkingSpeed({...b,indebolimento:'2'})).toBe(6);expect(currentWalkingSpeed({...b,indebolimento:'5'})).toBe(0);
 b=m(b,nextRound(b));b=m(b,activateSpell(b,long,{...o,id:'long2',travelTargets:[self]}));expect(currentWalkingSpeed(b)).toBe(12);
 const other=m(a,activateSpell(a,long,{...o,travelTargets:[{self:false,name:'Alleato',touched:true}]}));expect(currentWalkingSpeed(other)).toBe(9);
 const old={...a,effetti_attivi:activeEffects(b).map(({travel_spell,...e})=>e)};expect(currentWalkingSpeed(old)).toBe(9);expect(validTravelSpellEffect({...activeEffects(b)[0],name:'Falsa Velocità'})).toBe(false);
 expect(currentWalkingSpeed(m(m(b,endEffect(b,'long')),endEffect(m(b,endEffect(b,'long')),'long2')))).toBe(9);
});
test('trace selected self gives stealth bonus, passive/active, concentration loss and ally-only do not retain it',()=>{
 const withTrace=m(a,activateSpell(a,trace,{...o,id:'trace',travelTargets:[self,{self:false,name:'Alleato',distance:6}]}));expect(travelSelfBonuses(withTrace)).toEqual({speed:0,stealth:10,magicalTrackingOnly:true});
 expect(resolveCheck(withTrace,{kind:'skill',skill:'Furtività',roll:10}).total).toBe(resolveCheck(a,{kind:'skill',skill:'Furtività',roll:10}).total+10);expect(passiveSkillCheck(withTrace,'Furtività').total).toBe(passiveSkillCheck(a,'Furtività').total+10);expect(resolveCheck(withTrace,{kind:'skill',skill:'Percezione',roll:10}).total).toBe(resolveCheck(a,{kind:'skill',skill:'Percezione',roll:10}).total);
 const ended=m(withTrace,endEffect(withTrace,'trace'));expect(travelSelfBonuses(ended).stealth).toBe(0);
 const ally=m(a,activateSpell(a,trace,{...o,id:'ally',travelTargets:[{self:false,name:'Alleato',distance:9}]}));expect(travelSelfBonuses(ally).stealth).toBe(0);
});
test('Gift of the Depths Water Breathing chooses ten actual willing visible targets, no slot and long-rest recharge',()=>{
 const {multiclassComposition}=require('./classFeatures'),{restGame}=require('./characterPlay'),{waterBreathingActive}=require('./travelSpellRules'),{elapsedActivityPatch}=require('./characterLivingCards');
 const water={id:'reference:water',reference_ids:['water'],type:'spell',name:'Respirare Sott’Acqua',source,attributes:{livello:3,tempo_lancio:'1 azione',durata:'24 ore',concentrazione:false,gittata:'9 m',scuola:'Trasmutazione',rituale:true}},cat={...c,baseSpells:[water],invocationSpells:[water],baseSpellAccess:[{name:water.name,spellLevel:3,classes:['druid','wizard'],coreIndexed:true}]};
 const b={...raw,...multiclassComposition([{classe:'Warlock',livello:5},{classe:'Guerriero',livello:2}]),incantesimi:[],suppliche_conosciute:['gift-depths'],slot_incantesimi:[{livello:3,totale:2,usati:0,recupero:'breve',origine:'tf:pact'}]},ally={self:false,name:'Alleato',distance:9,willing:true,visible:true};
 const opts={catalog:cat,id:'gift-water',invocation:true,travelTargets:[self,ally]};expect(travelSpellProfile(water,cat)).toMatchObject({kind:'water',level:3});expect(travelSpellCast(b,water,3,opts).targets).toEqual([{self:true,name:'Te stesso',distance:0},{...ally}]);
 for(const row of [{...ally,distance:9.1},{...ally,willing:false},{...ally,visible:false}])expect(()=>travelSpellCast(b,water,3,{...opts,travelTargets:[row]})).toThrow();
 expect(()=>travelSpellCast(b,water,3,{...opts,travelTargets:Array.from({length:11},(_,i)=>({...ally,name:'Amico '+i}))})).toThrow();expect(()=>travelSpellCast(b,water,3,{...opts,metamagic:'twinned'})).toThrow();expect(travelSpellCast(b,water,3,{...opts,metamagic:'distant',travelTargets:[{...ally,distance:18}]}).distant).toBe(true);
 const p=activateSpell(b,water,opts),next={...b,...p};expect(p.slot_incantesimi).toBeUndefined();expect(next.suppliche_gioco.used).toEqual(['gift-depths']);expect(activeEffects(next)[0]).toMatchObject({remaining_rounds:14400,concentration:false,travel_spell:{kind:'water'}});expect(waterBreathingActive(next)).toBe(true);expect(waterBreathingActive({...next,...elapsedActivityPatch(next,14400)})).toBe(false);
 const short={...next,...restGame(next,'breve')};expect(spellCastBlock(short,water,{...opts,id:'blocked'})).toMatch(/riposo lungo/i);const longRest={...short,...restGame(short,'lungo')};expect(longRest.suppliche_gioco.used).toEqual([]);expect(spellCastBlock(longRest,water,{...opts,id:'again'})).toBeFalsy();
 const external={...b,...activateSpell(b,water,{...opts,travelTargets:[ally]})};expect(waterBreathingActive(external)).toBe(false);
});
