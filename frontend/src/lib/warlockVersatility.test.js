import {warlockVersatilityOptions,warlockVersatilityReview,warlockVersatilityPatch} from "./warlockVersatility";
import {classFeatures,classState,featurePool,multiclassComposition,arcanumBlock} from "./classFeatures";
import {knownInvocations} from "./warlockInvocations";
import {warlockPact,tomeCantrips} from "./warlockPacts";
const source={edition:"2014",title:"Manuale del Giocatore",page:1};
const card=(id,name,l)=>({id:"reference:"+id,reference_ids:[id],name,type:"spell",referenceOnly:true,source,attributes:{livello:l,tempo_lancio:"1 azione",durata:"Istantanea"}});
const blast=card("blast","Deflagrazione Occulta",0),chill=card("chill","Tocco Gelido",0),minor=card("minor","Illusione Minore",0),circle=card("circle","Cerchio di Morte",6),flesh=card("flesh","Carne in Pietra",6),other=card("other","Disintegrazione",6);
const inv=(key,name)=>({id:key,key,name,source});
const catalog={edition:"2014",featureInventory:[{id:"versa",name:"Versatilità Occulta",parent:"Warlock",level:4,source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:75}},{id:"talisman",name:"Patto del Talismano",parent:"Warlock",source}],baseSpells:[blast,chill,minor,circle,flesh,other],baseSpellAccess:[blast,chill,minor,circle,flesh].map(c=>({name:c.name,classes:["warlock"],spellLevel:c.attributes.livello})).concat([{name:other.name,classes:["wizard"],spellLevel:6}]),invocations:[inv("agonizing","Deflagrazione Agonizzante"),inv("repelling","Deflagrazione Respingente"),inv("ancient-secrets","Libro degli Antichi Segreti"),inv("devil","Vista del Diavolo"),inv("armor","Armatura delle Ombre"),inv("vigor","Vigore Immondo"),inv("beguiling-influence","Influenza Seducente"),inv("investment-chain","Investitura del Signore delle Catene")]};
const spell=(c,cls="warlock")=>({nome:c.name,classe_incantatrice:cls,livello_incantesimo:c.attributes.livello,reference_id:c.reference_ids[0]});
const base={...multiclassComposition([{classe:"Warlock",livello:3,sottoclasse:"L’Immondo"},{classe:"Mago",livello:2,sottoclasse:"Scuola di Invocazione"}]),regolamento:"2014",for:10,des:14,cos:14,int:14,sag:12,car:16,punti_ferita:"40",pf_attuali:"40",incantesimi:[spell(blast),spell(minor,"wizard")],suppliche_conosciute:["agonizing","repelling"],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"warlock-pact":["tome"],"warlock-tome-cantrips":["guida"]},short:false,long:false}};
test("Warlock ASI change loses only its own cantrip; all dependent invocations must be replaced",()=>{
 const c={kind:"cantrip",from:"0",to:"chill",replacements:{agonizing:"devil",repelling:"armor"}};
 const opts=warlockVersatilityOptions(base,catalog,"Warlock",4);
 expect(opts.groups[0].from.map(x=>x.name)).toEqual([blast.name]);
 expect(opts.groups[0].to.map(x=>x.name)).toContain(minor.name);
 const review=warlockVersatilityReview(base,catalog,"Warlock",4,c);
 expect(review.invalid).toEqual(["agonizing","repelling"]);
 expect(()=>warlockVersatilityPatch(base,catalog,"Warlock",4,{...c,replacements:{agonizing:"devil"}})).toThrow(/tutte/);
 expect(()=>warlockVersatilityPatch(base,catalog,"Warlock",4,{...c,replacements:{agonizing:"devil",repelling:"devil"}})).toThrow();
 const p=warlockVersatilityPatch(base,catalog,"Warlock",4,c);expect(p.incantesimi).toEqual([spell(chill),spell(minor,"wizard")]);expect(p.suppliche_conosciute).toEqual(["devil","armor"]);
 expect(()=>warlockVersatilityPatch(base,catalog,"Mago",3,c)).toThrow();
});
test("A choice of another pact clears only old boon gifts, keeps other classes, and replaces lost invocations",()=>{
 const a={...base,suppliche_conosciute:["ancient-secrets","agonizing"],incantesimi:[...base.incantesimi,{nome:"Trova Famiglio",classe_incantatrice:"warlock",livello_incantesimo:1,preparato:false,origine_pattoo:"ritual-free"}]};
 const c={kind:"pact",pact:"chain",replacements:{"ancient-secrets":"investment-chain"}};
 const p=warlockVersatilityPatch(a,catalog,"Warlock",4,c);
 const next={...warlockVersatilityOptions(a,catalog,"Warlock",4).next,...p};
 expect(warlockPact(next)).toBe("chain");expect(tomeCantrips(next)).toEqual([]);expect(p.incantesimi).toEqual(base.incantesimi);expect(knownInvocations(next)).toEqual(["investment-chain","agonizing"]);
 expect(()=>warlockVersatilityPatch(a,catalog,"Warlock",4,{...c,from:"0",to:"chill"})).toThrow();
});
test("Mystic Arcanum 6 substitution on Warlock 12 retains expended use and only accepts a Warlock spell of the same level",()=>{
 const a={...base,...multiclassComposition([{classe:"Warlock",livello:11,sottoclasse:"L’Immondo"},{classe:"Mago",livello:2,sottoclasse:"Scuola di Invocazione"}]),incantesimi:[spell(blast),spell(circle)],privilegi_classe_gioco:{...base.privilegi_classe_gioco,items:{...base.privilegi_classe_gioco.items,"arcanum-6":[circle.name]}},risorse_gioco:[{id:"tf:arcanum-6",nome:"Arcanum Mistico — livello 6",totale:1,usati:1,recupero:"lungo"}]};
 const c={kind:"arcanum",level:6,from:"1",to:"flesh",replacements:{}};
 const p=warlockVersatilityPatch(a,catalog,"Warlock",12,c),next={...warlockVersatilityOptions(a,catalog,"Warlock",12).next,...p};
 expect(p.incantesimi[1]).toEqual(spell(flesh));expect(classState(next).items["arcanum-6"]).toEqual([flesh.name]);expect(featurePool(next,classFeatures(next).find(f=>f.id==="arcanum-6")).available).toBe(0);
 expect(arcanumBlock(next,flesh,6)).toMatch(/utilizzato/);
 expect(()=>warlockVersatilityPatch(a,catalog,"Warlock",12,{...c,to:"other"})).toThrow();
 expect(()=>warlockVersatilityPatch(base,catalog,"Warlock",4,c)).toThrow();
});
test("an Eldritch Adept invocation with the same lost prerequisite is replaced distinctly",()=>{
 const a={...base,suppliche_conosciute:["agonizing"],talenti:[{nome:"Adepto Occulto",automazione:"eldritch-adept",supplica:"repelling",supplica_livello:3}]};
 const c={kind:"cantrip",from:"0",to:"chill",replacements:{agonizing:"devil","feat:repelling":"armor"}};
 const p=warlockVersatilityPatch(a,catalog,"Warlock",4,c),next={...warlockVersatilityOptions(a,catalog,"Warlock",4).next,...p};
 expect(knownInvocations(next)).toEqual(["devil","armor"]);expect(p.talenti[0]).toMatchObject({supplica:"armor",supplica_livello:6});
 expect(()=>warlockVersatilityPatch(a,catalog,"Warlock",4,{...c,replacements:{agonizing:"devil","feat:repelling":"devil"}})).toThrow();
});
