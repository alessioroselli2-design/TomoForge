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

test("audited Savage Attacker is linked while other unreviewed selectable feats remain partial",()=>{const r=auditRuleCoverage2014({edition:"2014",classes:[],featInventory:[{id:"savage",name:"Aggressore Selvaggio",source},{id:"keen",name:"Mente Acuta",source},{id:"unknown-source",name:"Da verificare"}]});expect(r.feats.map(f=>f.status)).toEqual(["linked","partial"]);expect(r.sourceUnresolved).toHaveLength(1);expect(r.complete).toBe(false);});


test("Robusto, Tenace, Resiliente and Fortunato have verified advancement and personal rule engines",()=>{
 const r=auditRuleCoverage2014({edition:"2014",classes:[],featInventory:[{id:"t",name:"Robusto",source},{id:"d",name:"Tenace",source},{id:"r",name:"Resiliente",source},{id:"l",name:"Fortunato",source}]});
 expect(r.feats.map(v=>v.status)).toEqual(["linked","linked","linked","linked"]);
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
test("recovered scene features stay partial, not falsely fully automated",()=>{
 const catalog={edition:"2014",classes:[{name:"Stregone",source,progression:[]}],subclasses:[{name:"Stregoneria Lunare",parent:"Stregone",source,progression:[{level:1,label:"Fuoco Lunare"},{level:18,label:"Fenomeno Lunare"}]}]};
 const r=auditRuleCoverage2014(catalog);expect(r.complete).toBe(false);expect(r.profiles.find(p=>p.subclass==="Stregoneria Lunare")?.issues?.some(v=>v.name==="Fuoco Lunare"&&v.status==="partial")??r.profiles.some(p=>p.issues.some(v=>v.name==="Fuoco Lunare"&&v.status==="partial"))).toBe(true);
});

test("historical Mastermind source aliases remain audited under the one canonical archetype",()=>{
 const catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[]}],subclasses:[{name:"Pianificatore",source,parent:"Ladro",progression:[]}],featureInventory:[{id:"scag",name:"Depistaggio",canonicalName:"Fuorviare",canonicalSubclass:"Pianificatore",parent:"Ladro",subclass:"Maestro degli Intrighi",level:13,source}]};
 const r=auditRuleCoverage2014(catalog);expect(r.unmatched).toHaveLength(0);expect(r.profiles.find(p=>p.subclass==="Pianificatore").issues).toEqual(expect.arrayContaining([expect.objectContaining({name:"Fuorviare",status:"partial"})]));
});

test("sidekick records remain visible but are separate from the thirteen player-class audit",()=>{
 const result=auditRuleCoverage2014({edition:"2014",classes:[{name:"Guerriero",source,progression:[]}],featureInventory:[{id:"npc",name:"Vigore",parent:"Seguace",subclass:"Guerriero",source},{id:"missing",name:"Non verificato",parent:"Esperto (Seguace)",source:null}]});
 expect(result.nonPlayerInventory).toHaveLength(2);expect(result.unmatched).toHaveLength(0);expect(result.sourceUnresolved).toHaveLength(0);expect(result.complete).toBe(false);
});

test("exact reviewed Italian Fighter aliases do not double count or claim full automation",()=>{
 const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[]}],subclasses:[{name:"Guerriero Psionico",source,parent:"Guerriero",progression:[{level:10,label:"Guardia Mentale"}]}],featureInventory:[{id:"old",name:"Guardia Mentale",canonicalName:"Scudo Mentale",parent:"Guerriero",subclass:"Guerriero Psionico",level:10,source},{id:"current",name:"Scudo Mentale",parent:"Guerriero",subclass:"Guerriero Psionico",level:10,source}]};
 const r=auditRuleCoverage2014(catalog);expect(r.profiles.find(p=>p.subclass==="Guerriero Psionico").issues.filter(x=>["Scudo Mentale","Guardia Mentale"].includes(x.name))).toEqual([expect.objectContaining({name:"Scudo Mentale",status:"partial"})]);
});

