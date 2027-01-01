import {deriveEquipment,EFFECTS_KEY} from "./dynamicEquipment";
import {EVOLUTION_KEY,evolutionPatch,officialProposalFields} from "./cardEvolutions";
const armor={id:"hide",name:"Pelle del Guardiano Ferino",type:"item",version:1,reference_ids:["ref_hide"],attributes:{}};
const reference={id:"ref_hide",is_trusted:true,attributes:{tipo:"Armatura (cuoio borchiato)",sintonia:"Sì",stadi_evolutivi:{dormiente:["+1 CA"],risvegliato:["+2 CA al posto di +1"],esaltato:["+3 CA al posto di +2"]}}};
const slot=(card)=>({card_id:card.id,name:card.name,type:card.type});
const attrs={for:10,des:14,cos:14,livello:5,classe_armatura:17,[EFFECTS_KEY]:{enabled:true,baseAc:12,attuned:[{id:armor.id,name:armor.name}],weapons:{}},equipaggiamento_attivo:{armor:slot(armor)}};
const project=(character=attrs,card=armor)=>deriveEquipment(character,{hide:{card,reference}});
function evolve(card,ref,index){
 const keys=["dormiente","risvegliato","esaltato"];
 const p={referenceId:ref.id,name:card.name,revision:"a".repeat(64),sources:[{filename:"Test",page:1}],stages:keys.map(k=>({stage:k[0].toUpperCase()+k.slice(1),power:ref.attributes.stadi_evolutivi[k].join("; ")}))};
 const fields=officialProposalFields(card,p,index);
 return {...card,attributes:evolutionPatch(card,{...fields,id:"e"+index,cardId:card.id,cardName:card.name,characterId:"hero",characterName:"Hero",event:"",at:1,state:"pending"},p).attributes};
}
test("armor replaces base and stage bonuses replace rather than stack",()=>{
 expect(project().ac).toBe(15);
 const next=evolve(armor,reference,0);
 expect(project(attrs,next).ac).toBe(16);
 expect(project(attrs,evolve(next,reference,1)).ac).toBe(17);
 expect(attrs.classe_armatura).toBe(17);
 expect(project({...attrs,equipaggiamento_attivo:{}}).ac).toBe(12);
});
test("attunement gates magic, not regular armor; ready slots are inactive",()=>{
 const a={...attrs,[EFFECTS_KEY]:{...attrs[EFFECTS_KEY],attuned:[]}};
 expect(project(a).ac).toBe(14);
 expect(project({...a,equipaggiamento_attivo:{ready1:slot(armor)}}).ac).toBe(12);
});
test("untrusted or stale sources do not publish partial AC",()=>{
 expect(deriveEquipment(attrs,{hide:{card:armor,reference:{...reference,is_trusted:false}}}).ac).toBeNull();
 const next=evolve(armor,reference,0);
 expect(project(attrs,{...next,attributes:{[EVOLUTION_KEY]:next.attributes[EVOLUTION_KEY].map(e=>({...e,power:"changed"}))}}).status).toBe("partial");
});
test("belt raises minimum strength and keeps passive resistances after evolution",()=>{
 const card={id:"belt",name:"Cintura",type:"item",version:1,reference_ids:["ref_belt"],attributes:{}};
 const ref={id:"ref_belt",is_trusted:true,attributes:{tipo:"Oggetto meraviglioso",stadi_evolutivi:{dormiente:["Resistenza ai danni da fulmine e tuono; Forza diventa 21 se più bassa"],risvegliato:["Forza diventa 23 se inferiore"],esaltato:["Forza diventa 25 se inferiore"]}}};
 const a={...attrs,[EFFECTS_KEY]:{...attrs[EFFECTS_KEY],attuned:[{id:card.id,name:card.name}]},equipaggiamento_attivo:{worn:slot(card)}};
 const run=(c,attributes=a)=>deriveEquipment(attributes,{belt:{card:c,reference:ref}});
 expect(run(card).scores.for).toBe(21);
 expect(run(card).resistances).toEqual(["fulmine","tuono"]);
 expect(run(evolve(card,ref,0)).scores.for).toBe(23);
 expect(run(card,{...a,for:24}).scores.for).toBe(24);
 expect(run(card,{...a,equipaggiamento_attivo:{}}).scores.for).toBe(10);
});
test("weapon stage replaces attacks and damage; does not parse extra dice or CD",()=>{
 const card={id:"whip",name:"Frusta",type:"item",version:1,reference_ids:["ref_whip"],attributes:{}};
 const ref={id:"ref_whip",is_trusted:true,attributes:{tipo:"Arma (frusta)",stadi_evolutivi:{dormiente:["Parli Abissale; arma magica +1"],risvegliato:["+2 attacco/danno e CD veleni 15"],esaltato:["+3 attacco/danno, danni extra"]}}};
 const a={...attrs,[EFFECTS_KEY]:{...attrs[EFFECTS_KEY],attuned:[{id:card.id,name:card.name}],weapons:{whip:{ability:"des",proficient:true}}},equipaggiamento_attivo:{main:slot(card)}};
 const run=c=>deriveEquipment(a,{whip:{card:c,reference:ref}}).rows[0];
 expect(run(card)).toMatchObject({attack:6,damageBonus:3,dice:"1d4"});
 expect(run(evolve(card,ref,0))).toMatchObject({attack:7,damageBonus:4});
});
test("one shield; base AC remains intact",()=>{
 const shield={id:"s",name:"Scudo",type:"armor",attributes:{categoria_armatura:"scudo",classe_armatura:"+2 alla CA"}};
 const shield2={...shield,id:"s2"};
 const a={...attrs,equipaggiamento_attivo:{main:slot(shield),off:slot(shield2)}};
 expect(deriveEquipment(a,{s:{card:shield},s2:{card:shield2}}).ac).toBe(14);
});
test("custom numerical evolution uses latest value and preserves text-only history",()=>{
 const card={id:"ring",name:"Anello",type:"item",attributes:{},version:1};
 const row={id:"c",cardId:card.id,cardName:card.name,characterId:"hero",characterName:"Hero",stage:"Prima",power:"Protezione",event:"",at:1,state:"pending",dynamicEffect:{kind:"ac_bonus",value:1}};
 const evolved={...card,attributes:evolutionPatch(card,row).attributes};
 const next={...evolved,attributes:evolutionPatch(evolved,{...row,id:"d",dynamicEffect:{kind:"ac_bonus",value:2}}).attributes};
 const a={...attrs,[EFFECTS_KEY]:{...attrs[EFFECTS_KEY],attuned:[{id:card.id,name:card.name}]},equipaggiamento_attivo:{worn:slot(card)}};
 expect(deriveEquipment(a,{ring:{card:next}}).ac).toBe(14);
 expect(deriveEquipment({...a,[EFFECTS_KEY]:{...a[EFFECTS_KEY],attuned:[]}},{ring:{card:next}}).ac).toBe(14);
 expect(()=>evolutionPatch(card,{...row,dynamicEffect:{kind:"ac_bonus",value:99}})).toThrow();
});
test("equipment effects are automatic even on a previously unconfigured sheet",()=>{
 const ordinary={id:"steel",type:"armor",name:"Armatura di piastre",attributes:{classe_armatura:"18"}};
 const character={des:14,classe_armatura:"13",equipaggiamento_attivo:{armor:slot(ordinary)}};
 expect(deriveEquipment(character,{steel:{card:ordinary}})).toMatchObject({enabled:true,ac:18});
 expect(deriveEquipment({...character,equipaggiamento_attivo:{}},{}).ac).toBe(13);
 // Earlier preview's disabled switch no longer prevents automatic calculation.
 expect(deriveEquipment({...character,[EFFECTS_KEY]:{enabled:false}}, {steel:{card:ordinary}}).ac).toBe(18);
});
test("weapon uses known category and saved proficiencies automatically and can be overridden",()=>{
 const sword={id:"sword",name:"Spada lunga",type:"weapon",attributes:{categoria:"Arma marziale da mischia",danno:"1d8",tipo_danno:"tagliente"}};
 const a={for:16,des:12,livello:5,classe_armatura:14,competenze_armi:"Armi semplici, armi marziali",equipaggiamento_attivo:{main:slot(sword)}};
 expect(deriveEquipment(a,{sword:{card:sword}}).rows[0]).toMatchObject({ability:"for",proficient:true,attack:6,damageBonus:3,dice:"1d8"});
 expect(deriveEquipment({...a,competenze_armi:""}, {sword:{card:sword}}).rows[0]).toMatchObject({attack:null,damageBonus:3});
});
test("2014 unarmored defense belongs to the first qualifying class, and a shield disables only the Monk formula",()=>{
 const {multiclassComposition}=require("./classFeatures");
 const shield={id:"shield",name:"Scudo",type:"armor",attributes:{categoria_armatura:"scudo",classe_armatura:"+2 alla CA"}};
 const leather={id:"leather",name:"Cuoio",type:"armor",attributes:{categoria_armatura:"leggera",classe_armatura:"11 + modificatore di Des"}};
 const base={regolamento:"2014",des:16,cos:18,sag:16,for:14,classe_armatura:"16",equipaggiamento_attivo:{}};
 const monk={...base,...multiclassComposition([{classe:"Monaco",livello:3},{classe:"Barbaro",livello:2}])};
 const barb={...base,...multiclassComposition([{classe:"Barbaro",livello:2},{classe:"Monaco",livello:3}])};
 expect(deriveEquipment(monk).ac).toBe(16);
 expect(deriveEquipment(barb).ac).toBe(17);
 const shielded={equipaggiamento_attivo:{off:slot(shield)}},loaded={shield:{card:shield}};
 expect(deriveEquipment({...monk,...shielded},loaded).ac).toBe(15);
 expect(deriveEquipment({...barb,...shielded},loaded).ac).toBe(19);
 expect(deriveEquipment({...monk,...shielded,classe_armatura:""},loaded).ac).toBe(15);
 expect(deriveEquipment({...monk,...shielded,effetti_equipaggiamento:{baseAc:17}},loaded).ac).toBe(19);
 // Unknown legacy base (e.g. racial natural armor) is retained, not guessed.
 expect(deriveEquipment({...monk,...shielded,classe_armatura:"17"},loaded).ac).toBe(19);
 expect(deriveEquipment({...monk,equipaggiamento_attivo:{armor:slot(leather),off:slot(shield)}},{...loaded,leather:{card:leather}}).ac).toBe(16);
});

