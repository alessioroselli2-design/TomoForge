import {EVOLUTION_KEY,evolutionPatch,evolutionHistory,evolutionUnits,proposeEvolution,readEvolutionProposals,markEvolutionApplied,cancelEvolutionProposal} from "./cardEvolutions";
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
 expect(categoryCardView(evolved).body[0]).toBe("Risvegliato: "+proposal.power);
 expect(categoryCardView(evolved).body).toContain("Emana luce.");
 expect(evolutionUnits(evolved)).toEqual(["Risvegliato: "+proposal.power]);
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