test('exact combined table entries are split without splitting real privilege names; structural levels do not conceal missing subclass tiers',()=>{
 const catalog={edition:'2014',classes:[{name:'Monaco',source,progression:[{level:1,label:'Difesa Senza Armatura e Arti Marziali'},{level:5,label:'Attacco Extra e Colpo Stordente'},{level:6,label:'Privilegio Tradizione'},{level:11,label:'Privilegio Tradizione'},{level:13,label:'Lingua del Sole e della Luna'}]}],subclasses:[{name:'Via della Mano Aperta',parent:'Monaco',source,progression:[{level:6,label:'Integrità del Corpo'}]}]};
 const r=auditRuleCoverage2014(catalog),main=r.profiles[0],sub=r.profiles[1];
 expect(main.structuralHeadings.map(h=>h.level)).toEqual([6,11]);
 expect(sub.structuralHeadings.map(h=>h.level)).toEqual([6]);
 expect(sub.issues).toContainEqual(expect.objectContaining({name:'Privilegio Tradizione',level:11,status:'pending'}));
 expect(main.issues.map(i=>i.name)).not.toContain('Lingua del Sole e della Luna');
 expect(main.issues.map(i=>i.name)).not.toContain('Difesa Senza Armatura e Arti Marziali');
 expect(main.issues.map(i=>i.name)).not.toContain('Attacco Extra');
 expect(main.issues.map(i=>i.name)).toContain('Colpo Stordente');
 expect(r.complete).toBe(false);
});
test('generic table label with missing or inconsistent source does not mark unearned Extra Attack',()=>{
 const catalog={edition:'2014',classes:[{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra (2 attacchi)'},{level:11,label:'Attacco Extra (3 attacchi)'},{level:20,label:'Attacco Extra (4 attacchi)'}]}]};
 const r=auditRuleCoverage2014(catalog);expect(r.profiles[0].issues.filter(i=>i.name.includes('Attacco Extra'))).toHaveLength(0);
 const incorrect={...catalog,classes:[{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra (3 attacchi)'}]}]};
 expect(auditRuleCoverage2014(incorrect).profiles[0].issues).toEqual(expect.arrayContaining([expect.objectContaining({name:'Attacco Extra (3 attacchi)',status:'pending'})]));
});

test("verified defensive reactions and checks are linked only at documented class tiers",()=>{
 const catalog={edition:"2014",classes:[
  {name:"Monaco",source,progression:[{level:4,label:"Caduta Lenta"},{level:7,label:"Elusione"},{level:13,label:"Anima Adamantina"},{level:14,label:"Anima Adamantina"}]},
  {name:"Ladro",source,progression:[{level:5,label:"Schivata Prodigiosa"},{level:7,label:"Elusione"},{level:11,label:"Talento Affidabile"}]},
  {name:"Barbaro",source,progression:[{level:2,label:"Percezione del Pericolo"},{level:18,label:"Potenza Indomabile"}]}
 ],subclasses:[{name:"Via del Maestro Ubriaco",parent:"Monaco",source,progression:[{level:3,label:"Caduta Lenta insolita"}]}],featureInventory:[{id:"unverified",name:"Caduta Lenta",parent:"Monaco",level:4,source:null}]};
 const result=auditRuleCoverage2014(catalog);
 expect(result.profiles.find(p=>p.class==="Ladro").issues).toEqual([]);
 expect(result.profiles.find(p=>p.class==="Barbaro").issues).toEqual([]);
 expect(result.profiles.find(p=>p.class==="Monaco"&&!p.subclass).issues.map(i=>i.name)).not.toContain("Caduta Lenta");
 expect(result.sourceUnresolved).toContainEqual(expect.objectContaining({name:"Caduta Lenta",id:"unverified"}));
 expect(result.profiles.find(p=>p.class==="Monaco"&&!p.subclass).issues).toContainEqual(expect.objectContaining({name:"Anima Adamantina",level:13,status:"displayed"}));
 expect(result.profiles.find(p=>p.subclass==="Via del Maestro Ubriaco").issues).toContainEqual(expect.objectContaining({name:"Caduta Lenta insolita",status:"pending"}));
});

test("same-source descriptive progression titles are counted once; different levels and unverified entries remain unresolved",()=>{
 const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:1,label:"Recuperare Energie: guarisce con un dado"},{level:2,label:"Regola diversa: testo non collegato"},{level:3,label:"Regola non verificata: testo"}]}],subclasses:[],featureInventory:[{id:"second-wind",name:"Recuperare Energie",parent:"Guerriero",subclass:"",level:1,source},{id:"different",name:"Regola diversa",parent:"Guerriero",subclass:"",level:3,source},{id:"unknown",name:"Regola non verificata",parent:"Guerriero",subclass:"",level:3,source:null}]};
 const r=auditRuleCoverage2014(catalog);expect(r.verifiedProgressionAliases).toBe(1);expect(r.profiles[0].issues.some(i=>i.name.startsWith("Recuperare Energie:"))).toBe(false);expect(r.profiles[0].issues.some(i=>i.name==="Regola diversa: testo non collegato"&&i.status==="pending")).toBe(true);expect(r.profiles[0].issues.some(i=>i.name==="Regola non verificata: testo")).toBe(true);expect(r.complete).toBe(false);
});

test('numeric progression tiers are verified from the actual resource and attack engines; false tier counts are not linked',()=>{
 const tier=(level,label)=>({level,label,source});
 const r=auditRuleCoverage2014({edition:'2014',classes:[{name:'Guerriero',source,progression:[tier(9,'Indomito (1)'),tier(13,'Indomito (2)'),tier(17,'Indomito (3); Azione Impetuosa (2 usi)'),tier(11,'Indomito (3)')]},{name:'Chierico',source,progression:[tier(6,'Incanalare Divinità (2 usi)'),tier(18,'Incanalare Divinità (3 usi)')]},{name:'Barbaro',source,progression:[tier(9,'Critico Brutale 1 dado'),tier(13,'Critico Brutale 2 dadi'),tier(17,'Critico Brutale 3 dadi')]}]});
 for(const c of r.profiles.filter(p=>p.class!=='Guerriero'))expect(c.issues).toEqual([]);
 // The canonical same-name tier may be merged; a distinct wrong label must remain pending.
 const wrong=auditRuleCoverage2014({edition:'2014',classes:[{name:'Guerriero',source,progression:[tier(11,'Indomito (3)')]}]});expect(wrong.profiles[0].issues[0]).toMatchObject({name:'Indomito (3)',status:'pending'});
 const trueFighter=auditRuleCoverage2014({edition:'2014',classes:[{name:'Guerriero',source,progression:[tier(9,'Indomito (1)'),tier(13,'Indomito (2)'),tier(17,'Indomito (3); Azione Impetuosa (2 usi)')]}]});expect(trueFighter.profiles[0].issues).toEqual([]);
});

test('exact verified subclass selection headings are not separate automations; incorrect level or absent subclass stays unresolved',()=>{
 const catalog={edition:'2014',classes:[{name:'Barbaro',source,progression:[{level:3,label:'Cammino Primordiale'},{level:4,label:'Cammini Primordiali (Tasha)'}]}],subclasses:[{name:'Cammino del Berserker',parent:'Barbaro',source,progression:[{level:3,label:'Frenesia'}]}]};const a=auditRuleCoverage2014(catalog);expect(a.profiles[0].structuralHeadings).toEqual(expect.arrayContaining([expect.objectContaining({name:'Cammino Primordiale',level:3})]));expect(a.profiles[0].issues.some(i=>i.name==='Cammini Primordiali (Tasha)')).toBe(true);expect(auditRuleCoverage2014({...catalog,subclasses:[]}).profiles[0].issues.some(i=>i.name==='Cammino Primordiale')).toBe(true);
 const druid=auditRuleCoverage2014({edition:'2014',classes:[{name:'Druido',source,progression:[{level:1,label:'Incantesimi'}]}]});expect(druid.profiles[0].issues[0]).toMatchObject({name:'Incantesimi',status:'partial'});
});

test('cleric Scacciare and exact Destroy Undead class-level thresholds are linked to verified actual rules, not wrong level numbers',()=>{
 const tier=(level,label)=>({level,label,source});const result=auditRuleCoverage2014({edition:'2014',classes:[{name:'Chierico',source,progression:[tier(2,'Scacciare Non Morti'),tier(5,'Distruggere Non Morti; Distruggere Non Morti GS 1/2'),tier(8,'Distruggere Non Morti GS 1'),tier(11,'Distruggere Non Morti GS 2'),tier(14,'Distruggere Non Morti GS 3'),tier(17,'Distruggere Non Morti GS 4'),tier(6,'Distruggere Non Morti GS 3')]}]});
 expect(result.profiles[0].issues.every(i=>i.name==='Distruggere Non Morti GS 3'&&i.level===6)).toBe(true);
 const incorrect=auditRuleCoverage2014({edition:'2014',classes:[{name:'Chierico',source,progression:[tier(6,'Distruggere Non Morti GS 3')]}]});expect(incorrect.profiles[0].issues[0]).toMatchObject({name:'Distruggere Non Morti GS 3',status:'pending'});
});

test('exact base aliases distinguish implemented class features from partial and wrong-level source headings',()=>{
 const c={edition:'2014',classes:[{name:'Guerriero',source,progression:[{level:6,label:'incremento caratteristiche extra'},{level:7,label:'incremento caratteristiche extra'}]},{name:'Ladro',source,progression:[{level:1,label:'Maestria'},{level:10,label:'incremento caratteristiche extra'}]},{name:'Stregone',source,progression:[{level:2,label:'Fonte di Magia; Incantesimi Flessibili'},{level:3,label:'Opzioni della Metamagia'}]},{name:'Mago',source,progression:[{level:18,label:'Padronanza degli Incantesimi'},{level:1,label:'Libro Degli Incantesimi'}]},{name:'Esploratore',source,progression:[{level:8,label:'Andatura sul Territorio (Esploratore)'}]},{name:'Paladino',source,progression:[{level:18,label:'Miglioramento Aura (9 m)'}]}]};const r=auditRuleCoverage2014(c),p=name=>r.profiles.find(x=>x.class===name);
 expect(p('Guerriero').issues).toEqual(expect.arrayContaining([expect.objectContaining({level:7,status:'pending'})]));expect(p('Guerriero').issues.some(i=>i.level===6)).toBe(false);expect(p('Ladro').issues).toHaveLength(0);expect(p('Stregone').issues).toEqual([expect.objectContaining({name:'Opzioni della Metamagia',status:'partial'})]);expect(p('Mago').issues).toEqual([expect.objectContaining({name:'Libro Degli Incantesimi',status:'partial'})]);expect(p('Esploratore').issues).toHaveLength(0);expect(p('Paladino').issues).toHaveLength(0);
});

test('Artificer exact source-linked infusion options are partially automated, not all assumed complete',()=>{
 const c={edition:'2014',classes:[{name:'Artefice',source,progression:[{level:1,label:'Inventore Magico'},{level:2,label:'Infondere Un Oggetto; Arma Migliorata; Scudo Repellente'}]}],infusions:[{id:'w',name:'Arma Migliorata',key:'arma migliorata',level:2,target:'weapon',source},{id:'s',name:'Scudo Repellente',key:'scudo repellente',level:6,target:'shield',source}]};const r=auditRuleCoverage2014(c).profiles[0].issues;expect(r).toEqual(expect.arrayContaining([expect.objectContaining({name:'Inventore Magico',status:'partial'}),expect.objectContaining({name:'Infondere Un Oggetto',status:'partial'}),expect.objectContaining({name:'Arma Migliorata',status:'partial'}),expect.objectContaining({name:'Scudo Repellente',status:'pending'})]));
});

test('verified subclass table heading is recognized only for complete tiers, exact subclass and source',()=>{
 const sub={name:'L\'Insondabile',parent:'Warlock',source,progression:[{level:1,label:'Incantesimi aggiuntivi'}]};
 const spellAccess=[1,2,3,4,5].flatMap(level=>['A','B'].map(n=>({name:n+level,parent:'Warlock',subclass:sub.name,source,mode:'expanded',spellLevel:level,classLevel:2*level-1})));
 const catalog={edition:'2014',classes:[{name:'Warlock',source,progression:[]}],subclasses:[sub],spellAccess};
 const issue=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub.name).issues.find(i=>i.name==='Incantesimi aggiuntivi');
 expect(issue(catalog)).toMatchObject({status:'partial'});expect(issue({...catalog,spellAccess:spellAccess.slice(0,-1)})).toMatchObject({status:'pending'});
 expect(issue({...catalog,spellAccess:spellAccess.map(r=>({...r,subclass:'Il Genio'}))})).toMatchObject({status:'pending'});
});
test("owner composite aliases are recognized only for the verified exact class, subtype, edition and class level",()=>{
 const label="Divinatore Sapiente e Portento",base={edition:"2014",classes:[{name:"Mago",source,progression:[]}],subclasses:[{name:"Scuola di Divinazione",parent:"Mago",source,progression:[{level:2,label}]}]};
 const status=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass)?.issues.find(i=>i.name===label)?.status;
 expect(status(base)).toBe("partial");expect(status({...base,subclasses:[{...base.subclasses[0],name:"Scuola di Invocazione"}]})).toBe("pending");
 expect(status({...base,subclasses:[{...base.subclasses[0],progression:[{level:5,label}]}]})).toBe("pending");
 const altered={...base,subclasses:[{...base.subclasses[0],progression:[{level:2,label:label+" e privilegio inventato"}]}]};expect(auditRuleCoverage2014(altered).profiles.find(p=>p.subclass).issues[0].status).toBe("pending");
});
test("verified Arcane Archer class-level ten placeholder is structural, not an invented separate rule",()=>{
 const base={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:10,label:"privilegio Archetipo"}]}],subclasses:[{name:"Arciere Arcano",parent:"Guerriero",source:{...source,title:"Guida Onnicomprensiva di Xanathar"},progression:[{level:3,label:"Tiro Arcano"}]}]};
 const p=auditRuleCoverage2014(base).profiles.find(r=>r.subclass==="Arciere Arcano");expect(p.structuralHeadings).toContainEqual({name:"privilegio Archetipo",origin:"Guerriero",level:10});
 const wrong={...base,subclasses:[{...base.subclasses[0],source:{...source,title:"Fonte diversa"}}]};expect(auditRuleCoverage2014(wrong).profiles.find(r=>r.subclass).issues.some(i=>i.name==="privilegio Archetipo"&&i.status==="pending")).toBe(true);
});
test("Hollow One provenance identifies supernatural gift separately, unrelated same-label feat remains unreviewed",()=>{
 const gift={id:"ref_egtw_hollow_one_supernatural_gift",name:"Hollow One (Dono Soprannaturale)",source:{...source,title:"Explorer’s Guide to Wildemount",page:183}};
 const r=auditRuleCoverage2014({edition:"2014",classes:[],featInventory:[gift,{...gift,id:"other"}]});
 expect(r.nonFeatInventory).toEqual([{name:gift.name,id:gift.id,source:gift.source,kind:"supernatural-gift"}]);expect(r.feats).toEqual([{name:gift.name,id:"other",status:"pending"}]);
});

test('reviewed PHB personal feats link only after dedicated effect coverage',()=>{
 const names=['Allerta','Attore','Osservatore','Atleta','Resiliente','Tenace','Mente Acuta'];
 const r=auditRuleCoverage2014({edition:'2014',featInventory:names.map((name,i)=>({name,id:'f'+i,source}))});
 expect(r.feats.map(x=>x.status)).toEqual(['linked','linked','linked','linked','linked','linked','partial']);
});
test('source-reviewed Talisman, Far Scribe, Investment and Ancient Secrets are linked',()=>{
 const keys=['protection-talisman','bond-talisman','rebuke-talisman','far-scribe','ancient-secrets','investment-chain','improved-pact-weapon','armor','leap','vigor','ghost-gaze','tomb-levistus','gift-protectors','gift-depths','devil','gaze-two-minds','one-shadows','cloak-flies','gift-ever-living','undying-servitude','beast-speech','whispers-grave','sight','visions-realms','master-myriad','mask','visions','tricksters-escape','chains-carceri','ascendant-step','dreadful-word','bewitching-whispers','minions-chaos','shroud-shadow','thief-fates','sign-ill-omen','mire-mind','sculptor-flesh'];
 const r=auditRuleCoverage2014({edition:'2014',classes:[],invocations:keys.map(key=>({id:key,key,name:key,source}))});
 expect(r.invocations.map(x=>[x.key,x.status])).toEqual(keys.map((k,i)=>[k,i<4||['ancient-secrets','investment-chain','improved-pact-weapon','armor','leap','vigor','ghost-gaze','tomb-levistus','gift-protectors','gift-depths','devil','gaze-two-minds','one-shadows','cloak-flies','gift-ever-living','undying-servitude','beast-speech','whispers-grave','sight','visions-realms','master-myriad','mask','visions','tricksters-escape','chains-carceri','ascendant-step','dreadful-word','bewitching-whispers','minions-chaos','shroud-shadow','thief-fates','sign-ill-omen','mire-mind','sculptor-flesh'].includes(k)?'linked':'partial']));
 expect(r.complete).toBe(false);
});

