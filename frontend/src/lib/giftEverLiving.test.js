import {multiclassComposition,applyClassFeature,classFeatures,featurePool} from './classFeatures';
import {familiarDistance,giftEverLiving} from './warlockInvocationFeatures';
import {setMonkOption,quickenedHealing} from './optionalMonk';
import {mercyHeal} from './mercyMonk';
import {registerHealerKit,applyHealer} from './healerFeat';
import {dwarvenDodge} from './racialTalentRules';
const base=classes=>{const a={...multiclassComposition(classes),regolamento:'2014',for:16,des:16,cos:14,int:12,sag:16,car:16,punti_ferita:80,pf_attuali:20,suppliche_conosciute:['gift-ever-living'],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{'warlock-pact':['chain']},short:false,long:false}};return {...a,...familiarDistance(a,{name:'Nox',distance:30})};};
const fighter=()=>base([{classe:'Guerriero',livello:3},{classe:'Warlock',livello:3}]);
const far=a=>({...a,...familiarDistance(a,{name:'Nox',distance:30.1})});
test('Second Wind uses d10 maximum only within 30 m of familiar; class level and independent resource retained',()=>{
 const a=fighter(),p=applyClassFeature(a,'second-wind',{});expect(giftEverLiving(a)).toBe(true);expect(p.pf_attuali).toBe('33');expect(p.turno_gioco.bonus).toBe(true);
 expect(featurePool({...a,...p},classFeatures(a).find(f=>f.id==='second-wind')).available).toBe(0);
 expect(()=>applyClassFeature(far(a),'second-wind',{})).toThrow();expect(applyClassFeature(far(a),'second-wind',{amount:2}).pf_attuali).toBe('25');
});
test('Quickened Healing and Hands of Healing maximize self only; Ki and action still spent',()=>{
 let a=base([{classe:'Monaco',livello:5,sottoclasse:'Via della Misericordia'},{classe:'Warlock',livello:3}]);a={...a,...setMonkOption(a,'healing',true)};
 expect(quickenedHealing(a,'').pf_attuali).toBe('29');expect(quickenedHealing(far(a),1).pf_attuali).toBe('24');
 expect(mercyHeal(a,{mode:'action',target:'self'}).pf_attuali).toBe('29');
 const external={mode:'action',target:'other',name:'Alleato',distance:1,touched:true,roll:2};expect(mercyHeal(a,external).misericordia_ultimo.heal).toBe(5);expect(()=>mercyHeal(a,{...external,roll:''})).toThrow();
});
test('Healer and Dwarven Fortitude maximize actual self healing dice, not other recipients',()=>{
 let a={...fighter(),razza:'Nano delle Colline',talenti:['Guaritore','Tempra Nanica']};a={...a,...registerHealerKit(a,5)};
 expect(applyHealer(a,{mode:'heal',target:'self'}).pf_attuali).toBe('36');expect(applyHealer(a,{mode:'heal',target:'other',name:'Alleato',distance:1,hitDice:4,dice:1}).guaritore_gioco.last.amount).toBe(9);
 expect(dwarvenDodge(a,{classId:'fighter'}).pf_attuali).toBe('32');expect(()=>dwarvenDodge(far(a),{classId:'fighter'})).toThrow();
});
test('Celestial and Dreams healing pools maximize self but not allies and spend actual dice',()=>{
 let a=base([{classe:'Warlock',livello:5,sottoclasse:'Il Celestiale'},{classe:'Druido',livello:4,sottoclasse:'Circolo dei Sogni'}]);
 for(const id of ['healing-light','dreams-balm']){const p=applyClassFeature(a,id,{dice:2,target:'self'});expect(p.pf_attuali).toBe('32');expect(featurePool({...a,...p},classFeatures(a).find(f=>f.id===id)).used).toBe(2);const q=applyClassFeature(a,id,{dice:2,target:'ally',amount:3,allyName:'Alleato',allyDistance:1,allyVisible:true});expect(q.ultimo_soccorso_classe.amount).toBe(3);}
});

