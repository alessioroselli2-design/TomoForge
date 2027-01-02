import {learnInfusion,applyInfusion,infusionState,infusionLimits,infusionOptions,infusionTargets,infusionBonus} from "./artificerInfusions";
import {restGame} from "./characterPlay";
import {multiclassComposition} from "./classFeatures";
const src={edition:"2014",title:"Tasha"},record=(key,target,level=2)=>({id:key,key,name:key,target,level,source:src});
const catalog={edition:"2014",infusions:[record("arma migliorata","weapon"),record("ritorno dell arma","thrown"),record("colpo ripetuto","ammunition"),record("difesa potenziata","defense"),record("armatura resistente","armor",6),record("replicare un oggetto magico","replica")],replicas:[{id:"bag",name:"Borsa conservante",level:2,source:src},{id:"boots",name:"Stivali alati",level:10,source:src}],weapons:[{id:"p",name:"Pugnale",thrown:true,source:src},{id:"a",name:"Arco Corto",ammunition:true,source:src}],gear:[{id:"s",name:"Scudo",kind:"shield",source:src}]};
const base={classe:"Artefice",livello:2,int:16,punti_ferita:20,pf_attuali:20,equipaggiamento:["Pugnale","Arco Corto","Scudo","Borsa",{nome:"Pugnale",magico:true}]};
const merge=(a,p)=>({...a,...p});
test("learn up to four and infuse up to two, checked targets, oldest ends, long rest required",()=>{
 let a=base;
 for(const k of ["arma migliorata","ritorno dell arma","colpo ripetuto","difesa potenziata"])a=merge(a,learnInfusion(a,catalog,k));
 expect(infusionState(a).known).toHaveLength(4);
 expect(()=>learnInfusion(a,catalog,"replica:borsa conservante")).toThrow(/Limite/);
 expect(()=>learnInfusion(a,catalog,"armatura resistente")).toThrow();
 const [dagger,bow,shield]=infusionTargets(a,catalog);
 expect(infusionTargets(a,catalog)).toHaveLength(4);
 expect(()=>applyInfusion(a,catalog,"arma migliorata",dagger.id)).toThrow(/riposo lungo/);
 a=merge(a,restGame(a,"lungo"));
 expect(()=>applyInfusion(a,catalog,"ritorno dell arma",bow.id)).toThrow(/compatibile/);
 a=merge(a,applyInfusion(a,catalog,"ritorno dell arma",dagger.id));
 expect(()=>applyInfusion(a,catalog,"arma migliorata",dagger.id)).toThrow(/già infuso/);
 a=merge(a,applyInfusion(a,catalog,"colpo ripetuto",bow.id));
 a=merge(a,applyInfusion(a,catalog,"difesa potenziata",shield.id));
 expect(infusionState(a).active.map(r=>r.key)).toEqual(["colpo ripetuto","difesa potenziata"]);
 expect(infusionBonus(infusionState(a).active[1],{...a,livello:10})).toBe(2);
 expect(infusionState(merge(a,restGame(a,"breve"))).active).toHaveLength(2);
});
test("replication is separate per learned item and follows actual artificer level",()=>{
 const a={...base,...multiclassComposition([{classe:"Artefice",livello:2},{classe:"Chierico",livello:10}])};
 expect(infusionLimits(a)).toEqual({level:2,known:4,active:2});
 expect(infusionOptions(a,catalog).map(r=>r.optionKey)).toContain("replica:borsa conservante");
 expect(infusionOptions(a,catalog).map(r=>r.optionKey)).not.toContain("replica:stivali alati");
});

test("attunement capacity follows artificer level; ring charges recover only at dawn",()=>{
 const {attunementCapacity,attuneInfusion,useInfusion,recoverAllInfusionsAtDawn}=require("./artificerInfusions");
 const a={classe:"Artefice",livello:10,punti_ferita:30,pf_attuali:20,slot_incantesimi:[{livello:1,totale:4,usati:1}],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{},short:false,long:true},infusioni_artefice:{version:1,known:["anello ricarica incantesimi"],active:[{key:"anello ricarica incantesimi",target:"ring",name:"Anello Ricarica Incantesimi",item:"Anello",attune:true,charges:1}],replacedAt:0}};
 expect(attunementCapacity(a)).toBe(4);
 expect(()=>useInfusion(a,"anello ricarica incantesimi","recover-slot",{slot:0})).toThrow(/sintonia/);
 const b={...a,...attuneInfusion(a,"anello ricarica incantesimi",true)};
 expect(()=>useInfusion(b,"anello ricarica incantesimi","recover-slot",{slot:0})).toThrow(/Indossa/);
 const worn={...b,equipaggiamento_attivo:{worn:{card_id:"ring",name:"Anello",type:"item"}}};
 const p=useInfusion(worn,"anello ricarica incantesimi","recover-slot",{slot:0});
 expect(p.slot_incantesimi[0].usati).toBe(0);expect(p.infusioni_artefice.active[0].charges).toBe(0);
 expect(recoverAllInfusionsAtDawn({...b,...p}).infusioni_artefice.active[0].charges).toBe(1);
});

