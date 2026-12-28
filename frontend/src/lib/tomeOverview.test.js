import { characterSubtitle, latestCampaign, latestCharacter, recentCards } from "./tomeOverview";

describe("Tome overview",()=>{
  const cards=[
    {id:"old",type:"character",updated_at:"2026-11-01"},
    {id:"spell",type:"spell",updated_at:"2026-12-20"},
    {id:"new",type:"character",updated_at:"2026-12-10",attributes:{classe:"Druido",livello:6}},
  ];
  it("uses a sorted copy and never mutates the collection",()=>{
    expect(recentCards(cards).map(c=>c.id)).toEqual(["spell","new","old"]);
    expect(cards.map(c=>c.id)).toEqual(["old","spell","new"]);
    expect(latestCharacter(cards).id).toBe("new");
    expect(characterSubtitle(cards[2])).toBe("Druido · Livello 6");
  });
  it("handles absent cards and selects the most recently updated campaign",()=>{
    expect(latestCharacter([])).toBeNull();
    expect(recentCards(null)).toEqual([]);
    expect(latestCampaign([{id:"a",title:"A",updatedAt:2},{id:"b",title:"B",updatedAt:8}]).id).toBe("b");
    expect(characterSubtitle({attributes:{}})).toBe("Scheda personaggio");
  });
});
