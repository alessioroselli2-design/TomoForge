import {channelOptions,applyDomainChannel} from "./domainChannelRules";
import {classFeatures,featurePool,multiclassComposition} from "./classFeatures";
const a={...multiclassComposition([{classe:"Chierico",livello:6,sottoclasse:"Dominio della Vita"},{classe:"Paladino",livello:3,sottoclasse:"Giuramento di Vendetta"}]),punti_ferita:50,pf_attuali:10,cos:14,sag:16,car:16};
const catalog={edition:"2014",subclasses:[{name:"Dominio della Vita",parent:"Chierico",source:{edition:"2014"},progression:[{level:2,label:"Preservare Vita"}]},{name:"Giuramento di Vendetta",parent:"Paladino",source:{edition:"2014"},progression:[{level:3,label:"Voto di Inimicizia"}]}]};
test("verified domain and oath options consume a shared class-level pool and their own action type",()=>{
 expect(channelOptions(a,catalog).map(r=>r.key)).toEqual(["life","vengeance-vow"]);
 expect(()=>applyDomainChannel(a,catalog,"life",{amount:30,self:16})).toThrow();
 const p=applyDomainChannel(a,catalog,"life",{amount:30,self:15}).patch;
 expect(p).toMatchObject({pf_attuali:"25",turno_gioco:{action:true}});
 const next={...a,...p},f=classFeatures(next).find(r=>r.id==="channel");
 expect(featurePool(next,f).available).toBe(1);
 const p2=applyDomainChannel(next,catalog,"vengeance-vow",{target:"A",distance:3,visible:true}).patch;
 expect(p2.turno_gioco.bonus).toBe(true);expect(featurePool({...next,...p2},f).available).toBe(0);
 expect(()=>applyDomainChannel(a,{edition:"2014",subclasses:[]},"life",{amount:5})).toThrow();
});
