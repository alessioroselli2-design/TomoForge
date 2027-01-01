import {warCasterSpellOption,warCasterReactionPlan,warCasterReachOptions} from './warCasterReaction';
import {spellCastingTime,spellCastBlock,activateSpell} from './characterLivingCards';
import {turnState} from './turnActions';
const source={edition:'2014',title:'Manuale del Giocatore',page:242};
const spell=(name,id,level,range,attack,targetCount=1,up=false)=>({id:'reference:'+id,reference_ids:[id],referenceOnly:true,type:'spell',name,source,attributes:{livello:level,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:range,bersagli_massimi:targetCount,bersagli_solo_creature:name!=='Dardo di Fuoco',bersagli_aumento_slot:up,attacco_incantesimo:attack,tipi_danno:[name==='Infliggi Ferite'?'necrotico':'fuoco'],infligge_danno:true,danno_dadi_verificati:{count:level===0?1:3,sides:10,up:level===0?0:1,fixed:0,mode:'attack'},casting_components_verified:{verbal:true,somatic:true,material:false,materialExempt:true}}});
const fire=spell('Dardo di Fuoco','fire',0,'36 m','ranged'),touch=spell('Infliggi Ferite','touch',1,'Contatto','melee'),area=spell('Palla di Fuoco','area',3,'45 m',null,4,true);
const up=spell('Blocca Persone','up',2,'18 m',null,1,true);
const whip={id:'whip',name:'Frusta',source,category:'guerra_mischia',damageDice:'1d4',damageType:'tagliente',properties:'Accurata, Portata'};
const catalog={edition:'2014',classes:[{name:'Mago',source},{name:'Guerriero',source},{name:'Chierico',source}],weapons:[whip],baseSpells:[fire,touch,area,up],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:['wizard'],coreIndexed:true},{name:touch.name,spellLevel:1,classes:['cleric'],coreIndexed:true},{name:area.name,spellLevel:3,classes:['wizard'],coreIndexed:true},{name:up.name,spellLevel:2,classes:['wizard','cleric'],coreIndexed:true}]};
const base={classe:'Mago',sottoclasse:'',regolamento:'2014',livello:5,livelli_classi:[{classe:'Mago',livello:4,sottoclasse:''},{classe:'Guerriero',livello:1,sottoclasse:''}],for:14,des:14,cos:14,int:16,sag:16,car:12,punti_ferita:40,pf_attuali:35,talenti:['Incantatore da Guerra'],incantesimi:[{nome:fire.name,classe_incantatrice:'wizard',livello_incantesimo:0,reference_id:'fire'}]};
const a={...base,turno_gioco:{...turnState(base),action:true}};
const trigger={target:'Goblin',reach:'1.5',distance:'1.5',hostile:true,visible:true,leavesReach:true,ownMovement:true,noTeleport:true,disengaged:false,targetSeesYou:true,targetIncapacitated:false};
const opt={catalog,id:'wc-react',warCaster:trigger,reactionOutside:true,spellAugment:{target:'Goblin',caster:'wizard',targetCreature:true,natural:19,second:8,ac:16,extra:0,mode:'normal'}};
test('real War Caster reaction uses no action, must target provoking creature and applies actual close-range disadvantage',()=>{
 expect(warCasterSpellOption(a,fire,opt,spellCastingTime(fire))).toMatchObject({level:0,range:36,reaches:[1.5],ranged:true});
 expect(warCasterReactionPlan(a,fire,opt,spellCastingTime(fire))).toMatchObject({target:'Goblin',outside:true,adjacentThreat:true});
 expect(spellCastBlock(a,fire,opt)).toBe('');
 const p=activateSpell(a,fire,opt);
 expect(p.turno_gioco).toMatchObject({action:true,reaction:true,lastWarCasterReaction:{target:'Goblin',outside:true},lastSpellAugment:{target:'Goblin',natural:8,total:14,outcome:'miss',adjacentThreat:true,roll:'disadvantage'}});
 expect(p).not.toHaveProperty('slot_incantesimi');
 expect(spellCastBlock({...a,...p},fire,opt)).toMatch(/Reazione già utilizzata/i);
});
test('trigger, target, time and slot are constrained by rule; Sentinel can bypass disengage only',()=>{
 for(const patch of [{hostile:false},{visible:false},{ownMovement:false},{leavesReach:false},{noTeleport:false},{disengaged:true},{distance:3},{reach:3}]){
  expect(()=>warCasterReactionPlan(a,fire,{...opt,warCaster:{...trigger,...patch}},spellCastingTime(fire))).toThrow();
 }
 expect(()=>warCasterReactionPlan(a,fire,{...opt,spellAugment:{...opt.spellAugment,target:'Altro'}},spellCastingTime(fire))).toThrow(/soltanto la creatura/);
 expect(()=>warCasterReactionPlan(a,fire,{...opt,spellAugment:{...opt.spellAugment,unseenTarget:true}},spellCastingTime(fire))).toThrow();
 expect(warCasterReactionPlan({...a,talenti:[...a.talenti,'Sentinella']},fire,{...opt,warCaster:{...trigger,disengaged:true}},spellCastingTime(fire)).disengaged).toBe(true);
 expect(warCasterSpellOption(a,area,opt,spellCastingTime(area))).toBeNull();
 expect(warCasterSpellOption(a,up,{...opt,slotLevel:3},spellCastingTime(up))).toBeNull();
 expect(()=>warCasterReactionPlan(a,fire,{...opt,metamagic:'twinned'},spellCastingTime(fire))).toThrow();
 expect(()=>warCasterReactionPlan(a,fire,{...opt,ritual:true},spellCastingTime(fire))).toThrow();
 expect(warCasterSpellOption({...a,talenti:[]},fire,opt,spellCastingTime(fire))).toBeNull();
 expect(warCasterReachOptions({...a,equipaggiamento:['Frusta']},catalog)).toEqual([1.5]);
 expect(warCasterReachOptions({...a,equipaggiamento:['Frusta'],equipaggiamento_attivo:{main:{card_id:'whip',type:'weapon',name:'Frusta'}}},catalog)).toEqual([1.5,3]);
 const ranged={...whip,id:'bow',name:'Arco Lungo',category:'guerra_distanza',properties:'Portata 45 m'};expect(warCasterReachOptions({...a,equipaggiamento:['Arco Lungo'],equipaggiamento_attivo:{main:{card_id:'bow',type:'weapon',name:'Arco Lungo'}}},{...catalog,weapons:[ranged]})).toEqual([1.5]);
});
test('real leveled touch spell spends exactly one shared slot with a reaction and no extra action',()=>{
 const b={...base,classe:'Chierico',livelli_classi:[{classe:'Chierico',livello:4,sottoclasse:''},{classe:'Guerriero',livello:1,sottoclasse:''}],incantesimi:[{nome:touch.name,classe_incantatrice:'cleric',livello_incantesimo:1,reference_id:'touch'}],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'}]};
 const options={...opt,id:'wc-touch',spellAugment:{target:'Goblin',caster:'cleric',targetCreature:true,natural:15,ac:15,extra:0,mode:'normal'},damageRolls:{0:3,1:4,2:5}};
 expect(spellCastBlock(b,touch,options)).toBe('');
 const p=activateSpell(b,touch,options);
 expect(p.turno_gioco).toMatchObject({reaction:true,action:false,lastWarCasterReaction:{target:'Goblin',outside:true},lastSpellAugment:{outcome:'hit',total:21}});
 expect(p.slot_incantesimi[0].usati).toBe(1);
 expect(p.turno_gioco.lastSpellDamage.total).toBe(12);
});
test('War Caster may direct every verified Eldritch Blast beam at the one triggering creature; outside-turn restrictions and proximity apply',()=>{
 const beam={...fire,id:'reference:beam',reference_ids:['beam'],name:'Deflagrazione Occulta',attributes:{...fire.attributes,bersagli_massimi:undefined,tipi_danno:['forza'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'}}};
 const cat={...catalog,classes:[...catalog.classes,{name:'Warlock',source}],baseSpells:[...catalog.baseSpells,beam],baseSpellAccess:[...catalog.baseSpellAccess,{name:beam.name,spellLevel:0,classes:['warlock'],coreIndexed:true}]};
 const b={...base,classe:'Warlock',livello:7,livelli_classi:[{classe:'Warlock',livello:5,sottoclasse:''},{classe:'Guerriero',livello:2,sottoclasse:''}],car:18,incantesimi:[{nome:beam.name,classe_incantatrice:'warlock',livello_incantesimo:0,reference_id:'beam'}],suppliche_conosciute:['agonizing','repelling','grasp-hadar']};
 const row=(first,second,rolls)=>({name:'Goblin',distance:1.5,first,second,ac:15,extra:0,mode:'normal',rolls,hexRolls:[]});
 const opts={catalog:cat,id:'wc-beams',warCaster:trigger,reactionOutside:true,eldritchBeams:[row(19,7,[]),row(17,12,[6])]};
 expect(spellCastBlock(b,beam,opts)).toBe('');
 const p=activateSpell(b,beam,opts);
 expect(p.turno_gioco).toMatchObject({reaction:true,action:false,lastWarCasterReaction:{target:'Goblin',rays:2}});
 expect(p.turno_gioco.lastEldritchBeams.map(r=>[r.name,r.outcome,r.force])).toEqual([['Goblin','miss',0],['Goblin','hit',10]]);
 expect(spellCastBlock(b,beam,{...opts,eldritchBeams:[opts.eldritchBeams[0],{...opts.eldritchBeams[1],name:'Altro'}]})).toMatch(/stessa creatura/);
 expect(spellCastBlock(b,beam,{...opts,eldritchBeams:[opts.eldritchBeams[0],{...opts.eldritchBeams[1],pull:true}]})).toMatch(/Hadar/i);
});
test('War Caster may direct every verified Scorching Ray against one creature, consumes one slot, not the action',()=>{
 const ray={...fire,id:'reference:ray',reference_ids:['ray'],name:'Raggio Rovente',attributes:{...fire.attributes,livello:2,bersagli_massimi:undefined,tipi_danno:['fuoco'],scuola:'Invocazione',danno_dadi_verificati:{count:2,sides:6,up:0,fixed:0,mode:'attack',per:'ray'}}};
 const cat={...catalog,baseSpells:[...catalog.baseSpells,ray],baseSpellAccess:[...catalog.baseSpellAccess,{name:ray.name,spellLevel:2,classes:['wizard'],coreIndexed:true}]};
 const b={...a,incantesimi:[{nome:ray.name,classe_incantatrice:'wizard',livello_incantesimo:2,reference_id:'ray'}],slot_incantesimi:[{livello:2,totale:3,usati:0,recupero:'lungo'}]};
 const row=(first,second,rolls)=>({name:'Goblin',distance:1.5,first,second,ac:15,extra:0,mode:'normal',rolls,hexRolls:[]});
 const opts={catalog:cat,id:'wc-rays',warCaster:trigger,reactionOutside:true,scorchingRays:[row(20,10,[2,3]),row(15,1,[]),row(12,12,[4,5])]};
 expect(spellCastBlock(b,ray,opts)).toBe('');
 const p=activateSpell(b,ray,opts);
 expect(p.turno_gioco).toMatchObject({action:true,reaction:true,lastWarCasterReaction:{target:'Goblin',rays:3},lastSpellDamage:{total:14}});
 expect(p.slot_incantesimi[0].usati).toBe(1);
 expect(spellCastBlock(b,ray,{...opts,scorchingRays:[opts.scorchingRays[0],{...opts.scorchingRays[1],distance:3},opts.scorchingRays[2]]})).toMatch(/stessa creatura/);
});

test('Distant touch spell uses the actual active reach, consumes one point and one slot, not the action',()=>{
 const cat={...catalog,classes:[...catalog.classes,{name:'Stregone',source}],baseSpellAccess:[...catalog.baseSpellAccess.filter(r=>r.name!==touch.name),{name:touch.name,spellLevel:1,classes:['cleric'],coreIndexed:true}]};
 const b={...base,classe:'Chierico',livello:7,livelli_classi:[{classe:'Chierico',livello:4,sottoclasse:''},{classe:'Stregone',livello:3,sottoclasse:''}],car:16,metamagia_conosciuta:['distant'],equipaggiamento:['Frusta'],equipaggiamento_attivo:{main:{card_id:'whip',type:'weapon',name:'Frusta'}},incantesimi:[{nome:touch.name,classe_incantatrice:'cleric',livello_incantesimo:1,reference_id:'touch'}],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'}]};
 const o={...opt,catalog:cat,id:'wc-distant',warCaster:{...trigger,reach:3,distance:3},metamagic:'distant',spellAugment:{target:'Goblin',caster:'cleric',targetCreature:true,natural:15,ac:15,extra:0,mode:'normal',distance:3},damageRolls:{0:3,1:4,2:5}};
 expect(warCasterSpellOption(b,touch,o,spellCastingTime(touch))).toMatchObject({range:9,reaches:[1.5,3]});
 expect(spellCastBlock(b,touch,{...o,metamagic:''})).toMatch(/portata/);
 expect(spellCastBlock({...b,metamagia_conosciuta:[]},touch,o)).toMatch(/portata/);
 expect(spellCastBlock(b,touch,{...o,spellAugment:{...o.spellAugment,distance:1.5}})).toMatch(/distanza del tiro/);
 expect(spellCastBlock(b,touch,o)).toBe('');
 const p=activateSpell(b,touch,o),after={...b,...p};
 expect(turnState(after)).toMatchObject({reaction:true,action:false,lastWarCasterReaction:{target:'Goblin',distance:3,reach:3,outside:true},lastSpellDamage:{total:12}});
 expect(after.slot_incantesimi[0].usati).toBe(1);
 const {classFeatures,featurePool}=require('./classFeatures'),f=classFeatures(after).find(r=>r.id==='sorcery');expect(featurePool(after,f).available).toBe(2);
});
test('single-spell War Caster outside a personal turn does not grant Genie Wrath or Grave Touch',()=>{
 const {chooseGenie}=require('./geniePatron'),{formOfDread}=require('./undeadPatrons'),{multiclassComposition}=require('./classFeatures');
 const cat={...catalog,classes:[...catalog.classes,{name:'Warlock',source},{name:'Stregone',source}],baseSpellAccess:[...catalog.baseSpellAccess.map(r=>r.name===fire.name?{...r,classes:['wizard','sorcerer']}:r)]};
 const seed={...base,...multiclassComposition([{classe:'Warlock',livello:6,sottoclasse:'Il Genio'},{classe:'Stregone',livello:1,sottoclasse:''}]),livello:7,car:18,incantesimi:[{nome:fire.name,classe_incantatrice:'sorcerer',livello_incantesimo:0,reference_id:'fire'}]};
 const genie={...seed,...chooseGenie(seed,{type:'efreeti',shape:'ring'})};
 const o={...opt,catalog:cat,id:'wc-genie',spellAugment:{...opt.spellAugment,caster:'sorcerer',natural:18,second:16},damageRolls:{0:5,1:6}};
 expect(spellCastBlock(genie,fire,o)).toBe('');
 const out=activateSpell(genie,fire,o);expect(out.turno_gioco.lastSpellDamage.total).toBe(11);expect(out.turno_gioco.genieWrath).toBeFalsy();
 const own=activateSpell(genie,fire,{...o,reactionOutside:false});expect(own.turno_gioco.genieWrath).toBe(true);expect(own.turno_gioco.lastSpellDamage.genieWrath).toMatchObject({amount:3,type:'fuoco'});
 const undeadSeed={...seed,...multiclassComposition([{classe:'Warlock',livello:6,sottoclasse:'Il Non Morto'},{classe:'Stregone',livello:1,sottoclasse:''}])};
 const undead={...undeadSeed,...formOfDread(undeadSeed,{roll:4})};
 expect(spellCastBlock(undead,fire,{...o,graveTouch:true,damageRolls:{0:5,1:6,2:7}})).toMatch(/Contaminazione Tombale/);
 const accepted=activateSpell(undead,fire,{...o,graveTouch:true,reactionOutside:false,damageRolls:{0:5,1:6,2:7}});expect(accepted.turno_gioco.lastSpellDamage).toMatchObject({damageType:'necrotico',total:18});
});
