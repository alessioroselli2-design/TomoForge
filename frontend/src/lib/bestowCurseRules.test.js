import {activateSpell,nextRound,activeEffects} from './characterLivingCards';
import {restGame} from './characterPlay';
import {multiclassComposition,gameClassContexts} from './classFeatures';
import {signCurseEffects,signCurseDamage,curseTargetTurn,signCurseIncomingCheck,curseExternalRoll,removeSignCurseTarget} from './bestowCurseRules';
import {checkRollMode} from './checkRules';
import {recordClassAttack} from './combatActions';
import {actionBlock} from './turnActions';
const spell={id:'curse',type:'spell',name:'Scagliare Maledizione',attributes:{livello:3,scuola:'Necromanzia',tempo_lancio:'1 azione',durata:'Concentrazione, fino a 1 minuto',concentrazione:'Sì',gittata:'Contatto',tiro_salvezza:'Saggezza'}};
const catalog={edition:'2014',classes:[{name:'Guerriero',source:{edition:'2014'},progression:[]},{name:'Warlock',source:{edition:'2014'},progression:[]}],baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:3,classes:['wizard','cleric'],coreIndexed:true}]};
const base=level=>({...multiclassComposition([{classe:'Warlock',livello:level,sottoclasse:'L’Immondo'},{classe:'Guerriero',livello:2}]),livello:level+2,regolamento:'2014',car:18,for:14,des:14,cos:14,int:12,sag:12,punti_ferita:60,pf_attuali:60,velocita:'9 m',suppliche_conosciute:['sign-ill-omen'],slot_incantesimi:[{livello:Math.ceil(level/2),totale:2,usati:0,recupero:'breve'}]});
const save=(name,total=12,self=false)=>({name,total,distance:0,self,touched:true,legendaryResistance:false});const m=(a,p)=>({...a,...p}),cast=(a,mode='ability',targets=[save('Orco')],extra={})=>activateSpell(a,spell,{catalog,id:'curse',invocation:true,signCurse:{mode,ability:'des',targets},...extra});
test('Pact Curse exact duration by actual slot, fifth slot does not replace existing concentration; Wisdom success no lingering effect',()=>{for(const [level,rounds,conc] of [[5,10,true],[7,100,true],[9,4800,false]]){let a=m(base(level),cast(base(level)));expect(signCurseEffects(a)[0]).toMatchObject({remaining_rounds:rounds,concentration:conc});expect(a.slot_incantesimi[0].usati).toBe(1);}const a={...base(9),effetti_attivi:[{id:'old',name:'Benedizione',kind:'spell',mode:'rounds',remaining_rounds:10,concentration:true,note:'',duration_label:'1 minuto'}]};const p=cast(a);expect(p.effetti_attivi.map(r=>r.id)).toEqual(['old','curse']);expect(p.effetti_attivi[0].concentration).toBe(true);expect(signCurseEffects(m(base(9),cast(base(9),'ability',[save('Orco',20)])))).toHaveLength(0);let used=m(base(9),cast(base(9)));expect(()=>cast(m(used,restGame(used,'breve')))).toThrow();});
test('Ability curse applies to self Dexterity checks/saves and not other scores; action curse repeats at start and loses action only',()=>{let a=m(base(9),cast(base(9),'ability',[save('Te stesso',10,true)]));expect(checkRollMode(a,{kind:'save',ability:'des'}).mode).toBe('disadvantage');expect(checkRollMode(a,{kind:'ability',ability:'for'}).mode).toBe('normal');a=m(base(9),cast(base(9),'action',[save('Te stesso',10,true)]));a=m(a,nextRound(a));expect(actionBlock(a,'action')).toMatch(/inizio turno/);expect(()=>nextRound(a)).toThrow();a=m(a,curseTargetTurn(a,'curse',{target:'Te stesso',turn:2,total:10,legendaryResistance:false,confirmTurn:true}));expect(actionBlock(a,'action')).toMatch(/persa/);expect(actionBlock(a,'bonus')).toBe('');a=m(a,nextRound(a));a=m(a,curseTargetTurn(a,'curse',{target:'Te stesso',turn:3,total:17,legendaryResistance:false,confirmTurn:true}));expect(actionBlock(a,'action')).toBe('');});
test('External mode checks actual roll; extra necrotic die and critical two dice; removal ends only target',()=>{let a=m(base(9),cast(base(9),'attack'));expect(()=>signCurseIncomingCheck(a,{target:'Orco',mode:'advantage'})).toThrow();expect(()=>signCurseIncomingCheck(a,{target:'Orco',mode:'normal',otherAdvantage:true})).not.toThrow();expect(curseExternalRoll(a,'curse',{target:'Orco',kind:'attack',confirmRoll:true,first:12,second:4,modifier:3,dc:14,otherAdvantage:false,againstCaster:true}).turno_gioco.lastCurseRoll.total).toBe(7);a=m(base(9),cast(base(9),'damage'));expect(signCurseDamage(a,{target:'Orco',hit:true,rolls:[5,4],critical:true,defense:'resistant'})).toMatchObject({damage:4,raw:9});expect(()=>signCurseDamage(a,{target:'Orco',hit:true,rolls:[5],critical:true})).toThrow();a=m(a,nextRound(a));const p=recordClassAttack(a,gameClassContexts(a).find(c=>c.id==='fighter'),catalog,{weaponId:'unarmed',mode:'melee',roll:'normal',outcome:'hit',target:'other',targetCreature:true,nearbyEnemy:false,channel:'action',signCurseTarget:'Orco',signCurseRolls:[6]});expect(p.turno_gioco.attacks[0].signCurseDamage.damage).toBe(6);expect(removeSignCurseTarget(a,'curse','Orco',{removeCurse:true}).effetti_attivi).toHaveLength(0);});

