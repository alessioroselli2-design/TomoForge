import { publicDescriptionUrl, decodePublicCardId } from "./cardDescription";
describe("public printed QR destinations",()=>{
  it("requires a saved card",()=>{
    expect(publicDescriptionUrl({type:"monster"})).toBe("");
    expect(publicDescriptionUrl({id:""})).toBe("");
  });
  it("uses the stable public description page, never the editor or private library",()=>{
    expect(publicDescriptionUrl({id:"84a1-20",reference_ids:["private"]}))
      .toBe("https://tomo-forge.vercel.app/d/84a1-20");
  });
});

test("compact link shortens a UUID without changing the saved card",()=>{
 const id="84a120ae-33f2-4c12-9eb3-82a87b124f98";
 const old=publicDescriptionUrl({id},{compact:false});
 const short=publicDescriptionUrl({id},{compact:true});
 expect(short.length).toBe(old.length-13);
 expect(decodePublicCardId(new URL(short).pathname.split("/").pop())).toBe(id);
 expect(decodePublicCardId(id)).toBe(id);
 expect(decodePublicCardId("old-card-id")).toBe("old-card-id");
 expect(decodePublicCardId("~invalid")).toBe("~invalid");
 expect(publicDescriptionUrl({id:"old-card-id"},{compact:true})).toBe(publicDescriptionUrl({id:"old-card-id"},{compact:false}));
});