test('Circle of Stars self Chalice and healing spell both maximize, external Chalice still rolls',()=>{
 const {activateStarryForm}=require('./starryForm'),{activateSpell,resolveStarryChalice}=require('./characterLivingCards'),{classSlots}=require('./classFeatures');
 let a=base([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Warlock',livello:3}]);a={...a,incantesimi:['Cura Ferite'],slot_incantesimi:classSlots(a),...activateStarryForm(a,'chalice')};
 const card={type:'spell',id:'cure',name:'Cura Ferite',attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No'}};
 const opts={id:'cure',healTarget:'self',healClass:'druid',chaliceTarget:'self',slot:0};
 expect(resolveStarryChalice(a,card,1,opts).amount).toBe(11);
 expect(resolveStarryChalice(a,card,1,{...opts,chaliceTarget:'ally',chaliceName:'Alleato',chaliceDistance:1,chaliceRoll:2}).amount).toBe(5);
 const p=activateSpell(a,card,opts);expect(p.pf_attuali).toBe('42');expect(p.turno_gioco.action).toBe(true);
 expect(()=>resolveStarryChalice(far(a),card,1,opts)).toThrow();
});
test('Redemption Protective Spirit still requires genuine end turn; its self healing die maximized',()=>{
 const {resolveCheck}=require('./checkRules'),{protectiveSpirit}=require('./redemptionPaladin');
 let a=base([{classe:'Paladino',livello:15,sottoclasse:'Giuramento di Redenzione'},{classe:'Warlock',livello:3}]);a={...a,...resolveCheck(a,{kind:'initiative',roll:10}).patch};
 expect(protectiveSpirit(a,{endTurn:true}).pf_attuali).toBe('33');expect(()=>protectiveSpirit(a,{endTurn:false})).toThrow();expect(()=>protectiveSpirit(far(a),{endTurn:true})).toThrow();
});
test('Chef maximizes only self meal die after real Hit Die expenditure',()=>{
 const {restGame}=require('./characterPlay'),{chefMeal}=require('./skillChefFeats');let a={...fighter(),talenti:['Cuoco']};a={...a,...restGame(a,'breve'),dadi_vita_spesi:{fighter:1}};
 const input={ingredients:true,tools:true,targets:[{name:'Io',self:true,ate:true,hitDieSpent:true},{name:'Alleato',self:false,ate:true,hitDieSpent:true,roll:2}]};
 const p=chefMeal(a,input);expect(p.pf_attuali).toBe('28');expect(p.cuoco_gioco.groups.map(x=>x.healing)).toEqual([8,2]);expect(()=>chefMeal(far(a),input)).toThrow();
});
test('Undying healing options maximize actual healing, not the triggering death save',()=>{
 const {defyDeath,indestructibleLife}=require('./undeadPatrons');const a=base([{classe:'Warlock',livello:14,sottoclasse:"L'Imperituro"},{classe:'Guerriero',livello:1}]);
 expect(defyDeath(a,{trigger:'save',successful:true}).pf_attuali).toBe('30');expect(()=>defyDeath(a,{trigger:'save',successful:false})).toThrow();expect(indestructibleLife(a,{}).pf_attuali).toBe('42');expect(()=>indestructibleLife(far(a),{})).toThrow();
});
test('Alchemist healing elixir maximizes only real self healing, never its temporary HP dice',()=>{
 const {brewElixir,consumeElixir}=require('./artificerSpecialties'),{classState}=require('./classFeatures');
 let a={...base([{classe:'Artefice',livello:9,sottoclasse:'Alchimista'},{classe:'Warlock',livello:3}]),int:18,equipaggiamento:['Strumenti da Alchimista','Fiala']};a={...a,privilegi_classe_gioco:{...classState(a),long:true}};
 a={...a,...brewElixir(a,{mode:'free',die:1})};const p=consumeElixir(a,{id:1,target:'Me stesso',self:true,tempRoll:3});
 expect(p.pf_attuali).toBe('32');expect(p.pf_temporanei).toBe('7');expect(p.alchimista_gioco.last).toMatchObject({amount:12,temporary:7});
 expect(()=>consumeElixir(far(a),{id:1,target:'Me stesso',self:true,tempRoll:3})).toThrow();
 const q=consumeElixir(a,{id:1,target:'Alleato',externalDrink:true,healingRoll:2,tempRoll:3});expect(q.pf_attuali).toBeUndefined();expect(q.alchimista_gioco.last.amount).toBe(6);
});
test('Crown shared d6 is maximized only for the Warlock/Paladin recipient, not allies',()=>{
 const {turnTheTide}=require('./crownOathbreaker');const a=base([{classe:'Paladino',livello:3,sottoclasse:'Giuramento della Corona'},{classe:'Warlock',livello:3}]);
 const self={target:'Me stesso',self:true},other={target:'Alleato',self:false,hears:true,distance:3,current:10,max:40};
 const p=turnTheTide(a,{targets:[self,other],roll:2});expect(p.pf_attuali).toBe('29');expect(p.corona_gioco.lastTide.events.map(r=>r.amount)).toEqual([9,5]);
 expect(turnTheTide(a,{targets:[self]}).pf_attuali).toBe('29');expect(()=>turnTheTide(a,{targets:[self,other]})).toThrow();expect(()=>turnTheTide(far(a),{targets:[self]})).toThrow();
});
test('Tale of the Angel maximizes 2 actual inspiration dice only for self',()=>{
 const {chooseSpiritFocus,spiritTaleRoll,spiritTaleConfer}=require('./spiritsBard');const {nextRound}=require('./characterLivingCards');
 let a=base([{classe:'Bardo',livello:14,sottoclasse:'Collegio degli Spiriti'},{classe:'Warlock',livello:3}]);a={...a,...chooseSpiritFocus(a,{focus:'candela',held:true})};a={...a,...spiritTaleRoll(a,{rolls:[5,5],choiceNumber:11})};a={...a,...nextRound(a)};
 expect(spiritTaleConfer(a,{target:{self:true}}).pf_attuali).toBe('43');expect(()=>spiritTaleConfer(far(a),{target:{self:true}})).toThrow();
 const p=spiritTaleConfer(a,{target:{self:false,name:'Alleato',distance:3,visible:true},rolls:[2,3]});expect(p.collegio_spiriti_gioco.last.heal).toBe(8);expect(p.pf_attuali).toBeUndefined();
});
test('Arcane Jolt heals self at maximum without doubling healing on a critical hit',()=>{
 const {recordClassAttack}=require('./combatActions'),{gameClassContexts}=require('./classFeatures'),{arcaneJolt}=require('./artificerArmorSmith');
 const sword={id:'s',name:'Spada lunga',category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente',source:{edition:'2014'}},catalog={edition:'2014',classes:[{name:'Artefice',source:{edition:'2014'},progression:[]}],subclasses:[{name:'Fabbro da Battaglia',parent:'Artefice',source:{edition:'2014'},progression:[{level:5,label:'Attacco Extra'}]}],weapons:[sword]};
 let a={...base([{classe:'Artefice',livello:9,sottoclasse:'Fabbro da Battaglia'},{classe:'Warlock',livello:3}]),int:18,equipaggiamento:[{nome:'Spada lunga',magico:true}]};
 a={...a,...recordClassAttack(a,gameClassContexts(a)[0],catalog,{weaponId:'s',mode:'melee',roll:'normal',outcome:'hit',naturalRoll:20,target:'other',nearbyEnemy:false,ability:'int',smithTarget:'Orco'})};
 const p=arcaneJolt(a,{source:'attack:0',effect:'heal',target:'Me stesso',self:true,distance:3,visible:true});expect(p.pf_attuali).toBe('32');expect(p.fabbro_battaglia_gioco.lastJolt).toMatchObject({amount:12,dice:2});
 expect(()=>arcaneJolt(far(a),{source:'attack:0',effect:'heal',target:'Me stesso',self:true,distance:3,visible:true})).toThrow();
 expect(arcaneJolt(a,{source:'attack:0',effect:'heal',target:'Alleato',self:false,distance:3,visible:true,roll:3}).fabbro_battaglia_gioco.lastJolt.amount).toBe(3);
});
test('Stored Cure Wounds maximizes self healing even when an independent ally uses the item',()=>{
 const {storeSpell,produceStoredSpell}=require('./artificerBase'),{classState}=require('./classFeatures');
 const c={type:'spell',id:'cure',name:'Cura Ferite',attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No'}},catalog={edition:'2014',baseSpells:[c],baseSpellAccess:[{name:c.name,spellLevel:1,classes:['artificer']}]};
 let a={...base([{classe:'Artefice',livello:11},{classe:'Warlock',livello:3}]),int:18,equipaggiamento:['Arnesi da Scasso']};a={...a,privilegi_classe_gioco:{...classState(a),long:true}};a={...a,...storeSpell(a,{item:'inventory:0',spell:c.name},catalog)};
 const p=produceStoredSpell(a,{holder:'Alleato',self:false,held:true,healTarget:'Me stesso'},catalog);expect(p.pf_attuali).toBe('32');expect(p.turno_gioco).toBeUndefined();expect(p.incantesimo_custodito_gioco.uses).toBe(1);
 expect(()=>produceStoredSpell(far(a),{holder:'Alleato',self:false,held:true,healTarget:'Me stesso'},catalog)).toThrow();
});
