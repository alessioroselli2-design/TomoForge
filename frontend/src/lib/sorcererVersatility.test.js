import {sorcererVersatilityOptions,sorcererVersatilityPatch} from './sorcererVersatility';
import {versatileCantripOptions,versatileCantripPatch} from './versatileCantripRules';
import {abilityAdvancePatch} from './abilityAdvance';
import {multiclassComposition} from './classFeatures';
const src={edition:'2014',title:'Fixture'},spell=(id,name)=>({id:'reference:'+id,reference_ids:[id],name,source:src,type:'spell',attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}}),fire=spell('fire','Dardo di Fuoco'),ray=spell('ray','Raggio di Gelo'),light=spell('light','Luce');
const catalog={edition:'2014',baseSpells:[fire,ray,light],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:['sorcerer','wizard']},{name:ray.name,spellLevel:0,classes:['sorcerer','wizard']},{name:light.name,spellLevel:0,classes:['sorcerer','wizard']}],feats:[]};
const row=(s,id)=>({nome:s.name,reference_id:s.reference_ids[0],classe_incantatrice:id,livello_incantesimo:0});
const a={for:12,des:14,cos:14,int:16,sag:12,car:16,punti_ferita:50,pf_attuali:45,regolamento:'2014',...multiclassComposition([{classe:'Stregone',livello:3,sottoclasse:'Discendenza Draconica'},{classe:'Mago',livello:4,sottoclasse:'Scuola di Invocazione'}]),talenti:[{nome:'Adepto di Metamagia',automazione:'metamagic-adept'}],metamagia_conosciuta:['quickened','subtle'],metamagia_talento:['empowered','distant'],incantesimi:[row(fire,'sorcerer'),row(ray,'wizard')]};
const base={livello:8,punti_ferita:'56',pf_attuali:'51'};
test('actual Sorcerer ASI allows one class Metamagic replacement independent of feat; no wrong source or dual class swap',()=>{
 const p=sorcererVersatilityOptions(a,'Stregone',4);expect(p.from.map(r=>r.id)).toEqual(['quickened','subtle']);expect(p.to.map(r=>r.id)).not.toContain('empowered');
 const b=abilityAdvancePatch(a,base,{name:'Stregone',level:4,catalog,choice:{mode:'scores',first:'car',second:'car',sorcererMetaFrom:'subtle',sorcererMetaTo:'careful',metaFrom:'empowered',metaTo:'twinned'}});expect(b.metamagia_conosciuta).toEqual(['quickened','careful']);expect(b.metamagia_talento).toEqual(['twinned','distant']);expect(b.car).toBe('18');
 for(const c of [{sorcererMetaFrom:'empowered',sorcererMetaTo:'careful'},{sorcererMetaFrom:'subtle',sorcererMetaTo:'distant'},{sorcererMetaFrom:'subtle',sorcererMetaTo:'careful',cantripFrom:'0',cantripTo:'ray'}])expect(()=>sorcererVersatilityPatch(a,'Stregone',4,c)).toThrow();
 expect(()=>abilityAdvancePatch(a,base,{name:'Stregone',level:4,catalog,choice:{mode:'scores',first:'car',second:'car',sorcererMetaFrom:'subtle',sorcererMetaTo:'careful',metaFrom:'empowered',metaTo:'careful'}})).toThrow();expect(()=>sorcererVersatilityPatch(a,'Mago',5,{sorcererMetaFrom:'subtle',sorcererMetaTo:'careful'})).toThrow();
});
test('cantrip replacement affects only actual class-learned Sorcerer cantrip, same-name Wizard source remains intact',()=>{
 expect(versatileCantripOptions(a,catalog,'Stregone',4).from).toEqual([{index:'0',name:fire.name}]);const b=versatileCantripPatch(a,catalog,'Stregone',4,{cantripFrom:'0',cantripTo:'ray'});expect(b.incantesimi).toEqual([row(ray,'sorcerer'),row(ray,'wizard')]);expect(()=>versatileCantripPatch(a,catalog,'Stregone',4,{cantripFrom:'1',cantripTo:'light'})).toThrow();
});
test('a Sorcerer origin bonus cantrip is not the ordinary class-learned cantrip',()=>{
 const mind=spell('mind','Scheggia della Mente'),cat={...catalog,baseSpells:[...catalog.baseSpells,mind],baseSpellAccess:[...catalog.baseSpellAccess,{name:mind.name,spellLevel:0,classes:['sorcerer']}],spellAccess:[{id:'ab-bonus',name:mind.name,parent:'Stregone',subclass:'Mente Aberrante',spellLevel:0,classLevel:1,mode:'prepared',originBonus:true,source:{title:'Tasha',edition:'2014',verification:'owner_table_visual_20261231'}}]};
 const b={...a,sottoclasse:'Mente Aberrante',livelli_classi:a.livelli_classi.map(r=>r.classe==='Stregone'?{...r,sottoclasse:'Mente Aberrante'}:r),incantesimi:[...a.incantesimi,row(mind,'sorcerer')]};
 expect(versatileCantripOptions(b,cat,'Stregone',4).from.map(r=>r.name)).not.toContain(mind.name);expect(()=>versatileCantripPatch(b,cat,'Stregone',4,{cantripFrom:'2',cantripTo:'light'})).toThrow();
});
test('optional class-list cantrip is available only with campaign opt-in, not an ordinary default feat list',()=>{
 const optional=spell('optional','Lama Rombante'),cat={...catalog,baseSpells:[...catalog.baseSpells,optional],baseSpellAccess:[...catalog.baseSpellAccess,{name:optional.name,spellLevel:0,classes:['wizard'],optionalClasses:['sorcerer']}]};
 expect(versatileCantripOptions(a,cat,'Stregone',4).to.map(r=>r.id)).not.toContain('optional');
 const b={...a,privilegi_classe_gioco:{version:1,active:{},marks:{},items:{'optional-spell-lists':['tasha']},short:false,long:false}};
 expect(versatileCantripOptions(b,cat,'Stregone',4).to.map(r=>r.id)).toContain('optional');expect(versatileCantripPatch(b,cat,'Stregone',4,{cantripFrom:'0',cantripTo:'optional'}).incantesimi[0]).toEqual(row(optional,'sorcerer'));
});