test("Bard Factotum, class expertise and inspiration tiers require exact source level",()=>{
 const tier=(level,label)=>({level,label}),c={edition:"2014",classes:[{name:"Bardo",source,progression:[tier(1,"Ispirazione Bardica d6"),tier(2,"Factotum; Canto di Riposo"),tier(3,"Maestria"),tier(5,"Ispirazione d8; Fonte di Ispirazione"),tier(10,"Ispirazione d10; Maestria"),tier(15,"Ispirazione d12")]}]};
 expect(auditRuleCoverage2014(c).profiles[0].issues).toEqual([]);
 const wrong={...c,classes:[{...c.classes[0],progression:[tier(8,"Ispirazione d10"),tier(8,"Factotum")]}]};
 const issues=auditRuleCoverage2014(wrong).profiles[0].issues;
 expect(issues).toEqual(expect.arrayContaining([expect.objectContaining({level:8,name:"Ispirazione d10"}),expect.objectContaining({level:8,name:"Factotum"})]));
 expect(issues).toHaveLength(2);
});

test("optional class spell list links only with exact source and fully verified membership, not merely one optional spell",()=>{
 const id="ref_da74ddabf2914a6e9091e69e33c4c3dd",label="Incantesimi del Bardo Aggiuntivi",owner={title:"Calderone Omnicomprensivo di Tasha",physicalPage:28,edition:"2014"};
 const c={edition:"2014",classes:[{name:"Bardo",source,progression:[]}],featureInventory:[{id,name:label,parent:"Bardo",subclass:"",level:1,source:owner}],baseSpellAccess:Array.from({length:15},(_,i)=>({name:"Incantesimo "+i,spellLevel:1,optionalClasses:["bard"]})),classSpellListCoverage:[{id,name:label,classId:"bard",kind:"optional",unlock:1,source:owner,complete:true,expected:15,available:15,missing:[]}]};
 expect(auditRuleCoverage2014(c).profiles[0].issues).toEqual([]);
 const table=c.classSpellListCoverage[0];
 for(const change of [{complete:false},{available:14},{missing:[{name:"X"}]},{source:{...owner,physicalPage:31}},{id:"fake"}]){
  expect(auditRuleCoverage2014({...c,classSpellListCoverage:[{...table,...change}]}).profiles[0].issues[0]).toMatchObject({name:label,status:"partial"});
 }
 expect(auditRuleCoverage2014({...c,baseSpellAccess:c.baseSpellAccess.slice(1)}).profiles[0].issues[0].status).toBe("partial");
});


test('exact Paladin aura and improved-smite labels are linked only at their verified class levels',()=>{
 const c={edition:'2014',classes:[{name:'Paladino',source,progression:[{level:6,label:'Aura di Protezione'},{level:10,label:'Aura di Coraggio'},{level:11,label:'Punizione Divina Migliorata'},{level:18,label:'Miglioramento Aura (9 m)'},{level:9,label:'Aura di Protezione'}]}]};
 const p=auditRuleCoverage2014(c).profiles.find(r=>r.class==='Paladino');
 expect(p.issues.some(r=>r.level===6||r.level===10||r.level===11||r.level===18)).toBe(false);expect(p.issues.some(r=>r.level===9)).toBe(true);
});

test('Rogue Blindsense links the verified class tier, never a wrong-level duplicate',()=>{
 const c={edition:'2014',classes:[{name:'Ladro',source,progression:[{level:14,label:'Percezione Cieca'},{level:13,label:'Percezione Cieca'}]}]};const p=auditRuleCoverage2014(c).profiles.find(r=>r.class==='Ladro');expect(p.issues.some(r=>r.level===14)).toBe(false);expect(p.issues.some(r=>r.level===13)).toBe(true);
});

test('Oath of Devotion immunity and exact expansion are linked only for the verified subclass',()=>{
 const c={edition:'2014',classes:[{name:'Paladino',source,progression:[]}],subclasses:[{name:'Giuramento di Dedizione',parent:'Paladino',source,progression:[{level:7,label:'Aura di Devozione'},{level:18,label:'Aura di Devozione: ampliamento'}]},{name:'Giuramento di Vendetta',parent:'Paladino',source,progression:[{level:7,label:'Aura di Devozione'}]}]};const r=auditRuleCoverage2014(c),p=r.profiles.find(x=>x.subclass==='Giuramento di Dedizione'),q=r.profiles.find(x=>x.subclass==='Giuramento di Vendetta');expect(p.issues.some(r=>r.name.includes('Aura di Devozione'))).toBe(false);expect(q.issues.some(r=>r.name==='Aura di Devozione')).toBe(true);
});
test('actual Ranger camouflage/Vanish and Rogue Steady Aim coverage links exact class tiers, not a wrong-tier duplicate',()=>{
 const c={edition:'2014',classes:[{name:'Ranger',source,progression:[{level:10,label:'Nascondersi in Piena Vista'},{level:14,label:'Svanire'},{level:13,label:'Svanire'}]},{name:'Ladro',source,progression:[{level:3,label:'Mira Ferma'},{level:2,label:'Mira Ferma'}]}]};
 const by=auditRuleCoverage2014(c).profiles;
 const ranger=by.find(x=>['Ranger','Esploratore'].includes(x.class));expect(ranger.issues.some(r=>r.level===10||r.level===14)).toBe(false);expect(ranger.issues.some(r=>r.name==='Svanire'&&r.level===13)).toBe(true);
 const rogue=by.find(x=>x.class==='Ladro');expect(rogue.issues.some(r=>r.level===3)).toBe(false);expect(rogue.issues.some(r=>r.name==='Mira Ferma'&&r.level===2)).toBe(true);
});

test('actual optional Magical Guidance and Rogue Elusive link only their exact class level and edition',()=>{
 const c={edition:'2014',classes:[{name:'Stregone',source,progression:[{level:5,label:'Guida Magica'},{level:4,label:'Guida Magica'}]},{name:'Ladro',source,progression:[{level:18,label:'Inafferrabile'},{level:17,label:'Inafferrabile'}]}]};
 const profiles=auditRuleCoverage2014(c).profiles;
 expect(profiles.find(r=>r.class==='Stregone').issues.filter(r=>r.name==='Guida Magica').map(r=>r.level)).toEqual([4]);
 expect(profiles.find(r=>r.class==='Ladro').issues.filter(r=>r.name==='Inafferrabile').map(r=>r.level)).toEqual([17]);
});

test('Star Map exact source and its free Guiding Bolt progression link only when both map-specific grants are present',()=>{
 const t={edition:'2014',title:'Calderone Omnicomprensivo di Tasha',page:40},sub={name:'Circolo delle Stelle',parent:'Druido',source:t,progression:[{level:2,label:'Carta Celeste: Guida; Dardo Tracciante sempre preparato e gratuito per un numero di lanci pari al bonus di competenza per riposo lungo'}]};
 const catalog={edition:'2014',classes:[{name:'Druido',source,progression:[]}],subclasses:[sub],featureInventory:[{id:'map',name:'Carta Celeste',source:{...t,page:39},parent:'Druido',subclass:sub.name,level:2}],spellAccess:[{name:'Guida',parent:'Druido',subclass:sub.name,source:t,classLevel:2,mode:'prepared',spellLevel:0,requires:'star-map'},{name:'Dardo Tracciante',parent:'Druido',subclass:sub.name,source:t,classLevel:2,mode:'prepared',spellLevel:1,requires:'star-map',freeFeature:'star-bolt'}]};
 const mapIssues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub.name).issues.filter(r=>r.name==='Carta Celeste'||r.name.startsWith('Dardo Tracciante'));
 expect(mapIssues(catalog)).toHaveLength(0);expect(mapIssues({...catalog,spellAccess:catalog.spellAccess.slice(0,1)})).toHaveLength(2);expect(mapIssues({...catalog,featureInventory:[{...catalog.featureInventory[0],source:{...t,title:'Altra fonte'}}]}).some(r=>r.name==='Carta Celeste')).toBe(true);
});

test('exact complete domain/oath/patron spell tables link only the real spell grant behavior and not a composite privilege or wrong source/card',()=>{
 const cleric={name:'Chierico',source,progression:[]},paladin={name:'Paladino',source,progression:[]},warlock={name:'Warlock',source,progression:[]};
 const dom={name:'Dominio della Vita',parent:'Chierico',source,progression:[{level:1,label:'Incantesimi del Dominio della Vita'},{level:1,label:'Competenze Bonus e Incantesimi del Dominio della Vita'}]};
 const oath={name:'Giuramento di Dedizione',parent:'Paladino',source,progression:[{level:3,label:'Incantesimi del Giuramento di Dedizione'}]};
 const patron={name:'Il Grande Antico',parent:'Warlock',source,progression:[{level:1,label:'Lista Ampliata degli Incantesimi'}]};
 const all=[];for(const [s,mode,tiers] of [[dom,'prepared',[1,3,5,7,9]],[oath,'prepared',[3,5,9,13,17]],[patron,'expanded',[1,3,5,7,9]]])for(let i=0;i<5;i++)for(let j=0;j<2;j++)all.push({name:`${s.name} ${i+1}-${j}`,parent:s.parent,subclass:s.name,mode,source,classLevel:tiers[i],spellLevel:i+1});
 const cards=all.map((r,i)=>({id:'s'+i,name:r.name,type:'spell',source,attributes:{livello:r.spellLevel,tempo_lancio:'1 azione',durata:'Istantanea'}}));
 const cat={edition:'2014',classes:[cleric,paladin,warlock],subclasses:[dom,oath,patron],spellAccess:all,baseSpells:cards};
 const issues=(x,s)=>auditRuleCoverage2014(x).profiles.find(p=>p.subclass===s).issues;
 expect(issues(cat,dom.name).some(r=>r.name==='Incantesimi del Dominio della Vita')).toBe(false);expect(issues(cat,dom.name).some(r=>r.name.startsWith('Competenze Bonus e'))).toBe(true);
 expect(issues(cat,oath.name).some(r=>r.name==='Incantesimi del Giuramento di Dedizione')).toBe(false);expect(issues(cat,patron.name).some(r=>r.name==='Lista Ampliata degli Incantesimi')).toBe(false);
 expect(issues({...cat,baseSpells:cards.slice(1)},dom.name).some(r=>r.name==='Incantesimi del Dominio della Vita')).toBe(true);
 expect(issues({...cat,spellAccess:all.map((r,i)=>i===0?{...r,mode:'expanded'}:r)},dom.name).some(r=>r.name==='Incantesimi del Dominio della Vita')).toBe(true);
 expect(issues({...cat,subclasses:[dom,oath,{...patron,progression:[{level:1,label:'Lista Ampliata degli Incantesimi del Celestiale'}]}]},patron.name).some(r=>r.name.includes('Celestiale'))).toBe(true);
});