test('Ordinary Cleric Wizard curse keeps actual class DC at all high slot tiers, including permanent ninth',()=>{
 const a={...base(9),...multiclassComposition([{classe:'Chierico',livello:9},{classe:'Mago',livello:9}]),livello:18,sag:18,int:14,suppliche_conosciute:[],incantesimi:[{nome:spell.name,classe_incantatrice:'cleric',livello_incantesimo:3},{nome:spell.name,classe_incantatrice:'wizard',livello_incantesimo:3}]};
 const c={...catalog,classes:[{name:'Chierico',source:{edition:'2014'},progression:[]},{name:'Mago',source:{edition:'2014'},progression:[]}]};
 const options={catalog:c,id:'ordinary-curse',signCurse:{mode:'ability',ability:'des',targets:[save('Orco',16)]}};
 for(const [tier,rounds,conc] of [[3,10,true],[4,100,true],[5,4800,false],[6,4800,false],[7,14400,false],[8,14400,false],[9,null,false]]){
  const b={...a,slot_incantesimi:[{livello:tier,totale:1,usati:0,recupero:'lungo'}]};
  expect(()=>activateSpell(b,spell,options)).toThrow(/classe effettiva/);
  const p=activateSpell(b,spell,{...options,curseCaster:'cleric'});expect(p.slot_incantesimi[0].usati).toBe(1);
  expect(p.effetti_attivi[0]).toMatchObject({mode:tier===9?'manual':'rounds',remaining_rounds:rounds,concentration:conc,sign_curse:{dc:18,caster:'cleric',slotLevel:tier}});
  const q=activateSpell(b,spell,{...options,curseCaster:'wizard'});expect(q.turno_gioco.lastSignCurse.dc).toBe(16);expect(q.effetti_attivi??[]).toHaveLength(0);
 }
});

test('Ordinary upcast curse stops occupying concentration only from fifth and ninth survives rest until removal',()=>{
 const a={...base(9),...multiclassComposition([{classe:'Chierico',livello:9},{classe:'Mago',livello:9}]),livello:18,sag:18,int:14,suppliche_conosciute:[],incantesimi:[{nome:spell.name,classe_incantatrice:'cleric',livello_incantesimo:3}]};
 const c={...catalog,classes:[{name:'Chierico',source:{edition:'2014'},progression:[]},{name:'Mago',source:{edition:'2014'},progression:[]}]};
 const prior={id:'prior',kind:'spell',name:'Benedizione',concentration:true,mode:'rounds',remaining_rounds:10,note:'',duration_label:'1 minuto'};
 const options={catalog:c,id:'ordinary-permanent',signCurse:{mode:'damage',targets:[save('Orco',10)]}};
 const withTier=tier=>({...a,effetti_attivi:[prior],slot_incantesimi:[{livello:tier,totale:1,usati:0,recupero:'lungo'}]});
 expect(()=>activateSpell(withTier(4),spell,options)).toThrow(/Concentrazione già occupata/);
 const fifth=m(withTier(5),activateSpell(withTier(5),spell,options));expect(fifth.effetti_attivi.map(r=>r.id)).toEqual(['prior','ordinary-permanent']);expect(fifth.effetti_attivi[1].concentration).toBe(false);
 let ninth=m(withTier(9),activateSpell(withTier(9),spell,options));ninth=m(ninth,restGame(ninth,'lungo'));expect(signCurseEffects(ninth)[0].mode).toBe('manual');expect(signCurseEffects(ninth)[0].remaining_rounds).toBeNull();
 ninth=m(ninth,removeSignCurseTarget(ninth,'ordinary-permanent','Orco',{removeCurse:true}));expect(signCurseEffects(ninth)).toHaveLength(0);
});
