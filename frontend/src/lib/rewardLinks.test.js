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
test("keeps a reward through login, then clears it only when opened",()=>{
 const {rememberPendingReward,pendingRewardPath,clearPendingReward,rewardReturnPath}=require("./rewardLinks");
 sessionStorage.clear();
 expect(pendingRewardPath()).toBe("/collezione");
 expect(rememberPendingReward(code)).toBe(true);
 expect(pendingRewardPath()).toBe("/ricompense#"+code);
 clearPendingReward("wrong");
 expect(pendingRewardPath()).toBe("/ricompense#"+code);
 clearPendingReward(code);
 expect(pendingRewardPath()).toBe("/collezione");
 expect(rewardReturnPath("/carta/abc-123/scheda")).toBe("/carta/abc-123/scheda");
 expect(rewardReturnPath("/campagne?id=abc-123")).toBe("/campagne?id=abc-123");
 expect(rewardReturnPath("//example.com")).toBe("/campagne");
});
test("routes mystery and release links through login and keeps separate account ledgers",()=>{
 const {rewardLinkMode,rememberPendingReward,pendingRewardPath,clearPendingReward,readMysteryLedger,writeMysteryLedger,isSealedMystery}=require("./rewardLinks");
 const url=rewardLink("https://tomo-forge.vercel.app",code,"reveal");
 expect(rewardCode(url)).toBe(code);
 expect(rewardLinkMode(url)).toBe("reveal");
 expect(rememberPendingReward(code,"reveal")).toBe(true);
 expect(pendingRewardPath()).toBe("/ricompense?mode=reveal#"+code);
 clearPendingReward(code);
 expect(pendingRewardPath()).toBe("/collezione");
 const sealed={id:"secret",type:"item",name:"Oggetto misterioso",attributes:{_tomeforge_mystery:{state:"sealed"}}};
 expect(isSealedMystery(sealed)).toBe(true);
 expect(rewardCards([sealed])).toEqual([]);
 const row={title:"Anello ignoto",sourceName:"Anello stellare",token:code,revealToken:code,expires:1000,revealExpires:2000};
 localStorage.clear();
 expect(writeMysteryLedger("master",[row])).toBe(true);
 expect(readMysteryLedger("master")).toEqual([row]);
 expect(readMysteryLedger("player")).toEqual([]);
});
