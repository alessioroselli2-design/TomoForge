import {abilityAdvancePatch,verifiedAdvanceFeats} from './abilityAdvance';
import {spellClassCandidates} from './classFeatures';
import {spellTrainingClassOptions,spellTrainingOptions,spellSniperPlan,configureSpellTraining} from './spellTrainingFeats';
import {spellSniperInfo,spellSniperRangeCard,sniperTargetAC} from './spellSniperRules';
import {knownSpell,spellCastBlock,spellAttackAugmentPlan,spellAttackAugment,activateSpell} from './characterLivingCards';
import {eldritchBeamPlan,resolveEldritchBeams} from './eldritchBeams';
const src={edition:'2014',title:'Manuale del Giocatore',page:166};
const spell=(id,name,attack,gittata='36 m',profile={count:1,sides:10,up:0,fixed:0,mode:'attack'})=>({id,name,type:'spell',source:src,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata,attacco_incantesimo:attack,danno_dadi_verificati:profile}});
const spark=spell('spark','Dardo di Fuoco','ranged'),touch=spell('touch','Stretta Folgorante','melee','Contatto'),light=spell('light','Luce','none','Contatto'),blast=spell('blast','Deflagrazione Occulta','ranged','36 m',{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'});
const catalog={edition:'2014',feats:[{id:'sniper',name:'Cecchino Magico',source:src}],baseSpells:[spark,touch,light,blast],baseSpellAccess:[{name:spark.name,spellLevel:0,classes:['wizard','sorcerer']},{name:touch.name,spellLevel:0,classes:['wizard','sorcerer']},{name:light.name,spellLevel:0,classes:['wizard','cleric']},{name:blast.name,spellLevel:0,classes:['warlock']}]};
const a={classe:'Mago',livello:3,regolamento:'2014',int:16,car:14,cos:14,punti_ferita:20,pf_attuali:20};
const base={livello:4,punti_ferita:'26',pf_attuali:'26',bonus_competenza:2};
const advance=(cls,id)=>({...a,...abilityAdvancePatch(a,base,{name:'Mago',level:4,catalog,choice:{mode:'feat',feat:'sniper',trainingClass:cls,trainingCantrips:[id]}})});
 test('feat prerequisites, exact class list and attack-only selectable cantrip',()=>{
 expect(verifiedAdvanceFeats(a,catalog)).toHaveLength(1);
 expect(verifiedAdvanceFeats({...a,classe:'Guerriero'},catalog)).toHaveLength(0);
 expect(spellTrainingClassOptions(catalog,'spell-sniper').map(r=>r.id)).toEqual(['sorcerer','warlock','wizard']);
 expect(spellTrainingOptions(catalog,'wizard',0,false,true).map(r=>r.id)).toEqual(['spark','touch']);
 expect(()=>advance('wizard','light')).toThrow();expect(()=>advance('wizard','blast')).toThrow();
 const b=advance('warlock','blast');expect(knownSpell(b,blast,{catalog})).toBe(true);expect(spellSniperPlan(b,blast,{catalog})).toMatchObject({ability:'car',attack:4,dc:12});
 expect(spellClassCandidates(b,blast,0,{catalog}).map(c=>c.id)).toEqual(['feat-spell-sniper']);
 expect(spellCastBlock(b,blast,{catalog,slot:'auto'})).toBe('');
 const other=configureSpellTraining({...a,talenti:['Cecchino Magico']},0,{trainingClass:'wizard',trainingCantrips:['spark']},catalog);expect(other.talenti[0].trucchetti_talento[0].id).toBe('spark');
 });
 test('source independence if same cantrip comes from class and two feats',()=>{
 const b=advance('sorcerer','spark');const x={...b,incantesimi:[{nome:spark.name,classe_incantatrice:'wizard',livello_incantesimo:0}],talenti:[...b.talenti,{nome:'Iniziato Alla Magia',classe_talento:'wizard',trucchetti_talento:[{name:spark.name,level:0}]}]};
 const opts={catalog};expect(spellClassCandidates(x,spark,0,opts).map(c=>c.id)).toEqual(['wizard','feat-magic-initiate','feat-spell-sniper']);
 expect(spellCastBlock(x,spark,opts)).toMatch(/fonte effettiva/);
 expect(spellClassCandidates(x,spark,0,{catalog,mentalCastSource:'feat-spell-sniper'})).toMatchObject([{id:'feat-spell-sniper',attack:4}]);
 });
 test('numeric attack range and distant stack, touch unchanged, total cover blocks',()=>{
 const b=advance('wizard','spark');expect(spellSniperRangeCard(b,spark,{catalog}).attributes.gittata).toBe('72 m');
 expect(spellSniperInfo(b,spark,{catalog,metamagic:'distant'})).toMatchObject({meters:144,ignoreCover:true});
 expect(spellSniperRangeCard(b,touch,{catalog}).attributes.gittata).toBe('Contatto');expect(spellSniperInfo(b,touch,{catalog}).ignoreCover).toBe(false);
 expect(spellSniperInfo(b,light,{catalog})).toBeNull();expect(spellSniperInfo(b,spark,{})).toBeNull();
 const edited={...spark,attributes:{...spark.attributes,gittata:'999 m'}};expect(spellSniperRangeCard(b,edited,{catalog}).attributes.gittata).toBe('72 m');
 const info=spellSniperInfo(b,spark,{catalog});expect(sniperTargetAC(info,{distance:72,cover:'three-quarters'},15)).toBe(15);
 expect(()=>sniperTargetAC(info,{distance:73,cover:'none'},15)).toThrow(/distanza/);expect(()=>sniperTargetAC(info,{distance:36,cover:'full'},15)).toThrow(/totale/);
 });
 test('actual spell attack and damage use the unmodified base AC with partial cover and reject a blocked target',()=>{
 const b=advance('wizard','spark');const spellAugment={caster:'feat-spell-sniper',target:'Orco',natural:'10',ac:'14',distance:'70',cover:'three-quarters',mode:'normal',extra:'0'};
 const opts={catalog,spellAugment,id:'cast',slot:'auto',damageRolls:{0:7}};
 expect(spellAttackAugmentPlan(b,spark,0,opts).sniper.meters).toBe(72);
 expect(spellAttackAugment(b,spark,0,opts).outcome).toBe('hit');
 expect(spellCastBlock(b,spark,opts)).toBe('');expect(activateSpell(b,spark,opts).turno_gioco.lastSpellDamage.total).toBe(7);
 expect(spellCastBlock(b,spark,{...opts,spellAugment:{...spellAugment,cover:'full'}})).toMatch(/copertura totale/);
 });
 test('feat cantrip Eldritch Blast supports independent rays without warlock entry, with range and partial cover',()=>{
 const b={...advance('warlock','blast'),classe:'Guerriero',livello:5};const o={catalog};
 const plan=eldritchBeamPlan(b,blast,o);expect(plan).toMatchObject({count:2,distance:72,attack:5,sniper:true,agonizing:0});
 const row={name:'Orco',distance:71,first:12,ac:16,cover:'half',rolls:[5],hexRolls:[]};
 expect(resolveEldritchBeams(b,blast,{...o,eldritchBeams:[row,row]}).total).toBe(10);
 expect(()=>resolveEldritchBeams(b,blast,{...o,eldritchBeams:[row,{...row,cover:'full'}]})).toThrow();
 });