test('Ranger Swarmkeeper spell heading includes the bonus cantrip and all five exact known tiers, not unrelated later grants',()=>{
 const ranger={name:'Esploratore',source,progression:[]},sub={name:'Custode degli Sciami',parent:'Esploratore',source,progression:[{level:3,label:'Magia del Custode degli Sciami'}]};const tiers=[[3,0],[3,1],[5,2],[9,3],[13,4],[17,5]],spellAccess=tiers.map(([classLevel,spellLevel],i)=>({name:'Prova '+i,parent:'Esploratore',subclass:sub.name,source,classLevel,spellLevel,mode:'prepared'}));const baseSpells=spellAccess.map((r,i)=>({id:'s'+i,name:r.name,type:'spell',source,attributes:{livello:r.spellLevel,tempo_lancio:'1 azione',durata:'Istantanea'}}));
 const cat={edition:'2014',classes:[ranger],subclasses:[sub],spellAccess,baseSpells};const issues=x=>auditRuleCoverage2014(x).profiles.find(p=>p.subclass===sub.name).issues;
 expect(issues(cat).some(r=>r.name==='Magia del Custode degli Sciami')).toBe(false);expect(issues({...cat,spellAccess:spellAccess.slice(1)}).some(r=>r.name==='Magia del Custode degli Sciami')).toBe(true);
});

test('specific verified Tasha optional advancement rows are linked only at exact source level and with real choices',()=>{
 const tasha={edition:'2014',title:'Calderone Omnicomprensivo di Tasha'};const row=(id,name,parent,level,page)=>({id,name,parent,level,source:{...tasha,page}});const cards=['Mano Magica','Raggio di Gelo','Guida','Luce'].map((name,i)=>({name,id:'c'+i,type:'spell',source,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea'}}));
 const c={edition:'2014',classes:[{name:'Guerriero',source,progression:[]},{name:'Esploratore',source,progression:[]},{name:'Mago',source,progression:[]},{name:'Chierico',source,progression:[]}],subclasses:[{name:'Maestro di Battaglia',parent:'Guerriero',source,progression:[{level:3,label:'Superiorità in Combattimento'}]}],featureInventory:[row('fighter','Versatilità Marziale','Guerriero',4,43),row('ranger','Versatilità Marziale (Ranger)','Esploratore',4,66),row('wizard','Formule Dei Trucchetti','Mago',3,53),row('cleric','Trucchetti Versatili','Chierico',4,31)],baseSpells:cards,baseSpellAccess:cards.map((v,i)=>({name:v.name,spellLevel:0,classes:[i<2?'wizard':'cleric']}))};
 const a=auditRuleCoverage2014(c);expect(a.profiles.filter(p=>!p.subclass).flatMap(p=>p.issues).filter(r=>['fighter','ranger','wizard','cleric'].includes(r.id))).toHaveLength(0);
 const wrong={...c,featureInventory:c.featureInventory.map(v=>v.id==='wizard'?{...v,source:{...v.source,page:54}}:v)};expect(auditRuleCoverage2014(wrong).profiles.find(p=>p.class==='Mago').issues).toContainEqual(expect.objectContaining({id:'wizard',status:'partial'}));
 const incomplete={...c,baseSpells:[]};expect(auditRuleCoverage2014(incomplete).profiles.find(p=>p.class==='Chierico').issues).toContainEqual(expect.objectContaining({id:'cleric',status:'partial'}));
});

test('verified 2014 movement, armor and sense features are linked only at their actual owning class tiers',()=>{
 const tier=(level,label)=>({level,label,source});const c={edition:'2014',classes:[{name:'Monaco',source,progression:[tier(1,'Difesa Senza Armatura e Arti Marziali'),tier(2,'Movimento Senza Armatura'),tier(6,'Colpi Potenziati dal Ki'),tier(9,'Movimento Senza Armatura migliorato'),tier(10,'Purezza Del Corpo')]},{name:'Barbaro',source,progression:[tier(1,'Difesa Senza Armatura'),tier(5,'Movimento Veloce'),tier(7,'Balzo Istintivo')]},{name:'Esploratore',source,progression:[tier(18,'Sensi Ferini'),tier(20,'Sterminatore di Nemici')]}]};expect(auditRuleCoverage2014(c).profiles.flatMap(p=>p.issues)).toEqual([]);
 const wrong={...c,classes:[{name:'Esploratore',source,progression:[tier(17,'Sensi Ferini'),tier(19,'Sterminatore di Nemici')]}]};expect(auditRuleCoverage2014(wrong).profiles[0].issues).toEqual(expect.arrayContaining([expect.objectContaining({name:'Sensi Ferini',status:'partial'}),expect.objectContaining({name:'Sterminatore di Nemici',status:'partial'})]));
});

test('Healer, Linguist, Poisoner, Gunner, Fey Teleportation and Dragon Fear have verified linked mechanics',()=>{const names=['Guaritore','Linguista','Maestria dei Veleni','Pistolero','Teletrasporto Fatato','Paura Draconica'];const r=auditRuleCoverage2014({edition:'2014',featInventory:names.map((name,i)=>({name,id:'f'+i,source}))});expect(r.feats.map(x=>x.status)).toEqual(names.map(()=> 'linked'));expect(r.complete).toBe(false);});

test('Warlock pact and Arcanum are linked only at documented class tiers with actual spell access',()=>{
 const spell=tier=>({id:'s'+tier,type:'spell',name:'Incantesimo '+tier,source,attributes:{livello:tier,tempo_lancio:'1 azione',durata:'Istantanea'}});
 const baseSpells=[0,1,6,7,8,9].map(spell);
 const baseSpellAccess=baseSpells.map(s=>({name:s.name,spellLevel:s.attributes.livello,classes:['warlock']}));
 const progression=[{level:1,label:'Magia del Patto'},{level:3,label:'Dono del Patto; Patto della Catena; Patto della Lama; Patto del Tomo'},{level:11,label:'Arcanum Mistico 6° livello'},{level:13,label:'Arcanum Mistico 7° livello'},{level:15,label:'Arcanum Mistico 8° livello'},{level:17,label:'Arcanum Mistico 9° livello'},{level:20,label:'Maestro dell’Occulto'}];
 const cat={edition:'2014',classes:[{name:'Warlock',source,progression}],baseSpells,baseSpellAccess};
 expect(auditRuleCoverage2014(cat).profiles[0].issues).toEqual([]);
 const bad={...cat,baseSpellAccess:baseSpellAccess.filter(x=>![0,6].includes(x.spellLevel)),classes:[{name:'Warlock',source,progression:[...progression,{level:16,label:'Arcanum Mistico 6° livello incorrectly matched'},{level:3,label:'Patto del Talismano'}]}]};
 const issues=auditRuleCoverage2014(bad).profiles[0].issues;
 expect(issues.map(x=>x.name)).toEqual(expect.arrayContaining(['Magia del Patto','Arcanum Mistico 6° livello','Patto del Talismano','Arcanum Mistico 6° livello incorrectly matched']));
});

test("Eldritch Adept has source-gated selections, prerequisites and replacement with all invocation engines reviewed",()=>{const r=auditRuleCoverage2014({edition:"2014",featInventory:[{id:"eldritch",name:"Adepto Occulto",source}]});expect(r.feats[0].status).toBe("linked");expect(r.complete).toBe(false);});

test('Fighter optional combat styles are linked only for exact Tasha source and available maneuver grant',()=>{
 const t={edition:'2014',title:'Calderone Omnicomprensivo di Tasha',page:43};
 const names=['Combattere Alla Cieca','Combattere Con Armi Da Lancio','Combattere Disarmato','Intercettazione','Tecnica Superiore','Opzioni Dello Stile Di Combattimento'];
 const catalog={edition:'2014',classes:[{name:'Guerriero',source,progression:[]}],subclasses:[{name:'Maestro di Battaglia',parent:'Guerriero',source,progression:[{level:3,label:'Superiorità in Combattimento'}]}],featureInventory:names.map((name,i)=>({name,id:'style-'+i,parent:'Guerriero',level:1,source:t}))};
 expect(auditRuleCoverage2014(catalog).profiles[0].issues).toEqual([]);
 const wrong={...catalog,subclasses:[],featureInventory:catalog.featureInventory.map((r,i)=>i===0?{...r,source:{...t,page:44}}:r)};
 expect(auditRuleCoverage2014(wrong).profiles[0].issues.map(r=>r.name)).toEqual(expect.arrayContaining([names[0],names[4],names[5]]));
});

test('Echo Knight verified resource effects and independent save retain exact source and tiers',()=>{
 const w=page=>({edition:'2014',title:"Explorer's Guide to Wildemount",page});
 const name="Cavaliere dell'Eco",features=[["Manifestare Eco",3,183],["Incarnazione Scatenata",3,183],["Avatar dell'Eco",7,183],["Martire d'Ombra",10,183],["Recuperare Potenziale",15,184],["Legione di Uno",18,184]];
 const cat={edition:'2014',classes:[{name:'Guerriero',source,progression:[]}],subclasses:[{name,parent:'Guerriero',source:w(183),progression:features.map(([label,level])=>({label,level}))}],featureInventory:features.map(([n,level,page],i)=>({id:'echo-'+i,name:n,parent:'Guerriero',subclass:name,level,source:w(page)}))};
 const profile=auditRuleCoverage2014(cat).profiles.find(p=>p.subclass===name);
 expect(profile.issues).toEqual([]);
 const wrong={...cat,featureInventory:cat.featureInventory.map((r,i)=>i===1?{...r,source:w(184)}:r)};
 expect(auditRuleCoverage2014(wrong).profiles.find(p=>p.subclass===name).issues.map(r=>r.name)).toContain('Incarnazione Scatenata');
});


test('Stars constellation tier and Fighting Initiate verified actual changes are linked, not a wrong source',()=>{
 const t={edition:'2014',title:'Calderone Omnicomprensivo di Tasha',page:41},name='Circolo delle Stelle';
 const cat={edition:'2014',classes:[{name:'Druido',source,progression:[]}],subclasses:[{name,parent:'Druido',source:t,progression:[{level:10,label:"Costellazioni Scintillanti; Drago volo 6 m, fluttuazione; può cambiare costellazione durante l’effetto"}]}],featureInventory:[{id:'stars10',name:'Costellazioni Scintillanti',parent:'Druido',subclass:name,level:10,source:t}],featInventory:[{id:'feat-fighting-initiate',name:'Rudimenti da Guerriero',source:t}]};
 const r=auditRuleCoverage2014(cat);expect(r.profiles.find(p=>p.subclass===name).issues).toEqual([]);expect(r.feats[0].status).toBe('linked');
 const wrong={...cat,featureInventory:[{...cat.featureInventory[0],source:{...t,page:40}}]};expect(auditRuleCoverage2014(wrong).profiles.find(p=>p.subclass===name).issues.map(x=>x.name)).toContain('Costellazioni Scintillanti');
});

test("Tasha exact supplemental Tactical Assessment and Bait and Switch are linked only with complete verified option set",()=>{
 const t={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43},sub="Maestro di Battaglia";
 const names=["Imboscata","Scambio","Preparazione","Lancio Rapido","Colpo Afferrante","Presenza Imponente","Valutazione Tattica"];
 const cat={edition:"2014",classes:[{name:"Guerriero",source,progression:[]}],subclasses:[{name:sub,parent:"Guerriero",source,progression:[{level:3,label:"Superiorità in Combattimento"}]}],featureInventory:names.map((name,i)=>({id:"supplement-"+i,name,parent:"Guerriero",subclass:sub,level:3,source:t}))};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub).issues.map(r=>r.name);
 expect(issues(cat)).not.toContain("Valutazione Tattica");expect(issues(cat)).not.toContain("Scambio");
 const incomplete={...cat,featureInventory:cat.featureInventory.filter(r=>r.name!=="Preparazione")};
 expect(issues(incomplete)).toEqual(expect.arrayContaining(["Scambio","Valutazione Tattica"]));
 const wrong={...cat,featureInventory:cat.featureInventory.map(r=>r.name==="Valutazione Tattica"?{...r,source:{...t,page:44}}:r)};
 expect(issues(wrong)).toContain("Valutazione Tattica");
});

test("Stars level two constellations and Cosmic Omen require the actual reviewed Italian source and exact tier",()=>{
 const t={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:40},sub="Circolo delle Stelle";
 const cat={edition:"2014",classes:[{name:"Druido",source,progression:[]}],subclasses:[{name:sub,parent:"Druido",source:t,progression:[{level:2,label:"Forma Siderale: Arciere 1d8+Saggezza radioso; Calice cura 1d8+Saggezza extra; Drago minimo 10 nei tiri pertinenti"},{level:6,label:"Presagio Cosmico: reazione per aggiungere o sottrarre 1d6 a un tiro, usi pari alla competenza per riposo lungo"}]}],featureInventory:[{id:"stars",name:"Forma Siderale",parent:"Druido",subclass:sub,level:2,source:t},{id:"omen",name:"Profezia Cosmica",parent:"Druido",subclass:sub,level:6,source:t}]};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub).issues.map(r=>r.name);
 expect(issues(cat)).toEqual([]);
 const wrong={...cat,featureInventory:cat.featureInventory.map(r=>({...r,source:{...t,page:41}}))};
 expect(issues(wrong)).toEqual(expect.arrayContaining(["Forma Siderale","Calice cura 1d8+Saggezza extra","Profezia Cosmica"]));
});

test("Battle Master original PHB tool and superiority tiers have exact source and actual class-level resources",()=>{
 const phb=page=>({edition:"2014",title:"Manuale del Giocatore",page}),t={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43},sub="Maestro di Battaglia";
 const specs=[["Studioso di Guerra",3,73],["Superiorità in Combattimento",3,73],["Superiorità in Combattimento Migliorata (d10)",10,74],["Superiorità in Combattimento Migliorata (d12)",18,74]];
 const names=["Imboscata","Scambio","Preparazione","Lancio Rapido","Colpo Afferrante","Presenza Imponente","Valutazione Tattica"];
 const cat={edition:"2014",classes:[{name:"Guerriero",source:phb(72),progression:[]}],subclasses:[{name:sub,parent:"Guerriero",source:phb(73),progression:[{level:3,label:"Superiorità in Combattimento: manovre e dadi di superiorità; Studente di Guerra: competenza in strumenti artigianali"},{level:10,label:"Superiorità in Combattimento Migliorata: i dadi di superiorità diventano d10"},{level:18,label:"Superiorità in Combattimento Migliorata: dadi di superiorità d12"}]}],tools:[{id:"smith",name:"Strumenti da fabbro",key:"fabbro",kind:"artisan",source:phb(154)}],featureInventory:[...specs.map(([name,level,page],i)=>({id:"core-"+i,name,parent:"Guerriero",subclass:sub,level,source:phb(page)})),...names.map((name,i)=>({id:"supplement-"+i,name,parent:"Guerriero",subclass:sub,level:3,source:t}))]};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub).issues.map(r=>r.name);
 for(const [name] of specs)expect(issues(cat)).not.toContain(name);
 expect(issues({...cat,tools:[]})).toContain("Studioso di Guerra");
 const wrong={...cat,featureInventory:cat.featureInventory.map(r=>r.name.endsWith("(d12)")?{...r,source:phb(73)}:r)};
 expect(issues(wrong)).toContain("Superiorità in Combattimento Migliorata (d12)");
});