test("Verified attuned item floors all explicit ability scores including Wisdom and Intelligence without altering bases",()=>{
 const card={id:"mind",name:"Oggetto fittizio di prova",type:"item",version:1,reference_ids:["ref_mind"],attributes:{}};
 const reference={id:"ref_mind",is_trusted:true,attributes:{tipo:"Oggetto meraviglioso",sintonia:"Sì",proprieta_e_effetti:{forza_impostata:18,destrezza_impostata:20,costituzione_impostata:19,intelligenza_impostata:19,saggezza_impostata:22,carisma_impostato:16}}};
 const a={...attrs,for:20,des:14,cos:14,int:12,sag:16,car:10,[EFFECTS_KEY]:{...attrs[EFFECTS_KEY],attuned:[{id:card.id,name:card.name}]},equipaggiamento_attivo:{worn:slot(card)}};
 const loaded={mind:{card,reference}};
 expect(deriveEquipment(a,loaded).scores).toEqual({for:20,des:20,cos:19,int:19,sag:22,car:16});
 expect(deriveEquipment({...a,[EFFECTS_KEY]:{...a[EFFECTS_KEY],attuned:[]}},loaded).scores.sag).toBe(16);
 expect(deriveEquipment({...a,equipaggiamento_attivo:{ready1:slot(card)}},loaded).scores.int).toBe(12);
 expect(deriveEquipment(a,{mind:{card,reference:{...reference,is_trusted:false}}}).status).toBe("partial");
 expect(a.sag).toBe(16);
 const {characterCardPresentation}=require("./characterCardPresentation");
 expect(characterCardPresentation({type:"character",attributes:a},deriveEquipment(a,loaded)).attributes).toMatchObject({sag:"22",int:"19",des:"20"});
});
