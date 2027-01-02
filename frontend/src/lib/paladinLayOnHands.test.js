import {layOnHandsPlan,layCureOptions} from './paladinLayOnHands';
import {classFeatures,featurePool,applyClassFeature,multiclassComposition} from './classFeatures';
import {restGame} from './characterPlay';
const base={for:16,des:14,cos:14,int:12,sag:12,car:16,punti_ferita:50,pf_attuali:30,regolamento:'2014',razza:'Umano'};
const a={...base,...multiclassComposition([{classe:'Paladino',livello:2},{classe:'Guerriero',livello:8,sottoclasse:'Campione'}])};
const condition=(id,name)=>({id,name,kind:'condition',mode:'manual',concentration:false,remaining_rounds:null,note:'',duration_label:''});
const pool=a=>featurePool(a,classFeatures(a).find(f=>f.id==='lay')),m=(a,p)=>({...a,...p});
test('five points per real disease/poison from actual Paladin level, one action, no unrelated condition removed',()=>{
 const b={...a,effetti_attivi:[condition('d','Malattia: febbre'),condition('p','Avvelenato'),condition('f','Spaventato')]};
 expect(layCureOptions(b).map(r=>r.id)).toEqual(['d','p']);const c=m(b,applyClassFeature(b,'lay',{target:'self',layMode:'cure',layEffects:['d','p']}));
 expect(c.effetti_attivi.map(r=>r.id)).toEqual(['f']);expect(c.pf_attuali).toBe(30);expect(c.turno_gioco.action).toBe(true);expect(pool(c).available).toBe(0);expect(c.ultimo_imposizione_mani_gioco).toMatchObject({self:true,points:10,mode:'cure'});expect(pool(m(c,restGame(c,'breve'))).available).toBe(0);expect(pool(m(c,restGame(c,'lungo'))).available).toBe(10);
 expect(()=>applyClassFeature(b,'lay',{layMode:'cure',layEffects:['f']})).toThrow(/registrati/);expect(()=>applyClassFeature(b,'lay',{layMode:'cure',layEffects:['d','d']})).toThrow();
});
test('real ally contact/type required, disease and poison counted separately without self changes; undead and constructs blocked',()=>{
 const opt={target:'ally',layTarget:'Compagno A',layTouched:true,layType:'eligible',layMode:'cure',layDiseases:'Febbre',layPoisons:'Veleno A'};const p=applyClassFeature(a,'lay',opt);
 expect(p.ultimo_imposizione_mani_gioco).toEqual({mode:'cure',target:'Compagno A',self:false,points:10,cured:[{name:'Febbre',kind:'disease'},{name:'Veleno A',kind:'poison'}]});expect(p.effetti_attivi).toBeUndefined();expect(p.pf_attuali).toBeUndefined();
 for(const extra of [{layType:'undead'},{layType:'construct'},{layTouched:false},{layTarget:''},{layDiseases:'A\nA'},{layPoisons:'A\nB'}])expect(()=>applyClassFeature(a,'lay',{...opt,...extra})).toThrow();
 expect(()=>layOnHandsPlan({...a,razza:'Autognomo'},{target:'self',amount:3})).toThrow(/costrutti/);
 const heal=applyClassFeature(a,'lay',{target:'self',amount:5});expect(heal.pf_attuali).toBe('35');expect(pool(m(a,heal)).available).toBe(5);
 const other=applyClassFeature(a,'lay',{...opt,layMode:'heal',amount:5});expect(other.pf_attuali).toBeUndefined();expect(other.ultimo_imposizione_mani_gioco.target).toBe('Compagno A');
});