test("Monk spoken comprehension is linked at actual class 13; aging and optional Ranger focus remain honestly partial",()=>{
 const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:12,label:"Lingua del Sole e della Luna"},{level:13,label:"Lingua del Sole e della Luna"},{level:15,label:"Corpo Senza Tempo"}]},{name:"Ranger",source,progression:[{level:2,label:"Focus da Incantatore (Ranger)"}]}]};
 const audit=auditRuleCoverage2014(catalog),monk=audit.profiles.find(p=>p.class==="Monaco"&&!p.subclass),ranger=audit.profiles.find(p=>p.class==="Ranger"&&!p.subclass);
 expect(monk.issues).not.toContainEqual(expect.objectContaining({name:"Lingua del Sole e della Luna",level:13}));
 expect(monk.issues).toContainEqual(expect.objectContaining({name:"Lingua del Sole e della Luna",level:12}));
 expect(monk.issues).toContainEqual(expect.objectContaining({name:"Corpo Senza Tempo",level:15,status:"partial"}));
 expect(ranger.issues).toContainEqual(expect.objectContaining({name:"Focus da Incantatore (Ranger)",level:2,status:"partial"}));
});

test("Druid natural age calculator moves the correct 18th-level rule from display-only to partial, not a fully simulated campaign calendar",()=>{
 const catalog={edition:"2014",classes:[{name:"Druido",source,progression:[{level:18,label:"Corpo Senza Tempo"}]}]};
 const r=auditRuleCoverage2014(catalog);expect(r.profiles[0].issues).toContainEqual(expect.objectContaining({name:"Corpo Senza Tempo",level:18,status:"partial"}));expect(r.complete).toBe(false);
});

test("Tasha Monk optional choices require the exact imported page, class tier and actual engine",()=>{
 const t={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:56},phb={edition:"2014",title:"Manuale del Giocatore",page:89};
 const specs=[["Arma Personalizzata",2],["Attacco Infuso Di Ki",3],["Guarigione Accelerata",4],["Mira Focalizzata",5]];
 const cat={edition:"2014",classes:[{name:"Monaco",source:phb,progression:[{level:2,label:"Ki e Movimento Senza Armatura"}]}],featureInventory:specs.map(([name,level],i)=>({id:"monk-"+i,name,parent:"Monaco",level,source:t}))};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.class==="Monaco"&&!p.subclass).issues.map(x=>x.name);
 expect(issues(cat)).toEqual([]);
 expect(issues({...cat,featureInventory:cat.featureInventory.map(r=>({...r,source:{...t,page:57}}))})).toEqual(expect.arrayContaining(specs.map(x=>x[0])));
 expect(issues({...cat,featureInventory:cat.featureInventory.map(r=>({...r,level:r.level+1}))})).toEqual(expect.arrayContaining(specs.map(x=>x[0])));
});

test("PHB Monk base tier review requires original table, individual source pages, and verified Astral Projection",()=>{
 const phb=page=>({edition:"2014",title:"Manuale del Giocatore",page});
 const specs=[["Deviare Proiettili",3,91],["Colpo Stordente",5,92],["Corpo Senza Tempo",15,92],["Corpo Vuoto",18,92]],astral={id:"reference:astral",reference_ids:["astral"],name:"Proiezione Astrale",type:"spell",source:phb(264),attributes:{livello:9,tempo_lancio:"1 ora",durata:"Speciale",concentrazione:false}};
 const cat={edition:"2014",classes:[{name:"Monaco",source:phb(89),progression:[{level:2,label:"Ki e Movimento Senza Armatura"},{level:3,label:"Tradizione Monastica e Deviare Proiettili"},{level:5,label:"Attacco Extra e Colpo Stordente"},{level:15,label:"Corpo Senza Tempo"},{level:18,label:"Corpo Vuoto"}]}],featureInventory:specs.map(([name,level,page],i)=>({id:"core-"+i,name,parent:"Monaco",level,source:phb(page)})),baseSpells:[astral],baseSpellAccess:[{name:astral.name,spellLevel:9,classes:["wizard","cleric","warlock"],coreIndexed:true}]};
 const issues=c=>auditRuleCoverage2014(c).profiles[0].issues.map(x=>x.name);
 expect(issues(cat)).toEqual(["Tradizione Monastica"]);
 expect(issues({...cat,baseSpells:[]})).toContain("Corpo Vuoto");
 expect(issues({...cat,featureInventory:cat.featureInventory.map(r=>({...r,source:phb(93)}))})).toEqual(expect.arrayContaining(specs.map(x=>x[0])));
 const wrong={...cat,classes:[{...cat.classes[0],source:phb(88)}]};
 expect(issues(wrong)).toEqual(expect.arrayContaining(["Ki",...specs.map(x=>x[0])]));
});
test("Xanathar Dwarven Fortitude is linked only to the exact original source with actual Dodge and own Hit Die tests",()=>{
 const x={edition:"2014",title:"Guida Onnicomprensiva di Xanathar",page:76},feat={name:"Tempra Nanica",id:"dwarf",source:x};
 const audit=source=>auditRuleCoverage2014({edition:"2014",featInventory:[{...feat,source}]}).feats[0].status;
 expect(audit(x)).toBe("linked");expect(audit({...x,page:75})).toBe("partial");expect(audit({...x,title:"Altro"})).toBe("partial");
});

test("Ranger core exploration and five optional Tasha rules require the exact imported source and independently reviewed Primal spells",()=>{
 const phb=page=>({edition:"2014",title:"Manuale del Giocatore",page}),tasha=page=>({edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page});
 const optional=[["Avversario Prescelto",1,65],["Esploratore Esperto",1,65],["Focus da Incantatore (Ranger)",2,66],["Consapevolezza Primitiva",3,66],["Velo della Natura",10,66]];
 const spells=[["Parlare con gli Animali",1,258],["Percezione delle Bestie",2,261],["Parlare con i Vegetali",3,258],["Localizza Creatura",4,248],["Comunione con la Natura",5,223]].map(([name,livello,page],i)=>({id:"s"+i,name,type:"spell",source:phb(page),attributes:{livello,tempo_lancio:"1 azione",durata:"10 minuti"}}));
 const cat={edition:"2014",classes:[{name:"Esploratore",source:phb(102),progression:[{level:1,label:"Nemico Prescelto; Esploratore Nato"},{level:6,label:"Nemico Prescelto; Esploratore Nato"},{level:10,label:"Esploratore Nato"},{level:14,label:"Nemico Prescelto"}]}],featureInventory:[{id:"favored",name:"Nemico Prescelto",parent:"Esploratore",level:1,source:phb(104)},...optional.map(([name,level,page],i)=>({id:"o"+i,name,parent:"Esploratore",level,source:tasha(page)}))],baseSpells:spells};
 const issues=c=>auditRuleCoverage2014(c).profiles[0].issues.map(x=>x.name);
 expect(issues(cat)).toEqual([]);
 expect(issues({...cat,baseSpells:spells.slice(0,4)})).toContain("Consapevolezza Primitiva");
 expect(issues({...cat,featureInventory:cat.featureInventory.map(r=>({...r,source:r.id==="favored"?phb(105):tasha(67)}))})).toEqual(expect.arrayContaining(["Nemico Prescelto",...optional.map(x=>x[0])]));
 expect(issues({...cat,classes:[{...cat.classes[0],source:phb(103)}]})).toEqual(expect.arrayContaining(["Nemico Prescelto","Esploratore Nato"]));
});