test("magical tinkering consumes an action, enforces an INT limit, and rejects magic objects",()=>{
 const {tinkeringTargets,applyTinkering}=require("./artificerInfusions");
 const a={classe:"Artefice",livello:1,int:10,punti_ferita:10,pf_attuali:10,equipaggiamento:["Moneta","Anello",{nome:"Gemma",magico:true},"Arnesi da Scasso"],equipaggiamento_attivo:{main:{card_id:"tools",name:"Arnesi da Scasso",type:"item"}}};
 const rows=tinkeringTargets(a);expect(rows.map(r=>r.name)).toEqual(["Moneta","Anello"]);
 const p=applyTinkering(a,rows[0].target,"light");
 expect(p.turno_gioco.action).toBe(true);expect(p.magia_minore_artefice[0].item).toBe("Moneta");
 expect(()=>applyTinkering({...a,...p},rows[1].target,"message")).toThrow();
});

test("Magical Tinkering uses actual held artisan tools and live INT, records chosen content, and replaces oldest only at effective capacity",()=>{
 const {tinkeringLimit,tinkeringTargets,applyTinkering,endTinkering,tinkeringState}=require("./artificerInfusions");
 const seed={classe:"Artefice",livello:2,regolamento:"2014",int:10,punti_ferita:20,pf_attuali:20,equipaggiamento:["Moneta","Anello","Pietra","Bottone","Arnesi da Scasso"],equipaggiamento_attivo:{main:{card_id:"tool",name:"Arnesi da Scasso",type:"item"}}};
 const targets=tinkeringTargets(seed),message={message:"Torna al campo",seconds:3},dynamic={status:"ready",hasActive:true,scores:{int:16}};
 expect(tinkeringLimit(seed,[],dynamic)).toBe(3);expect(tinkeringLimit(seed,[],{status:"loading",hasActive:true})).toBe(0);
 expect(()=>applyTinkering({...seed,equipaggiamento_attivo:{}},targets[0].target,"light",[],dynamic)).toThrow(/Impugna/);
 expect(()=>applyTinkering(seed,targets[0].target,"message",[],dynamic,{...message,seconds:7})).toThrow(/6 secondi/);
 expect(()=>applyTinkering(seed,targets[0].target,"image",[],dynamic,{words:Array(26).fill("a").join(" ")})).toThrow(/25 parole/);
 const legacy=[{...targets[0],item:targets[0].name,effect:"light"},{...targets[1],item:targets[1].name,effect:"sound"}].map(({target,item,effect})=>({target,item,effect}));
 const a={...seed,magia_minore_artefice:legacy};expect(tinkeringState(a)).toHaveLength(2);
 let b=merge(a,applyTinkering(a,targets[2].target,"message",[],dynamic,message));expect(tinkeringState(b)).toHaveLength(3);expect(tinkeringState(b)[2].detail).toEqual(message);expect(b.int).toBe(10);
 const {nextRound}=require("./characterLivingCards");b=merge(b,nextRound(b));
 b=merge(b,applyTinkering(b,targets[3].target,"image",[],dynamic,{words:"Piazza sicura",visual:"Un cerchio"}));expect(tinkeringState(b).map(r=>r.target)).toEqual(targets.slice(1).map(r=>r.target));expect(tinkeringState(b)[2].detail.words).toBe("Piazza sicura");
 const moved=merge({...b,equipaggiamento:[]},nextRound(b));expect(()=>endTinkering(moved,targets[1].target)).toThrow(/toccare/);expect(endTinkering(moved,targets[1].target,{touch:true}).magia_minore_artefice).toHaveLength(2);
});

