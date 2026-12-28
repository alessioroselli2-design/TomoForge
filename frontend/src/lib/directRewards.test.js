import {addDirectReward,readDirectRewards,authorizeDirectReveal,completeDirectReward,directCharacterCards} from "./directRewards";

const token="claim."+"a".repeat(64),reveal="release."+"b".repeat(64);
const sealed={id:"same",name:"Sigillo",attributes:{_tomeforge_mystery:{state:"sealed"}}};
const revealed={id:"same",name:"Anello"};
const row=()=>({characterId:"pg1",characterName:"Druido",title:"Sigillo",hint:"Runico",names:["Sigillo"],mystery:true,sourceName:"Anello",state:"pending",cards:[],token,revealToken:reveal,expires:Date.now()/1000+3600,revealExpires:Date.now()/1000+7200});
beforeEach(()=>localStorage.clear());
test("recipient lists contain only named character cards",()=>{
 expect(directCharacterCards([{id:"pg1",name:"PG",type:"character"},{id:"x",name:"Spada",type:"weapon"},{id:"bad",name:"",type:"character"}])).toEqual([{id:"pg1",name:"PG",type:"character"}]);
});
test("same-account mailbox survives reload and other accounts cannot see its entries",()=>{
 addDirectReward("master",row());addDirectReward("master",row());
 expect(readDirectRewards("master")).toHaveLength(1);
 expect(readDirectRewards("other")).toEqual([]);
 expect(()=>authorizeDirectReveal("master",token)).toThrow();
 completeDirectReward("master",token,"claim",{cards:[sealed]});
 expect(readDirectRewards("master")[0].state).toBe("sealed");
 authorizeDirectReveal("master",token);
 expect(()=>completeDirectReward("master",token,"reveal",{cards:[{...revealed,id:"wrong"}]})).toThrow();
 completeDirectReward("master",token,"reveal",{cards:[revealed]});
 completeDirectReward("master",token,"claim",{cards:[sealed]});
 expect(readDirectRewards("master")[0]).toMatchObject({state:"received",cards:[revealed]});
});
test("corrupt mailbox is never overwritten",()=>{
 const k="tomeforge:direct-rewards:v1:master";
 localStorage.setItem(k,"broken");
 expect(()=>addDirectReward("master",row())).toThrow();
 expect(localStorage.getItem(k)).toBe("broken");
});