test("Sorcerer original class metamagic tiers and Tasha options use exact sources and actual class-level progression",()=>{
 const phb=page=>({edition:"2014",title:"Manuale del Giocatore",page}),t={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:71};
 const cat={edition:"2014",classes:[{name:"Stregone",source:phb(107),progression:[{level:3,label:"Metamagia"},{level:10,label:"Metamagia aggiuntiva"},{level:17,label:"Metamagia aggiuntiva"}]}],featureInventory:[{id:"phb",name:"Metamagia",parent:"Stregone",level:3,source:phb(109)},{id:"t",name:"Opzioni della Metamagia",parent:"Stregone",level:3,source:t}]};
 const issues=c=>auditRuleCoverage2014(c).profiles[0].issues;
 expect(issues(cat)).toEqual([]);
 expect(issues({...cat,featureInventory:[cat.featureInventory[0],{...cat.featureInventory[1],source:{...t,page:72}}]})).toEqual([expect.objectContaining({name:"Opzioni della Metamagia",status:"partial"})]);
 expect(issues({...cat,featureInventory:[{...cat.featureInventory[0],source:phb(110)},cat.featureInventory[1]]}).map(r=>r.name)).toEqual(expect.arrayContaining(["Metamagia","Metamagia aggiuntiva","Opzioni della Metamagia"]));
});
test("Reviewed casting feats require original pages and correct independent caster eligibility and class lists",()=>{
 const phb=page=>({edition:"2014",title:"Manuale del Giocatore",page}),t={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:80};
 const feats=[{id:"w",name:"Incantatore da Guerra",source:phb(168)},{id:"m",name:"Adepto di Metamagia",source:t},{id:"i",name:"Iniziato Alla Magia",source:phb(168)}];
 const classes=["bard","cleric","druid","sorcerer","warlock","wizard"],cards=[["Luce",0],["Guida",0],["Benedizione",1]].map(([name,livello],i)=>({id:"s"+i,name,type:"spell",source:phb(220+i),attributes:{livello,tempo_lancio:"1 azione",durata:"1 minuto"}}));
 const cat={edition:"2014",featInventory:feats,baseSpells:cards,baseSpellAccess:cards.map(c=>({name:c.name,spellLevel:c.attributes.livello,classes,coreIndexed:true}))};
 const statuses=c=>auditRuleCoverage2014(c).feats.map(r=>r.status);
 expect(statuses(cat)).toEqual(["linked","linked","linked"]);
 expect(statuses({...cat,baseSpells:[]})).toEqual(["linked","linked","partial"]);
 expect(statuses({...cat,featInventory:feats.map(f=>({...f,source:{...f.source,page:f.source.page+1}}))})).toEqual(["partial","partial","partial"]);
});

test("Druid/Cleric core source review uses verified component spells, actual aging calculation and Channel Divinity tiers",()=>{
 const phb=page=>({edition:"2014",title:"Manuale del Giocatore",page}),t={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:31};
 const cards=[["Cura Ferite",1,233,false],["Bagliore Lunare",2,218,true]].map(([name,livello,page,material],i)=>({id:"d"+i,name,type:"spell",source:phb(page),attributes:{livello,tempo_lancio:"1 azione",durata:"1 minuto",casting_components_verified:{material,somatic:true,verbal:true,materialExempt:true}}}));
 const cat={edition:"2014",classes:[{name:"Druido",source:phb(64),progression:[{level:18,label:"Corpo Senza Tempo e Incantesimi Bestiali"},{level:20,label:"Arcidruido"}]},{name:"Chierico",source:phb(56),progression:[{level:2,label:"Incanalare Divinità"}]}],featureInventory:[{id:"arch",name:"Arcidruido",parent:"Druido",level:20,source:phb(67)},{id:"blessed",name:"Colpi Benedetti",parent:"Chierico",level:8,source:t}],baseSpells:cards,baseSpellAccess:cards.map(c=>({name:c.name,spellLevel:c.attributes.livello,classes:["druid"],coreIndexed:true}))};
 const issues=c=>auditRuleCoverage2014(c).profiles.flatMap(p=>p.issues.map(r=>r.name));
 expect(issues(cat)).toEqual([]);
 expect(issues({...cat,baseSpells:[]})).toEqual(expect.arrayContaining(["Incantesimi Bestiali","Arcidruido"]));
 expect(issues({...cat,featureInventory:[{...cat.featureInventory[0],source:phb(68)},{...cat.featureInventory[1],source:{...t,page:32}}]})).toEqual(expect.arrayContaining(["Arcidruido","Colpi Benedetti"]));
});

test("Artificer exact Tasha operations and individual infused items are linked, unknown replica tables remain partial",()=>{
 const t=page=>({edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page}),e={edition:"2014",title:"Eberron: Rinascita dopo l’Ultima Guerra",page:55};
 const r=(name,level,source=t(13))=>({id:name,name,parent:"Artefice",level,source});
 const infusion={id:"weapon",name:"Arma Migliorata",key:"arma migliorata",target:"weapon",level:2,source:t(21)};
 const craft={id:"heal",name:"Cura Ferite",type:"spell",source:{edition:"2014"},attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea"}};
 const cat={edition:"2014",classes:[{name:"Artefice",source:t(10),progression:[{level:1,label:"Inventore Magico"},{level:3,label:"Lo Strumento Più Adatto"},{level:6,label:"Maestria negli Strumenti"},{level:11,label:"Oggetto che Custodisce l'Incantesimo"}]}],featureInventory:[r("Inventore Magico",1,e),r("Lo Strumento Più Adatto",3),r("Maestria Negli Strumenti",6),r("Oggetto Che Custodisce L'Incantesimo",11,t(14)),r("Arma Migliorata",2,t(21)),r("Replicare Un Oggetto Magico",2,t(23))],infusions:[infusion],replicas:[],tools:[{id:"smith",name:"Strumenti da Fabbro",key:"strumenti da fabbro",kind:"artisan",source:t(13)}],baseSpells:[craft],baseSpellAccess:[{name:craft.name,spellLevel:1,classes:["artificer"],coreIndexed:true}]};
 const issues=c=>auditRuleCoverage2014(c).profiles[0].issues.map(x=>x.name);
 expect(issues(cat)).toEqual(["Replicare Un Oggetto Magico"]);
 expect(issues({...cat,infusions:[]})).toContain("Arma Migliorata");
 expect(issues({...cat,tools:[]})).toEqual(expect.arrayContaining(["Lo Strumento Più Adatto","Maestria Negli Strumenti"]));
 expect(issues({...cat,baseSpells:[]})).toContain("Oggetto Che Custodisce L'Incantesimo");
});

test("Artificer item crafting, sixth attunement and Soul are exact source gated; unknown Savant restrictions stay partial",()=>{
 const t=page=>({title:"Calderone Omnicomprensivo di Tasha",edition:"2014",page}),e={title:"Eberron: Rinascita dopo l’Ultima Guerra",edition:"2014",page:59};
 const progress=[{level:10,label:"Adepto degli Oggetti Magici"},{level:14,label:"Sapiente degli Oggetti Magici"},{level:18,label:"Maestro degli Oggetti Magici"},{level:20,label:"Anima dell'Artificio"}];
 const rows=progress.map((r,i)=>({name:r.label,id:"magic"+i,parent:"Artefice",level:r.level,source:i===3?e:t(i===0?13:14)}));
 const cat={edition:"2014",classes:[{name:"Artefice",source:t(10),progression:progress}],featureInventory:rows};
 const issues=x=>auditRuleCoverage2014(x).profiles[0].issues;expect(issues(cat).map(r=>r.name)).toEqual(["Sapiente degli Oggetti Magici"]);
 expect(issues({...cat,featureInventory:rows.map(r=>({...r,source:{...r.source,page:999}}))}).map(r=>r.name)).toEqual(expect.arrayContaining(progress.map(r=>r.label)));
});

test("Eberron exact Adept, Right Tool alias and three original infusions link only with the correct page, targets and attunement",()=>{
 const t={title:"Calderone Omnicomprensivo di Tasha",edition:"2014",page:10},e=page=>({title:"Eberron: Rinascita dopo l’Ultima Guerra",edition:"2014",page});
 const progress=[{level:3,label:"Lo Strumento Più Adatto"},{level:10,label:"Adepto degli Oggetti Magici"}],inf=[{name:"Difesa Potenziata",key:"difesa potenziata",level:2,target:"defense",attune:false,source:e(63)},{name:"Focus Arcano Potenziato",key:"focus arcano potenziato",level:2,target:"focus",attune:true,source:e(63)},{name:"Scudo Repellente",key:"scudo repellente",level:6,target:"shield",attune:true,source:e(64)}];
 const rows=[{name:"Mestiere Appropriato",level:3,source:e(58)},{name:"Adepto degli Oggetti Magici",level:10,source:e(58)},...inf].map((r,i)=>({...r,id:"e"+i,parent:"Artefice"}));const cat={edition:"2014",classes:[{name:"Artefice",source:t,progression:progress}],featureInventory:rows,infusions:inf,tools:[{id:"smith",name:"Strumenti da Fabbro",key:"strumenti da fabbro",kind:"artisan",source:e(58)}]};
 const issues=x=>auditRuleCoverage2014(x).profiles[0].issues;expect(issues(cat).map(r=>r.name)).not.toEqual(expect.arrayContaining(rows.map(r=>r.name)));for(const r of rows)expect(issues(cat).map(i=>i.name)).not.toContain(r.name);
 expect(issues({...cat,featureInventory:rows.map(r=>({...r,source:{...r.source,page:999}}))}).map(i=>i.name)).toEqual(expect.arrayContaining(rows.map(r=>r.name)));
});

test("Eberron known infusions exact verified source links class-level knowledge progression, not an absent/wrong source",()=>{
 const t={title:"Calderone Omnicomprensivo di Tasha",edition:"2014",page:10},e={title:"Eberron: Rinascita dopo l’Ultima Guerra",edition:"2014",page:58},r={id:"known",name:"Infusioni Conosciute",parent:"Artefice",level:2,source:e};
 const cat={edition:"2014",classes:[{name:"Artefice",source:t,progression:[{level:2,label:"Infondere Oggetto"}]}],featureInventory:[r],infusions:[1,2,3,4,5].map(i=>({id:"i"+i,name:"Infusione "+i,key:"i"+i,level:2,target:"weapon",source:e}))};
 expect(auditRuleCoverage2014(cat).profiles[0].issues.map(x=>x.name)).not.toContain(r.name);expect(auditRuleCoverage2014({...cat,featureInventory:[{...r,source:{...e,page:999}}]}).profiles[0].issues.map(x=>x.name)).toContain(r.name);
});

test("Infusion core original source requires exact table identity, actual compatible objects, limit, ending and death timer",()=>{
 const t=page=>({title:"Calderone Omnicomprensivo di Tasha",edition:"2014",page}),e={title:"Eberron: Rinascita dopo l’Ultima Guerra",edition:"2014",page:58};
 const progress=[{level:2,label:"Infondere Oggetto"}],rows=[{name:"Infondere Oggetto",source:e},{name:"Infondere Un Oggetto",source:t(13)},{name:"Infondere Negli Oggetti",source:t(13)}].map((r,i)=>({...r,id:"core"+i,parent:"Artefice",level:2}));
 const inf=[{id:"weapon",name:"Arma Migliorata",key:"arma migliorata",target:"weapon",level:2,source:t(21)},{id:"defense",name:"Difesa Potenziata",key:"difesa potenziata",target:"defense",level:2,source:e},{id:"replica",name:"Replicare Un Oggetto Magico",key:"replicare un oggetto magico",target:"replica",level:2,source:t(23)}];
 const cat={edition:"2014",classes:[{name:"Artefice",source:t(10),progression:progress}],featureInventory:rows,infusions:inf,replicas:[{id:"bag",name:"Borsa conservante",level:2,attune:false,target:"bag",source:t(22)}],replicaTableCoverage:[{id:"table",level:2,expected:8,available:8,complete:true,source:t(22)}],weapons:[{id:"dagger",name:"Pugnale",source:t(10)}],gear:[{id:"shield",name:"Scudo",kind:"shield",source:t(10)}]};
 for(const row of rows)expect(auditRuleCoverage2014(cat).profiles[0].issues.map(x=>x.name)).not.toContain(row.name);
 expect(auditRuleCoverage2014({...cat,replicaTableCoverage:[]}).profiles[0].issues.map(x=>x.name)).toEqual(expect.arrayContaining(rows.map(r=>r.name)));
});

test("only the exact PHB page 83 Wizard book identity is linked after physical book and scroll collaudo",()=>{
 const source={edition:"2014",title:"Manuale del Giocatore",page:81};
 const row={id:"ref_445135a6957c5779a2a3d880e7f4ae0d",name:"Libro Degli Incantesimi",source:{...source,page:83},parent:"Mago",subclass:"",level:1};
 const cat={edition:"2014",classes:[{name:"Mago",source,progression:[{level:1,label:"Incantesimi"}]}],featureInventory:[row]};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.class==="Mago").issues;
 expect(issues(cat).some(r=>r.name===row.name)).toBe(false);
 expect(issues({...cat,featureInventory:[{...row,source:{...row.source,page:82}}]})).toEqual(expect.arrayContaining([expect.objectContaining({name:row.name,status:"partial"})]));
 expect(issues({...cat,featureInventory:[{...row,id:"fixture-unreviewed"}]})).toEqual(expect.arrayContaining([expect.objectContaining({name:row.name,status:"partial"})]));
});

