import {channelOptions,applyDomainChannel} from "./domainChannelRules";
import {classFeatures,featurePool,multiclassComposition} from "./classFeatures";
const a={...multiclassComposition([{classe:"Chierico",livello:6,sottoclasse:"Dominio della Vita"},{classe:"Paladino",livello:3,sottoclasse:"Giuramento di Vendetta"}]),punti_ferita:50,pf_attuali:10,cos:14,sag:16,car:16};
const catalog={edition:"2014",subclasses:[{name:"Dominio della Vita",parent:"Chierico",source:{edition:"2014"},progression:[{level:2,label:"Preservare Vita"}]},{name:"Giuramento di Vendetta",parent:"Paladino",source:{edition:"2014"},progression:[{level:3,label:"Voto di Inimicizia"}]}]};
test("verified domain and oath options consume a shared class-level pool and their own action type",()=>{
 expect(channelOptions(a,catalog).map(r=>r.key)).toEqual(["life","vengeance-vow"]);
 expect(()=>applyDomainChannel(a,catalog,"life",{targets:[{self:true,eligible:true,amount:16}]})).toThrow();
 const p=applyDomainChannel(a,catalog,"life",{targets:[{self:true,eligible:true,amount:15},{self:false,name:"A",distance:3,eligible:true,current:5,max:40,amount:15}]}).patch;
 expect(p).toMatchObject({pf_attuali:"25",turno_gioco:{action:true}});
 const next={...a,...p},f=classFeatures(next).find(r=>r.id==="channel");
 expect(featurePool(next,f).available).toBe(1);
 const p2=applyDomainChannel(next,catalog,"vengeance-vow",{target:"A",distance:3,visible:true}).patch;
 expect(p2.turno_gioco.bonus).toBe(true);expect(featurePool({...next,...p2},f).available).toBe(0);
 expect(()=>applyDomainChannel(a,{edition:"2014",subclasses:[]},"life",{amount:5})).toThrow();
});
test("War domain actual attack roll +10 and reaction for ally within 9m consume shared channel pool",()=>{
 const b={classe:"Chierico",sottoclasse:"Dominio della Guerra",livello:6,regolamento:"2014",sag:16,punti_ferita:50,pf_attuali:50};
 const c={edition:"2014",subclasses:[{name:b.sottoclasse,parent:b.classe,source:{edition:"2014"},progression:[{level:2,label:"Colpo Guidato"},{level:6,label:"Benedizione del Dio della Guerra"}]}]};
 const f=classFeatures(b).find(r=>r.id==="channel"),e={target:"Amico",natural:7,total:12,distance:9,pending:true};
 expect(()=>applyDomainChannel(b,c,"war",{})).toThrow();
 expect(()=>applyDomainChannel(b,c,"war-ally",{...e,distance:10})).toThrow();
 const p=applyDomainChannel(b,c,"war-ally",e).patch;
 expect(p.turno_gioco).toMatchObject({reaction:true,lastWarGuidance:{before:12,total:22,ally:true}});
 expect(featurePool({...b,...p},f).available).toBe(1);
 const {guidedStrikeAvailable,conquestGuidedStrike}=require("./conquestPaladin");
 expect(guidedStrikeAvailable(b)).toBe(true);
 expect(featurePool({...b,...conquestGuidedStrike(b,{actualRoll:true,beforeOutcome:true})},f).available).toBe(1);
 expect(()=>conquestGuidedStrike(b,{actualRoll:true,beforeOutcome:false})).toThrow();
});