test("same-title actual equipment cards keep distinct IDs and known magical projected objects cannot be infused",()=>{
 const attrs={...base,equipaggiamento:[{nome:"Pugnale",card_id:"mundane-dagger"},"Pugnale"],equipaggiamento_attivo:{main:{card_id:"mundane-dagger",name:"Pugnale",type:"weapon"},off:{card_id:"magic-dagger",name:"Pugnale",type:"weapon"}}};
 expect(infusionTargets(attrs,catalog).map(r=>r.id)).toEqual(["mundane-dagger","magic-dagger"]);
 const dynamic={status:"ready",rows:[{card_id:"mundane-dagger",magical:false},{card_id:"magic-dagger",magical:true}]};expect(infusionTargets(attrs,catalog,dynamic).map(r=>r.id)).toEqual(["mundane-dagger"]);
 const rested={...attrs,...learnInfusion(attrs,catalog,"arma migliorata"),privilegi_classe_gioco:{version:1,active:{},marks:{},items:{},short:false,long:true}};
 expect(()=>applyInfusion(rested,catalog,"arma migliorata","magic-dagger","",[],dynamic)).toThrow(/non compatibile/);
 expect(applyInfusion(rested,catalog,"arma migliorata","mundane-dagger","",[],dynamic).infusioni_artefice.active[0].target).toBe("mundane-dagger");
 const legacy={...attrs,equipaggiamento:["Pugnale"],equipaggiamento_attivo:{main:attrs.equipaggiamento_attivo.off}};expect(infusionTargets(legacy,catalog,dynamic)).toEqual([]);
 expect(infusionTargets(legacy,catalog,{status:"loading",rows:[]})).toEqual([]);const ambiguous={...legacy,equipaggiamento:["Pugnale","Pugnale"]};expect(infusionTargets(ambiguous,catalog).map(r=>r.id)).toEqual(["magic-dagger"]);
});

test("verified replica target metadata supports common magical item knowledge without guessing a mundane material",()=>{
 const replica={...catalog,replicas:[{id:"wand",name:"Bacchetta dei Sorrisi",level:2,attune:false,target:"wand",kind:"commonItem",source:src},{id:"sword",name:"Spada del Tocco Lunare",level:2,attune:false,target:"sword",kind:"commonItem",source:src},{id:"unverified",name:"Oggetto complesso",level:2,target:"unverified",attune:true,kind:"commonItem",source:src},{id:"bag",name:"Borsa conservante",level:2,target:"bag",attune:false,kind:"verifiedTable",source:src},{id:"ring",name:"Anello del saltare",level:10,target:"ring",attune:true,kind:"verifiedTable",source:src}],weapons:[...catalog.weapons,{id:"sword-base",name:"Spada lunga",source:src}]};
 const a={...base,...multiclassComposition([{classe:"Artefice",livello:2},{classe:"Guerriero",livello:10}]),equipaggiamento:["Bacchetta","Spada lunga","Pugnale","Borsa","Anello"]};
 const opts=infusionOptions(a,replica);expect(opts.map(r=>r.optionKey)).toEqual(expect.arrayContaining(["replica:bacchetta dei sorrisi","replica:spada del tocco lunare","replica:oggetto complesso","replica:borsa conservante"]));expect(opts.map(r=>r.optionKey)).not.toContain("replica:anello del saltare");
 const {compatibleTarget}=require("./artificerInfusions"),targets=infusionTargets(a,replica);
 expect(targets.filter(t=>compatibleTarget(opts.find(r=>r.optionKey==="replica:spada del tocco lunare"),t)).map(t=>t.name)).toEqual(["Spada lunga"]);
 expect(targets.filter(t=>compatibleTarget(opts.find(r=>r.optionKey==="replica:bacchetta dei sorrisi"),t)).map(t=>t.name)).toEqual(["Bacchetta"]);
 const learned=learnInfusion(a,replica,"replica:oggetto complesso");expect(learned.infusioni_artefice.known).toContain("replica:oggetto complesso");expect(targets.some(t=>compatibleTarget(opts.find(r=>r.optionKey==="replica:oggetto complesso"),t))).toBe(false);
});