test("Scribe quill exact Tasha owner identity is linked without claiming unverified same-name rows",()=>{
 const source={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:54,physicalPage:55};
 const row={id:"ref_642035fe11b07bd1de5f1614a180454d",name:"Calamo Incantato",source,parent:"Mago",subclass:"Ordine degli Scribi",level:2};
 const c={edition:"2014",classes:[{name:"Mago",source:{edition:"2014",title:"Manuale del Giocatore",page:81},progression:[]}],subclasses:[{name:"Ordine degli Scribi",parent:"Mago",source,progression:[]}],featureInventory:[row]};
 const issues=cat=>auditRuleCoverage2014(cat).profiles.find(p=>p.subclass==="Ordine degli Scribi").issues;
 expect(issues(c).some(r=>r.name===row.name)).toBe(false);
 expect(issues({...c,featureInventory:[{...row,id:"unreviewed"}]})).toEqual(expect.arrayContaining([expect.objectContaining({name:row.name,status:"partial"})]));
 expect(issues({...c,featureInventory:[{...row,source:{...source,physicalPage:56}}]})).toEqual(expect.arrayContaining([expect.objectContaining({name:row.name,status:"partial"})]));
});

test("Scrivano Arcano links only the exact owner Tasha crafting and personal scroll source",()=>{
 const source={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:55,physicalPage:56};
 const row={id:"ref_8c74c6df72bfd004db50714afb253e74",name:"Scrivano Arcano",source,parent:"Mago",subclass:"Ordine degli Scribi",level:10};
 const c={edition:"2014",classes:[{name:"Mago",source:{edition:"2014",title:"Manuale del Giocatore",page:81},progression:[]}],subclasses:[{name:"Ordine degli Scribi",parent:"Mago",source,progression:[]}],featureInventory:[row]};
 const issues=cat=>auditRuleCoverage2014(cat).profiles.find(p=>p.subclass==="Ordine degli Scribi").issues;
 expect(issues(c).some(r=>r.name===row.name)).toBe(false);
 expect(issues({...c,featureInventory:[{...row,id:"unreviewed"}]})).toEqual(expect.arrayContaining([expect.objectContaining({name:row.name,status:"partial"})]));
});

test("Communione con il Testo exact owner Tasha identity is linked after loss and automatic insufficient-book checks",()=>{
 const source={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:55,physicalPage:56};
 const row={id:"ref_9d1876cdefdeca3179519c38ee6a4809",name:"Comunione con il Testo",source,parent:"Mago",subclass:"Ordine degli Scribi",level:14};
 const c={edition:"2014",classes:[{name:"Mago",source:{edition:"2014",title:"Manuale del Giocatore",page:81},progression:[]}],subclasses:[{name:"Ordine degli Scribi",parent:"Mago",source,progression:[]}],featureInventory:[row]};
 const issues=cat=>auditRuleCoverage2014(cat).profiles.find(p=>p.subclass==="Ordine degli Scribi").issues;
 expect(issues(c).some(r=>r.name===row.name)).toBe(false);
 expect(issues({...c,featureInventory:[{...row,source:{...source,page:56}}]})).toEqual(expect.arrayContaining([expect.objectContaining({name:row.name,status:"partial"})]));
});

test("exact Grappling Strike metadata is linked following named actual hit and persisted grapple tests; other IDs remain partial",()=>{
 const t={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43},sub="Maestro di Battaglia";
 const names=["Imboscata","Scambio","Preparazione","Lancio Rapido","Colpo Afferrante","Presenza Imponente","Valutazione Tattica"];
 const cat={edition:"2014",classes:[{name:"Guerriero",source,progression:[]}],subclasses:[{name:sub,parent:"Guerriero",source,progression:[{level:3,label:"Superiorità in Combattimento"}]}],featureInventory:names.map((name,i)=>({id:name==="Colpo Afferrante"?"ref_7ba271f5cfac5556b68680da460974b1":"supplement-"+i,name,parent:"Guerriero",subclass:sub,level:3,source:t}))};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub).issues.map(r=>r.name);
 expect(issues(cat)).not.toContain("Colpo Afferrante");
 expect(issues({...cat,featureInventory:cat.featureInventory.map(r=>r.name==="Colpo Afferrante"?{...r,id:"unverified-alias"}:r)})).toContain("Colpo Afferrante");
});
test("Life Domain exact PHB bonus proficiency records linked with secondary Cleric1 actual heavy training",()=>{
 const phb={edition:"2014",title:"Manuale del Giocatore",page:63},sub="Dominio della Vita";
 const feature={id:"ref_abf95d32488c4fee2fb51c573ef40dae",name:"Competenza Bonus (Vita)",canonicalName:"Competenza Bonus",parent:"Chierico",subclass:sub,level:1,source:phb};
 const second={...feature,id:"ref_5ee9027843c0298d9d18cf106d541461",name:"Competenze Bonus (Vita)",canonicalName:undefined};
 const cat={edition:"2014",classes:[{name:"Chierico",source:phb,progression:[]}],subclasses:[{name:sub,parent:"Chierico",source:phb,progression:[{level:1,label:"Competenze Bonus (Vita)"}]}],featureInventory:[feature,second]};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub).issues.map(r=>r.name);
 expect(issues(cat)).not.toContain("Competenza Bonus");
 expect(issues({...cat,featureInventory:[{...feature,source:{...phb,page:64}},second]})).toContain("Competenza Bonus");
});

test("Xanathar supplemental invocation heading linked only for exact owner row and all fourteen linked source options",()=>{
 const source={edition:"2014",title:"Guida Onnicomprensiva di Xanathar",page:60};
 const heading={id:"ref_56d1101644ff5772a5421b44b7467bde",name:"Suppliche Occulte (Xanathar)",parent:"Warlock",level:2,source};
 const keys=["aspect-moon","cloak-flies","eldritch-smite","ghost-gaze","gift-depths","gift-ever-living","grasp-hadar","improved-pact-weapon","lance-lethargy","maddening-hex","relentless-hex","shroud-shadow","tomb-levistus","tricksters-escape"];
 const cat={edition:"2014",classes:[{name:"Warlock",source,progression:[]}],subclasses:[],featureInventory:[heading],invocations:keys.map(key=>({id:key,name:key,key,source}))};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.class==="Warlock"&&!p.subclass).issues.map(r=>r.name);
 expect(issues(cat)).not.toContain(heading.name);expect(issues({...cat,invocations:cat.invocations.slice(1)})).toContain(heading.name);
 expect(issues({...cat,featureInventory:[{...heading,id:"unknown"}]})).toContain(heading.name);
});
test("Life Divine Strike exact PHB rows are linked at Cleric level 8 only",()=>{
 const phb={edition:"2014",title:"Manuale del Giocatore",page:63},sub="Dominio della Vita";
 const feature={id:"ref_7656b3e1ed6da030ef94d8adea4439a3",name:"Colpo Divino (Vita)",canonicalName:"Colpo Divino",parent:"Chierico",subclass:sub,level:8,source:phb};
 const second={...feature,id:"ref_611b0a2df39dd26993135851ae7717c9",canonicalName:undefined};
 const cat={edition:"2014",classes:[{name:"Chierico",source:phb,progression:[]}],subclasses:[{name:sub,parent:"Chierico",source:phb,progression:[{level:8,label:"Colpo Divino (Vita)"}]}],featureInventory:[feature,second]};
 const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub).issues.map(r=>r.name);
 expect(issues(cat)).not.toContain("Colpo Divino");expect(issues({...cat,featureInventory:[{...feature,level:7},second]})).toContain("Colpo Divino");
});

