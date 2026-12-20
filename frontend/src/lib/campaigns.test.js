import {campaignKey,createCampaign,saveEntry,removeEntry,changeCampaign,linkCard,unlinkCard,readCampaigns,writeCampaigns,encodeCampaigns,decodeCampaigns,importCampaigns,orderedEntries,campaignStats,CAMPAIGN_SECTIONS,CAMPAIGN_LIMITS} from "./campaigns";

const newCampaign=(id="c1")=>createCampaign(id,{title:" Nebbia ",setting:"Barovia",summary:"Diario di viaggio"},100);
beforeEach(()=>localStorage.clear());

test("campaign records are isolated by account and reload correctly",()=>{
 const c=newCampaign();
 expect(c.title).toBe("Nebbia");
 expect(Object.keys(c.entries)).toEqual(CAMPAIGN_SECTIONS);
 writeCampaigns("a",localStorage,[c]);
 expect(readCampaigns("a",localStorage)).toEqual([c]);
 expect(readCampaigns("b",localStorage)).toEqual([]);
 expect(campaignKey("a")).not.toBe(campaignKey("b"));
 expect(()=>writeCampaigns("",localStorage,[c])).toThrow();
});

test("supports chronological sessions, quest status, editing, and removing only the intended entries",()=>{
 let c=newCampaign();
 c=saveEntry(c,"sessions",{id:"s1",title:"Prima sessione",date:"2026-12-18",notes:"Arrivo"},101);
 c=saveEntry(c,"sessions",{id:"s2",title:"Seconda",date:"2026-12-20",notes:"Evento"},102);
 c=saveEntry(c,"quests",{id:"q1",title:"Missione",status:"active",notes:""},103);
 expect(orderedEntries(c,"sessions").map(e=>e.id)).toEqual(["s2","s1"]);
 expect(campaignStats(c).quests).toBe(1);
 c=saveEntry(c,"quests",{id:"q1",title:"Missione",status:"completed",notes:"Fatto"},104);
 expect(c.entries.quests).toHaveLength(1);
 expect(campaignStats(c).quests).toBe(0);
 c=removeEntry(c,"sessions","s1");
 expect(c.entries.sessions.map(e=>e.id)).toEqual(["s2"]);
 expect(changeCampaign(c,{title:"Nuovo nome",setting:"",summary:""}).entries).toEqual(c.entries);
});

test("all diary sections are supported, invalid dates/status and oversized values are rejected",()=>{
 let c=newCampaign();
 for(const section of CAMPAIGN_SECTIONS)c=saveEntry(c,section,{id:section,title:section,notes:"Nota",date:"2026-12-20",status:"active"});
 expect(CAMPAIGN_SECTIONS.every(s=>c.entries[s].length===1)).toBe(true);
 expect(()=>saveEntry(c,"sessions",{id:"bad",title:"X",date:"2026-02-31",notes:""})).toThrow();
 expect(()=>saveEntry(c,"quests",{id:"bad",title:"X",status:"fake",notes:""})).toThrow();
 expect(()=>saveEntry(c,"loot",{id:"bad",title:"X",notes:"X".repeat(CAMPAIGN_LIMITS.notes+1)})).toThrow();
 expect(()=>saveEntry(c,"other",{id:"bad",title:"X"})).toThrow();
});

test("card links are idempotent and do not duplicate or mutate cards; images and tokens are excluded",()=>{
 const card={id:"char",name:"Druido",type:"character",artwork_path:"private.jpg",token:"secret",attributes:{hp:20}};
 let c=linkCard(newCampaign(),card,111);
 expect(c.cards).toEqual([{id:"char",name:"Druido",type:"character"}]);
 expect(linkCard(c,card)).toBe(c);
 expect(campaignStats(c).party).toBe(1);
 expect(encodeCampaigns([c])).not.toContain("secret");
 expect(unlinkCard(c,"char").cards).toEqual([]);
 expect(card.attributes.hp).toBe(20);
});

test("backup round trip imports independent copies without replacing existing campaigns",()=>{
 const c=linkCard(newCampaign(),{id:"a",name:"Carta",type:"spell"});
 const text=encodeCampaigns([c]);
 expect(decodeCampaigns(text)).toEqual([c]);
 const merged=importCampaigns([c],text,()=>"copy",999);
 expect(merged).toEqual([c,{...c,id:"copy",updatedAt:999}]);
 expect(()=>importCampaigns([c],text,()=>c.id)).toThrow();
 expect(()=>importCampaigns([c],"{}",()=>"bad")).toThrow();
});

test("corrupt local archive is never overwritten; failed write preserves prior data",()=>{
 localStorage.setItem(campaignKey("a"),"{bad");
 expect(()=>readCampaigns("a",localStorage)).toThrow();
 expect(()=>writeCampaigns("a",localStorage,[newCampaign()])).toThrow();
 expect(localStorage.getItem(campaignKey("a"))).toBe("{bad");
 const c=newCampaign();
 localStorage.removeItem(campaignKey("a"));
 writeCampaigns("a",localStorage,[c]);
 expect(()=>writeCampaigns("a",localStorage,[c,c])).toThrow();
 expect(readCampaigns("a",localStorage)).toEqual([c]);
});