test("explicit replicated item attunement: class/race restrictions, independent dragonmark, actual Artificer 14",()=>{
 const {infusionAttunementBlock,attuneInfusion}=require("./artificerInfusions");
 const row={key:"replica:cappello",target:"hat",name:"Cappello",item:"Cappello",attune:true,attunementRestriction:"class:wizard"};
 const a=(level,second="Guerriero",secondLevel=1)=>({...base, ...multiclassComposition([{classe:"Artefice",livello:level},{classe:second,livello:secondLevel}]),regolamento:"2014",privilegi_classe_gioco:{version:1,active:{},marks:{},items:{},short:false,long:true},infusioni_artefice:{version:1,known:[row.key],active:[row],replacedAt:0}});
 expect(infusionAttunementBlock(a(13),row)).toMatch(/Mago/);expect(()=>attuneInfusion(a(13),row.key,true)).toThrow(/Mago/);expect(attuneInfusion(a(14),row.key,true).infusioni_artefice.active[0].attuned).toBe(true);expect(attuneInfusion(a(2,"Mago"),row.key,true).infusioni_artefice.active[0].attuned).toBe(true);
 const race={...row,attunementRestriction:"race:forgiato"},mark={...row,attunementRestriction:"mark:scrittura"};
 expect(infusionAttunementBlock({...a(13),razza:"Elfo"},race)).toMatch(/Forgiato/);expect(infusionAttunementBlock({...a(13),razza:"Forgiato"},race)).toBe("");expect(infusionAttunementBlock({...a(14),razza:"Elfo"},race)).toBe("");
 expect(infusionAttunementBlock(a(14),mark)).toMatch(/Marchio/);expect(infusionAttunementBlock({...a(13),razza:"Gnomo del Marchio della Scrittura"},mark)).toBe("");
});

test("source-checked armblade requires a genuine one-handed melee weapon, instrument requires appropriate actual material",()=>{
 const {compatibleTarget}=require("./artificerInfusions"),cat={...catalog,weapons:[{id:"blade",name:"Spada lunga",source:src,category:"guerra_mischia",twoHanded:false},{id:"great",name:"Spadone",source:src,category:"guerra_mischia",twoHanded:true},{id:"bow",name:"Arco Corto",source:src,category:"semplice_distanza",twoHanded:true}],tools:[{id:"lute",name:"Liuto",source:src,key:"liuto",kind:"other"}]};
 const targets=infusionTargets({...base,equipaggiamento:["Spada lunga","Spadone","Arco Corto","Liuto","Ago"]},cat);
 expect(targets.filter(x=>compatibleTarget({target:"one_hand_melee"},x)).map(x=>x.name)).toEqual(["Spada lunga"]);expect(targets.filter(x=>compatibleTarget({target:"instrument"},x)).map(x=>x.name)).toEqual(["Liuto"]);
});

test("known infusion replacement follows the chosen Artificer level, not a Fighter level-up",()=>{
 let a={...base,...multiclassComposition([{classe:"Artefice",livello:2},{classe:"Guerriero",livello:10}])};const keys=["arma migliorata","ritorno dell arma","colpo ripetuto","difesa potenziata"];for(const key of keys)a=merge(a,learnInfusion(a,catalog,key));
 a=merge(a,learnInfusion(a,catalog,"replica:borsa conservante","arma migliorata"));expect(a.infusioni_artefice.replacedAt).toBe(2);expect(a.infusioni_artefice.known).toHaveLength(4);
 const fighterUp={...a,...multiclassComposition([{classe:"Artefice",livello:2},{classe:"Guerriero",livello:11}])};expect(()=>learnInfusion(fighterUp,catalog,"arma migliorata","ritorno dell arma")).toThrow(/livello da Artefice/);
 const artificerUp={...a,...multiclassComposition([{classe:"Artefice",livello:3},{classe:"Guerriero",livello:10}])};expect(learnInfusion(artificerUp,catalog,"arma migliorata","ritorno dell arma").infusioni_artefice.replacedAt).toBe(3);
});

test("Ending an infusion records the actual object for harmless contents without deleting mundane inventory",()=>{
 let a={...base,...learnInfusion(base,catalog,"arma migliorata")};a={...a,...learnInfusion(a,catalog,"difesa potenziata")};a={...a,...learnInfusion(a,catalog,"replica:borsa conservante")};a={...a,...restGame(a,"lungo")};
 const target=n=>infusionTargets(a,catalog).find(r=>r.name===n).id;
 a=merge(a,applyInfusion(a,catalog,"replica:borsa conservante",target("Borsa")));a=merge(a,applyInfusion(a,catalog,"arma migliorata",target("Pugnale")));const p=applyInfusion(a,catalog,"difesa potenziata",target("Scudo"));
 expect(p.infusioni_artefice.lastEnded).toEqual([{key:"replica:borsa conservante",target:target("Borsa"),name:"Replica · Borsa conservante",item:"Borsa",reason:"limit"}]);expect(p.equipaggiamento).toBeUndefined();expect(p.infusioni_artefice.active).toHaveLength(2);
 const replaced=learnInfusion({...a,...multiclassComposition([{classe:"Artefice",livello:3},{classe:"Guerriero",livello:1}])},catalog,"colpo ripetuto","replica:borsa conservante");expect(replaced.infusioni_artefice.lastEnded[0]).toMatchObject({key:"replica:borsa conservante",reason:"knowledge"});
});
