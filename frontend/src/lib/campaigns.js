// Campaign journals are private, account-scoped and device-local. References
// point to existing collection cards; no content or card is changed by a journal.
export const CAMPAIGN_SECTIONS=["sessions","quests","party","npcs","places","loot"];
export const QUEST_STATES=["active","completed","paused"];
export const CAMPAIGN_LIMITS={campaigns:20,entries:100,cards:200,title:100,summary:1200,notes:4000,backup:1000000};
export const campaignKey=owner=>"tf-campaigns-v1:"+encodeURIComponent(owner);
const fail=(message="Archivio campagne non valido")=>{throw new Error(message);};
const string=(v,max,required=false)=>{
 if(typeof v!=="string"||v.length>max||required&&!v.trim())fail("Testo non valido o troppo lungo");
 return v;
};
const clean=(v,max,required=false)=>string(typeof v==="string"?v.trim():"",max,required);
const identifier=v=>string(v,160,true);
const timestamp=v=>Number.isSafeInteger(v)&&v>=0?v:fail("Data di aggiornamento non valida");
const unique=(items)=>{if(new Set(items.map(item=>item.id)).size!==items.length)fail("Identificativi duplicati");return items;};
const array=(v,max)=>Array.isArray(v)&&v.length<=max?v:fail("Archivio troppo grande o non valido");
const localDate=v=>{
 if(v==="")return v;
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))fail("Data non valida");
 const date=new Date(v+"T00:00:00Z");
 if(Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==v)fail("Data non valida");
 return v;
};
export function todayLocal(now=new Date()){
 return [String(now.getFullYear()).padStart(4,"0"),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
}
const sectionKey=section=>CAMPAIGN_SECTIONS.includes(section)?section:fail("Sezione sconosciuta");
function entryRecord(section,raw){
 if(!raw||typeof raw!=="object")fail();
 return {id:identifier(raw.id),title:string(raw.title,CAMPAIGN_LIMITS.title,true),notes:string(raw.notes,CAMPAIGN_LIMITS.notes),
  date:section==="sessions"?localDate(raw.date):"",
  status:section==="quests"?(QUEST_STATES.includes(raw.status)?raw.status:fail("Stato missione non valido")):"",
 };
}
function cardRecord(raw){
 if(!raw||typeof raw!=="object")fail();
 return {id:identifier(raw.id),name:string(raw.name,CAMPAIGN_LIMITS.title,true),type:string(raw.type,40,true)};
}
function campaignRecord(raw){
 if(!raw||typeof raw!=="object"||!raw.entries||typeof raw.entries!=="object")fail();
 const entries=Object.fromEntries(CAMPAIGN_SECTIONS.map(section=>[section,unique(array(raw.entries[section],CAMPAIGN_LIMITS.entries).map(entry=>entryRecord(section,entry)))]));
 return {id:identifier(raw.id),title:string(raw.title,CAMPAIGN_LIMITS.title,true),setting:string(raw.setting,CAMPAIGN_LIMITS.title),
  summary:string(raw.summary,CAMPAIGN_LIMITS.summary),createdAt:timestamp(raw.createdAt),updatedAt:timestamp(raw.updatedAt),
  entries,cards:unique(array(raw.cards,CAMPAIGN_LIMITS.cards).map(cardRecord))};
}
function normalized(campaigns){return unique(array(campaigns,CAMPAIGN_LIMITS.campaigns).map(campaignRecord));}
export function encodeCampaigns(campaigns){
 const text=JSON.stringify({version:1,campaigns:normalized(campaigns)});
 if(text.length>CAMPAIGN_LIMITS.backup)fail("Archivio campagne pieno. Esporta un backup prima di liberare spazio.");
 return text;
}
export function decodeCampaigns(text){
 if(typeof text!=="string"||text.length>CAMPAIGN_LIMITS.backup)fail("File troppo grande");
 let parsed;try{parsed=JSON.parse(text);}catch{fail("File JSON non valido");}
 if(!parsed||parsed.version!==1)fail("Versione del backup non supportata");
 return normalized(parsed.campaigns);
}
export function readCampaigns(owner,storage){
 if(!owner)fail("Accedi prima di aprire le campagne");
 const raw=storage.getItem(campaignKey(owner));
 return raw===null?[]:decodeCampaigns(raw);
}
export function writeCampaigns(owner,storage,campaigns){
 if(!owner)fail("Accedi prima di salvare");
 // Do not replace an unreadable archive, even after a previous successful read.
 readCampaigns(owner,storage);
 const text=encodeCampaigns(campaigns);
 storage.setItem(campaignKey(owner),text);
 return decodeCampaigns(text);
}
export function createCampaign(id,fields,now=Date.now()){
 return campaignRecord({id,title:clean(fields.title,CAMPAIGN_LIMITS.title,true),setting:clean(fields.setting,CAMPAIGN_LIMITS.title),
  summary:clean(fields.summary,CAMPAIGN_LIMITS.summary),createdAt:now,updatedAt:now,
  entries:Object.fromEntries(CAMPAIGN_SECTIONS.map(s=>[s,[]])),cards:[]});
}
export function changeCampaign(campaign,fields,now=Date.now()){
 return campaignRecord({...campaign,title:clean(fields.title,CAMPAIGN_LIMITS.title,true),
  setting:clean(fields.setting,CAMPAIGN_LIMITS.title),summary:clean(fields.summary,CAMPAIGN_LIMITS.summary),updatedAt:now});
}
export function replaceCampaign(campaigns,id,change){
 if(!campaigns.some(c=>c.id===id))fail("Campagna non disponibile");
 return campaigns.map(c=>c.id===id?change(c):c);
}
export function saveEntry(campaign,section,fields,now=Date.now()){
 const key=sectionKey(section),list=campaign.entries[key];
 const entry=entryRecord(key,{id:fields.id,title:clean(fields.title,CAMPAIGN_LIMITS.title,true),
  notes:clean(fields.notes,CAMPAIGN_LIMITS.notes),date:fields.date||"",status:fields.status||"active"});
 const next=list.some(e=>e.id===entry.id)?list.map(e=>e.id===entry.id?entry:e):[...list,entry];
 return campaignRecord({...campaign,updatedAt:now,entries:{...campaign.entries,[key]:next}});
}
export function removeEntry(campaign,section,id,now=Date.now()){
 const key=sectionKey(section);
 return {...campaign,updatedAt:now,entries:{...campaign.entries,[key]:campaign.entries[key].filter(e=>e.id!==id)}};
}
export function linkCard(campaign,card,now=Date.now()){
 // Retain a small, safe label snapshot for offline/unavailable cards, not the
 // card's protected artwork URL, text, authentication or rules.
 const ref=cardRecord({id:card.id,name:clean(card.name,CAMPAIGN_LIMITS.title,true),type:card.type});
 if(campaign.cards.some(c=>c.id===ref.id))return campaign;
 return campaignRecord({...campaign,updatedAt:now,cards:[...campaign.cards,ref]});
}
export function unlinkCard(campaign,id,now=Date.now()){
 return {...campaign,updatedAt:now,cards:campaign.cards.filter(c=>c.id!==id)};
}
export function importCampaigns(existing,text,makeId,now=Date.now()){
 const imported=decodeCampaigns(text);
 // Always add copies; never overwrite another journal or touch the collection.
 const result=[...existing,...imported.map(c=>({...c,id:makeId(),updatedAt:now}))];
 return decodeCampaigns(encodeCampaigns(result));
}
export function campaignStats(campaign){
 return {sessions:campaign.entries.sessions.length,quests:campaign.entries.quests.filter(q=>q.status==="active").length,
  party:campaign.entries.party.length+campaign.cards.filter(c=>c.type==="character").length,cards:campaign.cards.length};
}
export function orderedEntries(campaign,section){
 const list=campaign.entries[sectionKey(section)];
 return section==="sessions"?[...list].reverse().sort((a,b)=>b.date.localeCompare(a.date)): [...list].reverse();
}
