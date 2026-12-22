import {rewardCode,rewardLink,rewardCards} from "./rewardLinks";
const code="abc_ABC-123."+"f".repeat(64);
test("reads only valid gift links and codes",()=>{
 expect(rewardCode(code)).toBe(code);
 expect(rewardCode(rewardLink("https://tomo-forge.vercel.app",code))).toBe(code);
 expect(rewardCode("https://tomo-forge.vercel.app/ricompense/?test=1#"+code)).toBe(code);
 expect(rewardCode("https://tomo-forge.vercel.app/p/sword#"+code)).toBe("");
 expect(rewardCode("a.b.c")).toBe("");
 expect(rewardCode("abc."+"g".repeat(64))).toBe("");
});
test("filters to reward card categories",()=>{
 expect(rewardCards([{type:"character",id:"a",name:"PG"},{type:"weapon",id:"b",name:"Spada"},{type:"item",id:"c",name:"Pozione"},{type:"armor",id:"d",name:""}]).map(c=>c.id)).toEqual(["b","c"]);
});
