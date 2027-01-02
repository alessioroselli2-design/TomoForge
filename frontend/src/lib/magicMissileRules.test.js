import {magicMissilePlan,resolveMagicMissiles,verifiedMagicMissile,validMagicMissileRecord} from './magicMissileRules';
import {multiclassComposition,classFeatures,featurePool} from './classFeatures';
import {spellCastBlock,activateSpell,spellCastingTime} from './characterLivingCards';
import {warCasterSpellOption} from './warCasterReaction';
import {turnState} from './turnActions';
const source={edition:'2014',title:'Manuale del Giocatore',page:228};
const card={id:'reference:missile',reference_ids:['missile'],referenceOnly:true,type:'spell',name:'Dardo Incantato',source,attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'36 m',scuola:'Invocazione',tipi_danno:['forza'],infligge_danno:true,casting_components_verified:{verbal:true,somatic:true,material:false,materialExempt:true},magic_missile_verified:{base:3,up:1,sides:4,fixed:1,rangeMeters:36,simultaneous:true}}};
const catalog={edition:'2014',classes:[{name:'Mago',source},{name:'Stregone',source},{name:'Guerriero',source}],baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:['wizard','sorcerer'],coreIndexed:true}]};
const known={nome:card.name,classe_incantatrice:'wizard',livello_incantesimo:1,reference_id:'missile'};
const a={...multiclassComposition([{classe:'Mago',livello:4},{classe:'Stregone',livello:3}]),regolamento:'2014',int:16,car:16,for:10,des:14,cos:14,sag:12,punti_ferita:50,pf_attuali:50,talenti:['Incantatore da Guerra'],metamagia_conosciuta:['distant','empowered'],incantesimi:[known],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'},{livello:2,totale:3,usati:0,recupero:'lungo'}]};
const target=(name,darts,patch={})=>({name,darts,distance:18,visible:true,totalCover:false,shield:false,defense:'normal',...patch});
const opt={catalog,id:'missile-demo',slot:1,magicMissiles:{targets:[target('Goblin',2),target('Orco',2,{shield:true})],mode:'shared',rolls:[3]}};
test('verified upcast four simultaneous darts, no attack roll, Shield blocks only its actual wearer and one slot is spent',()=>{
(expect(magicMissilePlan(a,card,2,opt)).toMatchObject({count:4,range:36,slotLevel:2}));
 const r=resolveMagicMissiles(a,card,2,opt);expect(r.results.map(v=>[v.name,v.darts,v.raw,v.damage])).toEqual([['Goblin',2,8,8],['Orco',2,8,0]]);expect(r.total).toBe(8);
 expect(spellCastBlock(a,card,opt)).toBe('');const next={...a,...activateSpell(a,card,opt)};expect(next.slot_incantesimi.map(r=>r.usati)).toEqual([0,1]);expect(turnState(next)).toMatchObject({action:true,reaction:false,lastMagicMissiles:{castId:'missile-demo',count:4,total:8},lastSpellDamage:{total:8,outcome:'damage'}});expect(turnState(next).lastSpellAugment).toBeUndefined();
 expect(()=>turnState({...next,turno_gioco:{...next.turno_gioco,lastMagicMissiles:{...next.turno_gioco.lastMagicMissiles,total:99}}})).toThrow(/Registro Dardo/);
});
test('reject invisible, total cover, excess range, duplicate targets, bad allocations, forged profile and multi-target separate dice',()=>{
 for(const row of [target('Goblin',2,{visible:false}),target('Goblin',2,{totalCover:true}),target('Goblin',2,{distance:37}),target('Goblin',1)])expect(()=>resolveMagicMissiles(a,card,2,{...opt,magicMissiles:{...opt.magicMissiles,targets:[row,opt.magicMissiles.targets[1]]}})).toThrow();
 expect(()=>resolveMagicMissiles(a,card,2,{...opt,magicMissiles:{...opt.magicMissiles,targets:[target('Goblin',2),target('goblin',2)]}})).toThrow();
 expect(()=>resolveMagicMissiles(a,card,2,{...opt,magicMissiles:{...opt.magicMissiles,mode:'individual',rolls:[1,2,3,4]}})).toThrow(/condiviso/i);
 expect(verifiedMagicMissile(card,{...catalog,baseSpells:[]})).toBeNull();
 expect(verifiedMagicMissile(card,{...catalog,subclassSpells:[{...card,attributes:{...card.attributes,magic_missile_verified:{...card.attributes.magic_missile_verified,base:4}}}]})).toBeNull();
});
test('single creature actual separate dice, force defense, and all shielded requires no damage dice',()=>{
 const o={...opt,slot:0,magicMissiles:{targets:[target('Goblin',3,{defense:'resistant'})],mode:'individual',rolls:[1,2,4]}};
 const r=resolveMagicMissiles(a,card,1,o);expect(r.results[0]).toMatchObject({dartDamage:[2,3,5],raw:10,damage:5});expect(validMagicMissileRecord({...r,castId:'a'})).toBe(true);
 expect(resolveMagicMissiles(a,card,1,{...o,magicMissiles:{targets:[target('Goblin',3,{shield:true})],mode:'shared',rolls:[]}}).total).toBe(0);
});
test('War Caster uses exactly one reaction and slot, every dart on the actual visible hostile creature with no ranged attack disadvantage',()=>{
 const b={...a,turno_gioco:{...turnState(a),action:true}},trigger={target:'Goblin',reach:'1.5',distance:'1.5',hostile:true,visible:true,leavesReach:true,ownMovement:true,noTeleport:true,disengaged:false};
 const o={...opt,warCaster:trigger,reactionOutside:true,magicMissiles:{targets:[target('Goblin',4,{distance:1.5})],rolls:[2]}};
 expect(warCasterSpellOption(b,card,{...o,slotLevel:2},spellCastingTime(card))).toMatchObject({multi:'missile',ranged:false,attacks:false});
 expect(spellCastBlock(b,card,{...o,magicMissiles:null})).toMatch(/dardi/);
 expect(spellCastBlock(b,card,{...o,magicMissiles:opt.magicMissiles})).toMatch(/dardi/);
 expect(spellCastBlock(b,card,o)).toBe('');const c={...b,...activateSpell(b,card,o)};expect(turnState(c)).toMatchObject({action:true,reaction:true,lastWarCasterReaction:{target:'Goblin',darts:4,outside:true,adjacentThreat:false},lastMagicMissiles:{total:12}});expect(c.slot_incantesimi[1].usati).toBe(1);
});
test('Distant range and Empowered shared d4 use the actual point cost and replace the old roll',()=>{
 const o={...opt,metamagic:'distant',empowered:true,magicMissiles:{targets:[target('Goblin',2,{distance:60}),target('Orco',2,{distance:50})],mode:'shared',rolls:[4],rerolls:{0:1}}};
 expect(spellCastBlock(a,card,o)).toBe('');const c={...a,...activateSpell(a,card,o)},f=classFeatures(c).find(x=>x.id==='sorcery');expect(featurePool(c,f).available).toBe(1);expect(turnState(c).lastMagicMissiles).toMatchObject({range:72,original:[4],final:[1],rerolled:1,total:8});
 expect(()=>resolveMagicMissiles(a,card,2,{...o,empowered:false})).toThrow(/Potenziato/);
});

test('Evocation bonus follows the actual Wizard class and one damage roll; a Sorcerer cast does not receive it',()=>{
 const b={...a,...multiclassComposition([{classe:'Mago',livello:10,sottoclasse:'Scuola di Invocazione'},{classe:'Stregone',livello:3}]),int:18,incantesimi:[known,{...known,classe_incantatrice:'sorcerer'}]};
 const targets=[target('Goblin',4,{distance:6})];const shared={...opt,magicMissiles:{targets,rolls:[1],caster:'wizard'}};
 expect(magicMissilePlan(b,card,2,shared)).toMatchObject({evocation:true,evocationBonus:4,caster:'wizard'});
 expect(resolveMagicMissiles(b,card,2,shared).total).toBe(24);
 const individual={...shared,magicMissiles:{targets,mode:'individual',rolls:[1,2,3,4],bonusIndex:2,caster:'wizard'}};
 expect(resolveMagicMissiles(b,card,2,individual)).toMatchObject({evocationBonus:4,evocationIndex:2,total:18,results:[{dartDamage:[2,3,8,5]}]});
 expect(resolveMagicMissiles(b,card,2,{...shared,magicMissiles:{...shared.magicMissiles,caster:'sorcerer'}}).total).toBe(8);
 expect(()=>resolveMagicMissiles(b,card,2,{...shared,magicMissiles:{...shared.magicMissiles,caster:''}})).toThrow(/classe effettiva/);
});
test("Overchannel applies to every actual Wizard missile, shared or individual, with one use and recoil per cast",()=>{
 const {nextRound}=require("./characterLivingCards"),{restGame}=require("./characterPlay"),{overchannelUses}=require("./overchannelState");
 const b={...a,...multiclassComposition([{classe:"Mago",livello:14,sottoclasse:"Scuola di Invocazione"},{classe:"Stregone",livello:3}]),int:18,incantesimi:[known,{...known,classe_incantatrice:"sorcerer"}],resistenze:["Necrotico"]};
 const first={...opt,overchannel:true,overchannelCaster:"wizard",magicMissiles:{targets:[target("Goblin",2),target("Orco",2,{shield:true})],mode:"shared",rolls:[],caster:"wizard"}};
 expect(magicMissilePlan(b,card,2,first)).toMatchObject({maximized:true,overchannel:{uses:0,recoilDice:0,validCaster:true},evocationBonus:4});
 const p=activateSpell(b,card,first);expect(p.slot_incantesimi[1].usati).toBe(1);expect(p.turno_gioco).toMatchObject({lastMagicMissiles:{total:18,final:[4]},lastOverchannel:{uses:1,damage:0}});
 const current={...b,...p,...nextRound({...b,...p})};
 const second={...first,id:"missile-2",overchannelRolls:[3,3,3,3],magicMissiles:{targets:[target("Goblin",4)],mode:"individual",rolls:[],caster:"wizard",bonusIndex:2}};
 expect(spellCastBlock(current,card,{...second,overchannelRolls:[]})).toMatch(/4d12/);
 const q=activateSpell(current,card,second);expect(q).toMatchObject({pf_attuali:"38",saturazione_magica_gioco:{uses:2},turno_gioco:{lastMagicMissiles:{total:24,final:[4,4,4,4]},lastOverchannel:{uses:2,damage:12}}});
 expect(q.slot_incantesimi[1].usati).toBe(2);
 expect(overchannelUses({...current,...q,...restGame({...current,...q},"lungo")})).toBe(0);
});
test("Overchannel missile source and actual dice are not guessed or mixed with other class",()=>{
 const b={...a,...multiclassComposition([{classe:"Mago",livello:14,sottoclasse:"Scuola di Invocazione"},{classe:"Stregone",livello:3}]),incantesimi:[known,{...known,classe_incantatrice:"sorcerer"}]};
 const o={...opt,overchannel:true,overchannelCaster:"wizard",magicMissiles:{targets:[target("Goblin",4)],mode:"shared",rolls:[],caster:"wizard"}};
 expect(()=>resolveMagicMissiles(b,card,2,{...o,magicMissiles:{...o.magicMissiles,caster:"sorcerer"}})).toThrow(/Saturazione/);
 expect(()=>resolveMagicMissiles(b,card,2,{...o,magicMissiles:{...o.magicMissiles,rolls:[4]}})).toThrow(/nessun dado/);
 expect(()=>resolveMagicMissiles(b,card,2,{...o,magicMissiles:null})).toThrow(/assegna i dardi/);
 expect(()=>resolveMagicMissiles(b,card,6,{...o,magicMissiles:{...o.magicMissiles,targets:[target("Goblin",8)]}})).toThrow(/Saturazione/);
 expect(()=>resolveMagicMissiles(b,card,2,{...o,empowered:true})).toThrow(/Potenziato/);
});