test("PHB armor training feats are linked only at exact source identity with ability and prerequisite coverage",()=>{
 const source={edition:"2014",title:"Manuale del Giocatore",page:167};
 const feats=[{id:"ref_8151fb72abfe5282835a9aacba40009e",name:"Corazze Leggere",source},{id:"ref_563281602bc25673bf27eef87b1bd8a1",name:"Corazze Medie",source},{id:"ref_8bd6ab33c1435c8f9f57cacddd880c37",name:"Corazze Pesanti",source}];
 const cat={edition:"2014",classes:[],subclasses:[],featInventory:feats,feats};
 expect(auditRuleCoverage2014(cat).feats.every(f=>f.status==="linked")).toBe(true);
 const wrong={...cat,featInventory:feats.map(f=>({...f,source:{...source,page:168}}))};expect(auditRuleCoverage2014(wrong).feats.every(f=>f.status==="partial")).toBe(true);
});


test("Champion jump fragment links only to the exact PHB p72 Remarkable Athlete source row",()=>{
 const source={edition:"2014",title:"Manuale del Giocatore",page:72};
 const sub={name:"Campione",parent:"Guerriero",source,progression:[{level:7,label:"Atleta Straordinario: metà competenza aggiunta alle prove fisiche non già competenti; miglioramento dei salti"}]};
 const row={id:"ref_404df238be6d5f2a6a47e746fd4c75d8",name:"Atleta Straordinario",parent:"Guerriero",subclass:"Campione",level:7,source};
 const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[]}],subclasses:[sub],featureInventory:[row]};
 const issue=x=>auditRuleCoverage2014(x).profiles.find(p=>p.subclass==="Campione").issues.some(r=>r.name==="miglioramento dei salti");
 expect(issue(catalog)).toBe(false);
 expect(issue({...catalog,featureInventory:[]})).toBe(true);
 expect(issue({...catalog,featureInventory:[{...row,source:{...source,page:73}}]})).toBe(true);
 expect(issue({...catalog,featureInventory:[{...row,id:"unverified"}]})).toBe(true);
});

test('Samurai Strength before Death is linked only to the exact imported Xanathar page and class tier',()=>{
 const src={edition:'2014',title:'Guida Onnicomprensiva di Xanathar',page:32};const sub={name:'Samurai',parent:'Guerriero',source:src,progression:[{level:18,label:'Forza di fronte alla Morte: può continuare ad agire quando raggiunge 0 punti ferita'}]};const row={id:'ref_84f6486619db09ee0eaa8fa37ef76f29',name:'Forza di fronte alla Morte',parent:'Guerriero',subclass:'Samurai',level:18,source:src};const cat={edition:'2014',classes:[{name:'Guerriero',source:src,progression:[]}],subclasses:[sub],featureInventory:[row]};const missing=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass==='Samurai').issues.some(x=>x.id===row.id);
 expect(missing(cat)).toBe(false);expect(missing({...cat,featureInventory:[{...row,source:{...src,page:33}}]})).toBe(true);expect(missing({...cat,featureInventory:[{...row,level:17}]})).toBe(true);
});


test('Samurai composite proficiency and fighting spirit require their exact source and actual tier',()=>{
 const src={edition:"2014",title:"Guida Onnicomprensiva di Xanathar",page:32};const label="Competenza Bonus e Spirito Combattivo: vantaggio agli attacchi con arma e punti ferita temporanei";const sub={id:"ref_767d15c4031a5694b8f6f694a639829f",name:"Samurai",parent:"Guerriero",source:src,progression:[{level:3,label}]};const row={id:"ref_bd2b620394d55642bca44fb570f4684f",name:"Spirito Combattivo",parent:"Guerriero",subclass:"Samurai",level:3,source:src};const cat={edition:"2014",classes:[{name:"Guerriero",source:src,progression:[]}],subclasses:[sub],featureInventory:[row]};const missing=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass==="Samurai").issues.some(x=>x.name===label);
 expect(missing(cat)).toBe(false);expect(missing({...cat,featureInventory:[]})).toBe(true);expect(missing({...cat,subclasses:[{...sub,id:"other"}]})).toBe(true);
});


test("Swashbuckler actual melee retaliation and missed attack reroll link only exact Xanathar sources; external Panache remains partial",()=>{
 const source={edition:"2014",title:"Guida Onnicomprensiva di Xanathar",page:36};const sub={name:"Spadaccino",parent:"Ladro",source,progression:[{level:3,label:"Gioco di Gambe: il bersaglio attaccato non può effettuare attacco di opportunità"},{level:9,label:"Spavalderia: prova sociale"},{level:17,label:"Maestro Duellante: ripete un tiro mancato"}]};const row=(id,name,level)=>({id,name,level,parent:"Ladro",subclass:"Spadaccino",source});const rows=[row("ref_46418a691b11e5769a0071a3c616bf37","Gioco di Gambe",3),row("ref_7227e0d21a6df7a46f11f61c5635c83b","Spavalderia",9),row("ref_f9b7ad6927143fb212409720b82ee3d2","Maestro Duellante",17)];const cat={edition:"2014",classes:[{name:"Ladro",source,progression:[]}],subclasses:[sub],featureInventory:rows};const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass==="Spadaccino").issues;
 expect(issues(cat).filter(i=>rows.some(r=>r.id===i.id)).map(i=>i.name)).toEqual(["Spavalderia"]);expect(issues({...cat,featureInventory:[{...rows[0],source:{...source,page:37}},...rows.slice(1)]}).some(i=>i.id===rows[0].id)).toBe(true);expect(issues({...cat,featureInventory:[...rows.slice(0,2),{...rows[2],level:16}]}).some(i=>i.id===rows[2].id)).toBe(true);
});


test("Long Death events require exact SCAG source rows and effective Wisdom",()=>{
 const src={edition:"2014",title:"Guida degli Avventurieri alla Costa della Spada",page:134};const r=(id,name,level,page)=>({id,name,level,parent:"Monaco",subclass:"Via della Lunga Morte",source:{...src,page}});const rows=[r("ref_8d926dce8736d5a83cc39449662d5185","Tocco della Morte",3,134),r("ref_93eef50e4929732038367bf8c56c9329","Ora del Mietitore",6,134),r("ref_4701da1e7385094da60aecaeef799f80","Tocco della Lunga Morte",17,135)];const sub={id:"ref_954d19c5221d4159881f6fd7e889a751",name:"Via della Lunga Morte",parent:"Monaco",source:src,progression:rows.map(x=>({level:x.level,label:x.name+": descrizione verificata"}))};const cat={edition:"2014",classes:[{name:"Monaco",source:src,progression:[]}],subclasses:[sub],featureInventory:rows};const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass==="Via della Lunga Morte").issues;
 expect(issues(cat).filter(i=>rows.some(r=>r.id===i.id))).toHaveLength(0);expect(issues({...cat,featureInventory:[...rows.slice(0,2),{...rows[2],source:src}]}).some(i=>i.id===rows[2].id)).toBe(true);
});


test("Zealot imported resurrection waiver and rage beyond death are linked only with exact source and actual spell options",()=>{
 const src={edition:"2014",title:"Guida Onnicomprensiva di Xanathar",page:12};const sub={name:"Cammino Dello Zelota",parent:"Barbaro",source:src,progression:[{level:3,label:"Guerriero degli Dèi: ritorno in vita agevolato"},{level:14,label:"Ira Imperitura: resta cosciente"}]};const row=(id,name,level)=>({id,name,level,parent:"Barbaro",subclass:sub.name,source:src});const rows=[row("ref_6e376e31beb80a0940ab4c58345d302a","Guerriero degli Dèi",3),row("ref_542600e303ffbab93323345c08cb4ad4","Ira Imperitura",14)];const spell=(name,id,livello,page)=>({id:'reference:'+id,reference_ids:[id],name,type:'spell',source:{title:'Manuale del Giocatore',edition:'2014',page},attributes:{livello,tempo_lancio:'1 azione',durata:'Istantanea',casting_components_verified:{material:true,materialExempt:false}}});const baseSpells=[spell('Rinascita','ref_4022de29bed750cfbf7fb59b499a8197',3,271),spell('Rianimare Morti','ref_2d8869ad8012501cbe9dd73744105585',5,270),spell('Resurrezione','ref_0391ff6c996555f29a97b9db951acee4',7,270),spell('Resurrezione Pura','ref_90a80a79388b5a83a85ccf5743d12aa7',9,270)];const cat={edition:'2014',classes:[{name:'Barbaro',source:src,progression:[]}],subclasses:[sub],featureInventory:rows,baseSpells};const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub.name).issues;
 expect(issues(cat).filter(i=>rows.some(r=>r.id===i.id))).toHaveLength(0);expect(issues({...cat,baseSpells:baseSpells.slice(0,3)}).some(i=>i.id===rows[0].id)).toBe(true);expect(issues({...cat,featureInventory:[rows[0],{...rows[1],level:13}]}).some(i=>i.id===rows[1].id)).toBe(true);
});


test("Divine Soul exact Xanathar source links Divine Magic, failed-roll resource and recovery tier",()=>{
 const source={edition:"2014",title:"Guida Onnicomprensiva di Xanathar",page:54};const sub={name:"Anima Divina",parent:"Stregone",source,progression:[{level:1,label:"Magia Divina: scelta; Prescelto dagli Dei: aggiunge 2d4"},{level:18,label:"Recupero Ultraterreno: recupera metà PF"}]};const row=(id,name,level)=>({id,name,level,parent:"Stregone",subclass:sub.name,source});const rows=[row("ref_afd64105c816502c4d74b0185b59d07d","Prescelto dagli Dèi",1),row("ref_32529e96df18565db6aa7f9ec6bbe91b","Recupero Ultraterreno",18),row("ref_0880b86db388364b90f95f81b46b8ae8","Magia Divina",1)];const cat={edition:"2014",classes:[{name:"Stregone",source,progression:[]}],subclasses:[sub],featureInventory:rows};const issues=c=>auditRuleCoverage2014(c).profiles.find(p=>p.subclass===sub.name).issues;
 expect(issues(cat).filter(i=>rows.some(r=>r.id===i.id))).toHaveLength(0);expect(issues({...cat,featureInventory:[rows[0],{...rows[1],level:17}]}).some(i=>i.id===rows[1].id)).toBe(true);expect(issues({...cat,featureInventory:[{...rows[0],source:{...source,page:55}},rows[1]]}).some(i=>i.id===rows[0].id)).toBe(true);
});
