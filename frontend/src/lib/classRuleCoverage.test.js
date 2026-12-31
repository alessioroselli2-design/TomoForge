import {auditRuleCoverage2014} from "./classRuleCoverage";
const source={edition:"2014",title:"Manuale"};
test("coverage is conservative, includes all variants and does not treat an enabled feat or empty catalog as complete",()=>{
 const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:1,label:"Recuperare Energie; Regola non implementata",source}]}],subclasses:[{name:"Campione",parent:"Guerriero",source,progression:[{level:3,label:"Critico Migliorato",source}]}],featInventory:[{id:"sentinel",name:"Sentinella",source},{id:"unknown",name:"Talento da esaminare",source}]};
 const result=auditRuleCoverage2014(catalog);
 expect(result.complete).toBe(false);expect(result.subjects).toBe(2);
 expect(result.profiles[0].issues.some(i=>i.name==="Regola non implementata"&&i.status==="pending")).toBe(true);
 expect(result.feats.map(f=>f.status)).toEqual(["partial","pending"]);
 expect(auditRuleCoverage2014({edition:"2014",classes:[]}).complete).toBe(false);
});

test("audited Savage Attacker is linked while other selectable feats remain partial",()=>{const r=auditRuleCoverage2014({edition:"2014",classes:[],featInventory:[{id:"savage",name:"Aggressore Selvaggio",source},{id:"alert",name:"Allerta",source},{id:"unknown-source",name:"Da verificare"}]});expect(r.feats.map(f=>f.status)).toEqual(["linked","partial"]);expect(r.sourceUnresolved).toHaveLength(1);expect(r.complete).toBe(false);});


test("Robusto has verified total-level HP progression, while partial feats remain explicitly partial",()=>{
 const r=auditRuleCoverage2014({edition:"2014",classes:[],featInventory:[{id:"t",name:"Robusto",source},{id:"d",name:"Tenace",source},{id:"r",name:"Resiliente",source},{id:"l",name:"Fortunato",source}]});
 expect(r.feats.map(v=>v.status)).toEqual(["linked","partial","partial","partial"]);
 expect(r.complete).toBe(false);
});


test("ranger exploration is partial rather than missing or falsely complete",()=>{
 const result=auditRuleCoverage2014({edition:"2014",classes:[{name:"Ranger",source,progression:[{level:1,label:"Nemico Prescelto; Esploratore Nato",source}]}]});
 expect(result.profiles[0].issues.map(r=>r.status)).toEqual(["partial","partial"]);
 expect(result.complete).toBe(false);
});

test("implemented but incomplete subclass features cannot be accidentally promoted by a generic resource match",()=>{
 const catalog={edition:"2014",classes:[{name:"Warlock",source,progression:[]}],subclasses:[{name:"Il Signore Fatato",parent:"Warlock",source,progression:[{level:6,label:"Fuga Nebbiosa",source}]}]};
 const r=auditRuleCoverage2014(catalog);expect(r.profiles[1].issues.find(i=>i.name==="Fuga Nebbiosa")?.status).toBe("partial");expect(r.complete).toBe(false);
});

test("verified paladin oath group remains partial when target effects require the table",()=>{
 const catalog={edition:"2014",classes:[{name:"Paladino",source,progression:[]}],subclasses:[{name:"Giuramento di Redenzione",parent:"Paladino",source,progression:[{level:3,label:"Incanalare Divinità: bonus Persuasione oppure risposta radiosa ai danni inflitti da un avversario",source},{level:7,label:"Aura del Guardiano: usa la reazione per assorbire i danni destinati a un alleato",source},{level:20,label:"Emissario di Redenzione",source}]}]};
 const r=auditRuleCoverage2014(catalog);expect(r.profiles[1].issues.map(r=>r.status)).toEqual(["partial","partial","partial"]);expect(r.complete).toBe(false);
});
