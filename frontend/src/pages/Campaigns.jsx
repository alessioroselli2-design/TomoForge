import React from "react";
import {Link,useSearchParams} from "react-router-dom";
import {ArrowLeft,ArrowRight,BookOpen,CalendarDays,Compass,Download,Flag,FolderOpen,Gift,Layers,MapPin,Plus,ScrollText,Settings,ShieldCheck,Trash2,Upload,Users} from "lucide-react";
import {useAuth} from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import {Button} from "@/components/ui/button";
import CampaignCards from "@/components/CampaignCards";
import {CampaignEntries,CampaignForm,campaignPanels,campaignDate,campaignButton,campaignOutline,campaignPanel} from "@/components/CampaignSections";
import {campaignKey,readCampaigns,writeCampaigns,createCampaign,changeCampaign,replaceCampaign,saveEntry,removeEntry,linkCard,unlinkCard,encodeCampaigns,importCampaigns,campaignStats,orderedEntries,CAMPAIGN_LIMITS} from "@/lib/campaigns";

const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2);
const tabs=[["overview","Panoramica",Compass],...Object.entries(campaignPanels).map(([v,c])=>[v,c.label,c.icon]),["cards","Carte",Layers]];

function StatTiles({campaign,onTab}){
 const s=campaignStats(campaign);
 return <div className="grid grid-cols-2 sm:grid-cols-4 border border-gold-deep/30 bg-obsidian/50">
  {[[s.sessions,"Sessioni","sessions",BookOpen],[s.quests,"Missioni attive","quests",Flag],[s.party,"Gruppo","party",Users],[s.cards,"Carte","cards",Layers]].map(([n,label,tab,Icon],i)=><button type="button" key={tab} onClick={()=>onTab(tab)} className={"p-3 min-w-0 text-left hover:bg-gold/10 flex items-center gap-2 sm:gap-3 "+(i%2===0?"border-r border-gold-deep/25 ":"")+(i<2?"border-b sm:border-b-0 border-gold-deep/25 ":"")+(i===1?"sm:border-r sm:border-gold-deep/25":"")}>
   <Icon className="w-5 h-5 shrink-0 text-gold/80"/><span><strong className="block font-heading text-2xl leading-none text-gold">{n}</strong><span className="text-xs text-muted-foreground">{label}</span></span></button>)}
 </div>;
}
function CampaignOverview({campaign,onTab,onSave,onDelete}){
 const [edit,setEdit]=React.useState(false);
 const last=orderedEntries(campaign,"sessions")[0];
 const quests=orderedEntries(campaign,"quests").filter(q=>q.status==="active").slice(0,3);
 return <div className="space-y-4">
  <div className="grid gap-4 md:grid-cols-2">
   <section className={campaignPanel+" space-y-3"}>
    <h2 className="font-heading text-2xl text-gold flex items-center gap-2"><ScrollText className="w-5 h-5"/> Ultima sessione</h2>
    {last?<div className="min-w-0"><p className="text-xs text-muted-foreground">{campaignDate(last.date)}</p><h3 className="mt-1 font-heading text-lg break-words">{last.title}</h3>{last.notes&&<p className="text-sm line-clamp-4 whitespace-pre-wrap break-words text-muted-foreground mt-2">{last.notes}</p>}</div>:<p className="text-sm text-muted-foreground">Il diario è ancora vuoto.</p>}
    <Button type="button" variant="outline" className={campaignOutline} onClick={()=>onTab("sessions")}>{last?"APRI DIARIO":"SCRIVI LA PRIMA SESSIONE"}<ArrowRight/></Button>
   </section>
   <section className={campaignPanel+" space-y-3"}>
    <h2 className="font-heading text-2xl text-gold flex items-center gap-2"><Flag className="w-5 h-5"/> Missioni aperte</h2>
    {quests.length?quests.map(q=><div key={q.id} className="border-l-2 border-gold/60 pl-3"><h3 className="font-heading text-lg break-words">{q.title}</h3>{q.notes&&<p className="text-sm line-clamp-2 break-words text-muted-foreground">{q.notes}</p>}</div>):<p className="text-sm text-muted-foreground">Non ci sono missioni in corso.</p>}
    <Button type="button" variant="outline" className={campaignOutline} onClick={()=>onTab("quests")}>APRI MISSIONI<ArrowRight/></Button>
   </section>
  </div>
  <section className={campaignPanel+" flex flex-wrap items-center justify-between gap-3"}>
   <div><h2 className="font-heading text-xl text-gold">Preparati al combattimento</h2><p className="text-sm text-muted-foreground">Apri la modalità Dungeon Master già presente nell’app.</p></div>
   <Link to="/dungeon-master" className="inline-flex items-center gap-2 min-h-11 border border-gold-deep/50 px-3 text-gold text-xs font-label">DUNGEON MASTER <ArrowRight className="w-4 h-4"/></Link>
  </section>
  <Link to={"/ricompense?from="+encodeURIComponent("/campagne?id="+campaign.id)} className={campaignPanel+" flex items-center justify-between gap-3 text-gold"}><span className="flex items-center gap-2 font-heading text-lg"><Gift className="w-5 h-5"/> Ricevi ricompensa</span><ArrowRight className="w-4 h-4"/></Link>
  {edit?<CampaignForm campaign={campaign} onSave={fields=>{if(onSave(fields))setEdit(false);}} onCancel={()=>setEdit(false)}/>:<details className={campaignPanel}>
   <summary className="cursor-pointer font-heading text-lg text-gold">Impostazioni campagna</summary>
   <div className="flex flex-wrap gap-2 mt-4">
    <Button type="button" variant="outline" className={campaignOutline} onClick={()=>setEdit(true)}><Settings/> MODIFICA</Button>
    <Button type="button" variant="outline" className="min-h-11 rounded-none border-crimson/60 text-red-300 bg-transparent font-label text-xs" onClick={()=>{if(window.confirm("Eliminare la campagna "+campaign.title+" e tutte le sue note locali? Le carte originali non saranno eliminate."))onDelete();}}><Trash2/> ELIMINA CAMPAGNA</Button>
   </div>
  </details>}
 </div>;
}
function CampaignWorkspace({campaign,onBack,onChange,onDelete}){
 const [tab,setTab]=React.useState("overview");
 const [cardType,setCardType]=React.useState("all");
 const openTab=value=>{setCardType("all");setTab(value);};
 return <div className="space-y-4">
  <button type="button" className="inline-flex items-center gap-2 min-h-10 text-gold text-xs font-label" onClick={onBack}><ArrowLeft className="w-4 h-4"/> TUTTE LE CAMPAGNE</button>
  <section className="relative overflow-hidden border border-gold-deep/60 bg-gradient-to-br from-card via-obsidian to-[#231b0e] p-5 sm:p-8">
   <Compass aria-hidden="true" className="absolute -right-10 -top-10 w-52 h-52 text-gold/10 pointer-events-none" strokeWidth={0.65}/>
   <div className="relative space-y-3">
    {campaign.setting&&<p className="flex items-center gap-1 text-xs text-gold/80 font-label break-words"><MapPin className="w-4 h-4 shrink-0"/>{campaign.setting}</p>}
    <h1 className="font-display text-3xl sm:text-5xl text-gold break-words leading-tight">{campaign.title}</h1>
    {campaign.summary&&<p className="max-w-3xl text-sm sm:text-base whitespace-pre-wrap break-words text-muted-foreground leading-relaxed">{campaign.summary}</p>}
    <StatTiles campaign={campaign} onTab={openTab}/>
   </div>
  </section>
  <nav aria-label="Sezioni campagna" className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
   {tabs.map(([value,label,Icon])=><button type="button" key={value} data-testid={"campaign-tab-"+value} aria-pressed={tab===value} className={"flex flex-col items-center justify-center gap-1 min-h-[58px] p-1.5 border text-[10px] sm:text-xs font-label "+(tab===value?"border-gold bg-gold/15 text-gold":"border-gold-deep/30 bg-card text-muted-foreground hover:text-gold")} onClick={()=>openTab(value)}><Icon className="w-5 h-5"/>{label}</button>)}
  </nav>
  {tab==="overview"?<CampaignOverview campaign={campaign} onTab={openTab} onSave={fields=>onChange(c=>changeCampaign(c,fields))} onDelete={onDelete}/>
   :tab==="cards"?<CampaignCards key={"cards-"+cardType} campaign={campaign} initialType={cardType} onLink={card=>onChange(c=>linkCard(c,card))} onUnlink={id=>onChange(c=>unlinkCard(c,id))}/>
   :<CampaignEntries key={tab} campaign={campaign} section={tab} onSave={fields=>onChange(c=>saveEntry(c,tab,{...fields,id:fields.id||uid()}))} onRemove={id=>onChange(c=>removeEntry(c,tab,id))} onCards={()=>{setCardType("character");setTab("cards");}}/>}
 </div>;
}
function CampaignList({campaigns,onOpen,onCreate,onExport,onImport}){
 const [creating,setCreating]=React.useState(false);
 const input=React.useRef(null);
 return <div className="space-y-5">
  <header className="border-b border-gold-deep/35 pb-5 flex flex-wrap items-end justify-between gap-4">
   <div className="flex gap-3 items-center"><Compass className="w-10 h-10 text-gold shrink-0" strokeWidth={1.2}/><div><h1 className="font-display text-3xl sm:text-5xl text-gold">Le tue campagne</h1><p className="text-sm text-muted-foreground mt-1">Diario, missioni e carte delle tue avventure.</p></div></div>
   <Button type="button" data-testid="new-campaign" className={campaignButton} disabled={creating||campaigns.length>=CAMPAIGN_LIMITS.campaigns} onClick={()=>setCreating(true)}><Plus/> NUOVA CAMPAGNA</Button>
  </header>
  {creating&&<CampaignForm onSave={fields=>{if(onCreate(fields))setCreating(false);}} onCancel={()=>setCreating(false)}/>}
  {!campaigns.length&&!creating&&<div className={campaignPanel+" text-center py-10 space-y-3"}><BookOpen className="w-12 h-12 mx-auto text-gold/80" strokeWidth={1.2}/><h2 className="font-heading text-2xl">Il tuo primo diario d’avventura</h2><p className="text-sm text-muted-foreground">Crea una campagna per tenere insieme le sessioni, il gruppo e le carte.</p><Button type="button" onClick={()=>setCreating(true)} className={campaignButton}><Plus/> CREA CAMPAGNA</Button></div>}
  <div className="grid gap-3 md:grid-cols-2">{[...campaigns].sort((a,b)=>b.updatedAt-a.updatedAt).map(c=>{
   const s=campaignStats(c);
   return <button type="button" key={c.id} data-testid="open-campaign" className="relative overflow-hidden text-left border border-gold-deep/45 bg-gradient-to-br from-card to-obsidian p-5 hover:border-gold transition-colors" onClick={()=>onOpen(c.id)}>
    <Compass className="absolute right-0 top-0 w-28 h-28 text-gold/10 pointer-events-none" strokeWidth={0.8}/>
    <div className="relative">
     {c.setting&&<p className="text-xs text-gold/80 break-words">{c.setting}</p>}
     <h2 className="font-heading text-2xl text-gold break-words flex items-center justify-between gap-3">{c.title}<ArrowRight className="w-5 h-5 shrink-0"/></h2>
     {c.summary&&<p className="text-sm text-muted-foreground line-clamp-2 break-words mt-2">{c.summary}</p>}
     <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gold-deep/30 mt-4 pt-3 text-xs text-muted-foreground"><span className="flex items-center gap-1"><CalendarDays className="w-4 h-4 text-gold/70"/>{s.sessions} sessioni</span><span className="flex items-center gap-1"><Flag className="w-4 h-4 text-gold/70"/>{s.quests} missioni attive</span><span className="flex items-center gap-1"><Layers className="w-4 h-4 text-gold/70"/>{s.cards} carte</span></div>
    </div>
   </button>;
  })}</div>
  <section className={campaignPanel+" space-y-3"}>
   <h2 className="flex items-center gap-2 font-heading text-xl text-gold"><ShieldCheck className="w-5 h-5"/> Backup dei diari</h2>
   <p className="text-sm text-muted-foreground">Salva un file con tutte le campagne. Puoi importarlo su un altro dispositivo o nella versione ufficiale: l’importazione aggiunge copie, senza sostituire i diari esistenti. Le carte collegate devono essere già presenti nella collezione.</p>
   <div className="flex flex-wrap gap-2"><Button type="button" className={campaignOutline} variant="outline" disabled={!campaigns.length} onClick={onExport}><Download/> ESPORTA BACKUP</Button><Button type="button" className={campaignOutline} variant="outline" disabled={campaigns.length>=CAMPAIGN_LIMITS.campaigns} onClick={()=>input.current?.click()}><Upload/> IMPORTA BACKUP</Button><input type="file" accept=".json,application/json" aria-label="File backup delle campagne" ref={input} className="hidden" onChange={event=>{const file=event.target.files?.[0];event.target.value="";if(file)onImport(file);}}/></div>
  </section>
 </div>;
}
function CampaignManager({owner}){
 const [params,setParams]=useSearchParams();
 const [campaigns,setCampaigns]=React.useState([]);
 const [ready,setReady]=React.useState(false);
 const [storageError,setStorageError]=React.useState("");
 const [status,setStatus]=React.useState("");
 const activeId=params.get("id"),active=campaigns.find(c=>c.id===activeId);
 const mounted=React.useRef(true);
 React.useEffect(()=>{
  mounted.current=true;
  const refresh=()=>{
   try{setCampaigns(readCampaigns(owner,localStorage));setReady(true);setStorageError("");}
   catch{setReady(false);setStorageError("Archivio campagne non leggibile. Nessun dato verrà sovrascritto.");}
  };
  refresh();
  const listen=event=>{if(event.key===campaignKey(owner)||event.key===null)refresh();};
  window.addEventListener("storage",listen);
  return()=>{mounted.current=false;window.removeEventListener("storage",listen);};
 },[owner]);
 const persist=(change,message="Salvato su questo dispositivo.")=>{
  try{
   const current=readCampaigns(owner,localStorage);
   const next=writeCampaigns(owner,localStorage,change(current));
   setCampaigns(next);setStatus(message);setStorageError("");return true;
  }catch(e){setStatus("");setStorageError("Salvataggio non riuscito: "+e.message);return false;}
 };
 const open=id=>{setStatus("");setParams(id?{id}:{});};
 const create=fields=>{
  const id=uid();
  if(persist(list=>[...list,createCampaign(id,fields)])){open(id);setStatus("Campagna creata e salvata.");return true;}return false;
 };
 const exportFile=()=>{
  try{
   const file=new Blob([encodeCampaigns(readCampaigns(owner,localStorage))],{type:"application/json"});
   const url=URL.createObjectURL(file),a=document.createElement("a");
   a.href=url;a.download="TomoForge-campagne.json";document.body.appendChild(a);a.click();a.remove();
   window.setTimeout(()=>URL.revokeObjectURL(url),1000);setStatus("Backup preparato. Conserva il file in File o iCloud.");
  }catch(e){setStorageError("Esportazione non riuscita: "+e.message);}
 };
 const importFile=async file=>{
  try{
   if(file.size>CAMPAIGN_LIMITS.backup*3)throw Error("File troppo grande");
   const text=await file.text();
   if(mounted.current)persist(list=>importCampaigns(list,text,uid),"Backup importato. I diari precedenti sono rimasti intatti.");
  }catch(e){if(mounted.current)setStorageError("Importazione non riuscita: "+e.message);}
 };
 return <div className="min-h-screen bg-obsidian"><Navbar/><main className="max-w-6xl mx-auto px-4 sm:px-8 py-5 sm:py-8 space-y-4">
  {!active&&<Link to="/collezione" className="inline-flex items-center gap-2 min-h-10 text-gold text-xs font-label"><ArrowLeft className="w-4 h-4"/> COLLEZIONE</Link>}
  <p className="flex gap-2 items-start text-xs leading-relaxed text-muted-foreground border border-gold-deep/25 px-3 py-2"><FolderOpen className="w-4 h-4 shrink-0 text-gold/70"/>Diari privati salvati in questo browser per il tuo account. Per cambiare dispositivo o passare dall’anteprima alla versione ufficiale, usa il backup.</p>
  {storageError&&<p role="alert" className="border border-crimson/60 bg-crimson/10 p-3 text-sm text-red-300 break-words">{storageError}</p>}
  {status&&<p role="status" className="border border-gold-deep/30 p-2 text-sm text-gold">{status}</p>}
  {ready&&(active?<CampaignWorkspace key={active.id} campaign={active} onBack={()=>open(null)} onChange={fn=>persist(list=>replaceCampaign(list,active.id,fn))} onDelete={()=>{if(persist(list=>list.filter(c=>c.id!==active.id),"Campagna eliminata. Le carte sono rimaste intatte."))setParams({});}}/>:<CampaignList campaigns={campaigns} onOpen={open} onCreate={create} onExport={exportFile} onImport={importFile}/>)}
 </main></div>;
}
export default function Campaigns(){
 const {user}=useAuth();
 return user?.user_id?<CampaignManager key={user.user_id} owner={user.user_id}/>:null;
}
