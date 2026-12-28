import {EVOLUTION_KEY,evolutionPatch,evolutionHistory,evolutionUnits,proposeEvolution,readEvolutionProposals,markEvolutionApplied,cancelEvolutionProposal,officialProposalFields,officialCurrentIndex,validOfficialProgression} from "./cardEvolutions";
import {categoryCardView} from "./categoryCardView";
const card={id:"staff",type:"item",name:"Bastone delle Costellazioni",version:4,description:"Un bastone antico.",attributes:{rarita:"raro",effetto:"Emana luce."},artwork_path:"original.webp"};
const proposal={id:"first",cardId:"staff",cardName:card.name,characterId:"druid",characterName:"Druido",stage:"Risvegliato",power:"+1 agli attacchi con incantesimi.",event:"Santuario",at:Date.now(),state:"pending"};
beforeEach(()=>localStorage.clear());
test("updates only versioned attributes, preserving original card and stats",()=>{
 const patch=evolutionPatch(card,proposal);
 expect(patch.version).toBe(4);
 expect(Object.keys(patch).sort()).toEqual(["attributes","version"]);
 expect(patch.attributes).toMatchObject(card.attributes);
 const evolved={...card,version:5,attributes:patch.attributes};
 expect(evolutionHistory(evolved)).toHaveLength(1);
 expect(evolutionPatch(evolved,proposal)).toBeNull();
 expect(categoryCardView(evolved).body[0]).toBe("Personalizzata · Risvegliato: "+proposal.power);
 expect(categoryCardView(evolved).body).toContain("Emana luce.");
 expect(evolutionUnits(evolved)).toEqual(["Personalizzata · Risvegliato: "+proposal.power]);
 const next=evolutionPatch(evolved,{...proposal,id:"two",stage:"Asceso",power:"Una nuova luce."});
 expect(next.attributes[EVOLUTION_KEY].map(e=>e.id)).toEqual(["first","two"]);
});
test("blocks sealed, wrong and corrupt cards",()=>{
 expect(()=>evolutionPatch({...card,attributes:{_tomeforge_mystery:{state:"sealed"}}},proposal)).toThrow();
 expect(()=>evolutionPatch({...card,id:"wrong"},proposal)).toThrow();
 expect(()=>evolutionPatch({...card,attributes:{[EVOLUTION_KEY]:{bad:true}}},proposal)).toThrow();
});
test("local proposals are account scoped and prevent two pending changes to one card",()=>{
 proposeEvolution("owner",proposal);
 expect(readEvolutionProposals("other")).toEqual([]);
 expect(()=>proposeEvolution("owner",{...proposal,id:"two"})).toThrow();
 markEvolutionApplied("owner",proposal.id);
 proposeEvolution("owner",{...proposal,id:"two"});
 expect(readEvolutionProposals("owner").map(r=>r.state)).toEqual(["pending","applied"]);
 cancelEvolutionProposal("owner","two");
 cancelEvolutionProposal("owner","first");
 expect(readEvolutionProposals("owner").map(r=>r.state)).toEqual(["applied"]);
});

const manualCard={...card,reference_ids:["ref_demo"]};
const progression={referenceId:"ref_demo",name:"Bastone di prova",revision:"a".repeat(64),sources:[{filename:"Manuale di test",page:12}],stages:[
 {stage:"Dormiente",power:"Una luce leggera."},
 {stage:"Risvegliato",power:"Una luce più intensa."},
 {stage:"Esaltato",power:"Una luce dorata."}
]};
test("official mode advances the exact verified linked source and preserves custom history",()=>{
 const custom=evolutionPatch(manualCard,proposal);
 const previous={...manualCard,version:5,attributes:custom.attributes};
 const official={...proposal,id:"official",...officialProposalFields(previous,progression,0)};
 expect(official.stage).toBe("Risvegliato");
 expect(official.power).toBe(progression.stages[1].power);
 expect(()=>evolutionPatch(previous,official)).toThrow();
 const patch=evolutionPatch(previous,official,progression);
 const evolved={...previous,version:6,attributes:patch.attributes};
 expect(officialCurrentIndex(evolved,progression)).toBe(1);
 expect(evolutionPatch(evolved,official)).toBeNull();
 expect(evolutionHistory(evolved)).toHaveLength(2);
 expect(evolutionUnits(evolved)).toEqual(["Fase ufficiale: Risvegliato","Una luce più intensa.","Personalizzata · Risvegliato: "+proposal.power]);
 const next={...proposal,id:"next",...officialProposalFields(evolved,progression,1)};
 const end={...evolved,attributes:evolutionPatch(evolved,next,progression).attributes};
 expect(evolutionUnits(end)).toEqual(["Fase ufficiale: Esaltato","Una luce dorata.","Personalizzata · Risvegliato: "+proposal.power]);
 expect(evolutionHistory(end)).toHaveLength(3);
 expect(()=>officialProposalFields(end,progression,2)).toThrow();
 expect(()=>officialProposalFields(end,progression,0)).toThrow();
});
test("rejects manual powers modified or from a different version or unlinked card",()=>{
 expect(validOfficialProgression(card,progression)).toBe(false);
 const row={...proposal,id:"o",...officialProposalFields(manualCard,progression,0)};
 expect(()=>evolutionPatch(manualCard,{...row,power:"Potere inventato"},progression)).toThrow();
 expect(()=>evolutionPatch(manualCard,row,{...progression,revision:"b".repeat(64)})).toThrow();
 expect(()=>evolutionPatch(card,row,progression)).toThrow();
 expect(()=>evolutionPatch(manualCard,{...row,manual:{...row.manual,index:2}},progression)).toThrow();
});
