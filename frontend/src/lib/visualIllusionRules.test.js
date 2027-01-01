import {restGame} from "./characterPlay";
import {invocationIllusionPlan,visualIllusionEvent,validVisualIllusion,dismissVisualMask} from "./visualIllusionRules";
import {activateSpell,nextRound,activeEffects} from "./characterLivingCards";
import {multiclassComposition} from "./classFeatures";
const mask={id:"mask",type:"spell",name:"Camuffare Se Stesso",attributes:{livello:1,scuola:"Illusione",tempo_lancio:"1 azione",durata:"1 ora",gittata:"Incantatore"}},image={id:"image",type:"spell",name:"Immagine Silenziosa",attributes:{livello:1,scuola:"Illusione",tempo_lancio:"1 azione",durata:"Concentrazione, fino a 10 minuti",concentrazione:"Sì",gittata:"18 m"}};
const catalog={edition:"2014",baseSpells:[mask,image],baseSpellAccess:[{name:mask.name,spellLevel:1,classes:["wizard"],coreIndexed:true},{name:image.name,spellLevel:1,classes:["wizard"],coreIndexed:true}]};
const base={...multiclassComposition([{classe:"Warlock",livello:5,sottoclasse:"L’Immondo"},{classe:"Guerriero",livello:2}]),livello:7,regolamento:"2014",car:18,for:14,des:14,cos:14,int:12,sag:12,punti_ferita:60,pf_attuali:60,suppliche_conosciute:["mask","visions"],slot_incantesimi:[{livello:3,totale:2,usati:0,recupero:"breve"}]};
const m=(a,p)=>({...a,...p}),cast=(a,card,visualIllusion,id=card.id)=>activateSpell(a,card,{catalog,id,invocation:true,visualIllusion}),disguise={description:"Guardia",height:30,sameLimbs:true},scene={description:"Porta",place:"Corridoio",distance:18,size:4.5,clearPath:true};
test("Mask at will tracks bounded visual appearance, Warlock DC, individual real examinations and dismissal action despite no slot",()=>{
 expect(()=>cast(base,mask,{...disguise,height:31})).toThrow(/altezza/);
 expect(()=>cast(base,mask,{...disguise,sameLimbs:false})).toThrow(/arti/);
 let a=m(base,cast(base,mask,disguise));expect(a.slot_incantesimi).toEqual(base.slot_incantesimi);expect(activeEffects(a)[0].visual_illusion).toMatchObject({kind:"mask",dc:15,height:30});
 const i={kind:"inspect",name:"Sentinella",method:"investigation",total:14,observerAction:true};
 a=m(a,visualIllusionEvent(a,"mask",i));expect(activeEffects(a)[0].visual_illusion.last.revealed).toBe(false);expect(a.turno_gioco.action).toBe(true);
 expect(()=>visualIllusionEvent(a,"mask",{...i,total:15,observerAction:false})).toThrow(/azione/);
 a=m(a,visualIllusionEvent(a,"mask",{...i,total:15}));expect(activeEffects(a)[0].visual_illusion.revealed).toEqual([{name:"Sentinella",method:"investigation"}]);expect(()=>visualIllusionEvent(a,"mask",i)).toThrow();
 expect(()=>dismissVisualMask(a,"mask")).toThrow(/azione/);a=m(a,nextRound(a));expect(dismissVisualMask(a,"mask")).toMatchObject({effetti_attivi:[],turno_gioco:{action:true}});
 const recast=m(a,cast(a,mask,{...disguise,description:"Viandante"},"mask2"));expect(activeEffects(recast)).toHaveLength(1);expect(activeEffects(recast)[0].visual_illusion.revealed).toEqual([]);
});
test("Silent Image at will validates size and range, actual movement own action and external touch, concentration gate",()=>{
 expect(()=>cast(base,image,{...scene,size:4.6})).toThrow(/cubo/);
 let a=m(base,cast(base,image,scene));expect(a.slot_incantesimi).toEqual(base.slot_incantesimi);expect(activeEffects(a)[0]).toMatchObject({concentration:true,remaining_rounds:100});
 const move={kind:"move",place:"Sala",distance:18,naturalMovement:true};
 expect(()=>visualIllusionEvent(a,"image",move)).toThrow(/azione/);a=m(a,nextRound(a));expect(()=>visualIllusionEvent(a,"image",{...move,distance:18.1})).toThrow();
 const p=visualIllusionEvent(a,"image",move);expect(p.turno_gioco.action).toBe(true);a=m(a,p);expect(activeEffects(a)[0].visual_illusion.place).toBe("Sala");
 const touch=visualIllusionEvent(a,"image",{kind:"inspect",method:"touch",name:"Orco",discrepancy:true});expect(touch).not.toHaveProperty("turno_gioco");expect(touch.effetti_attivi[0].visual_illusion.revealed).toEqual([{name:"Orco",method:"touch"}]);
 expect(validVisualIllusion({...activeEffects(a)[0],visual_illusion:{...activeEffects(a)[0].visual_illusion,size:5}})).toBe(false);expect(()=>cast(m(a,nextRound(a)),image,scene,"other")).toThrow(/Concentrazione/);
 expect(invocationIllusionPlan(base,mask,{catalog,visualIllusion:disguise})).toBeNull();
});

test("a real short rest expires the invocation disguise clock without modifying other unrelated casts",()=>{const a=m(base,cast(base,mask,disguise));expect(activeEffects(m(a,restGame(a,"breve")))).toHaveLength(0);});
