import React from "react";
import {BookOpen,Flag,Users,Contact,MapPin,Coins,Plus,Pencil,Trash2,Check,Pause,CalendarDays} from "lucide-react";
import {Button} from "@/components/ui/button";
import {CAMPAIGN_LIMITS,orderedEntries,todayLocal} from "@/lib/campaigns";

export const campaignPanels={
 sessions:{label:"Diario",singular:"sessione",icon:BookOpen,empty:"Ancora nessuna sessione.",title:"Titolo della sessione",notes:"Cosa è successo durante la sessione?"},
 quests:{label:"Missioni",singular:"missione",icon:Flag,empty:"Ancora nessuna missione.",title:"Nome della missione",notes:"Obiettivo, indizi, prossimi passi"},
 party:{label:"Gruppo",singular:"personaggio",icon:Users,empty:"Non hai ancora annotato personaggi del gruppo.",title:"Nome del personaggio",notes:"Giocatore, ruolo, informazioni utili"},
 npcs:{label:"PNG",singular:"PNG",icon:Contact,empty:"Ancora nessun PNG incontrato.",title:"Nome del PNG",notes:"Ruolo, aspetto, rapporti con il gruppo"},
 places:{label:"Luoghi",singular:"luogo",icon:MapPin,empty:"Ancora nessun luogo registrato.",title:"Nome del luogo",notes:"Dove si trova, cosa avete scoperto"},
 loot:{label:"Tesori",singular:"tesoro",icon:Coins,empty:"Ancora nessun tesoro registrato.",title:"Nome del tesoro",notes:"Quantità, valore, a chi è stato assegnato"},
};
export const questLabels={active:"In corso",completed:"Completata",paused:"Sospesa"};
export const campaignField="w-full min-w-0 border border-gold-deep/40 rounded-none bg-obsidian/80 px-3 py-2.5 text-base font-body text-foreground focus:outline-none focus:ring-1 focus:ring-gold";
export const campaignButton="min-h-11 rounded-none bg-gold text-obsidian hover:bg-gold-deep font-label text-xs";
export const campaignOutline="min-h-11 rounded-none border-gold-deep/50 text-gold bg-transparent font-label text-xs";
export const campaignPanel="border border-gold-deep/35 bg-card/80 p-4 sm:p-5";
export const campaignDate=date=>date?date.split("-").reverse().join("/"):"Senza data";
export function CampaignForm({campaign,onSave,onCancel}){
 const [fields,setFields]=React.useState(()=>({title:campaign?.title||"",setting:campaign?.setting||"",summary:campaign?.summary||""}));
 const set=(name,value)=>setFields(p=>({...p,[name]:value}));
 return <form data-testid="campaign-form" className={campaignPanel+" space-y-4"} onSubmit={e=>{e.preventDefault();if(fields.title.trim())onSave(fields);}}>
  <h2 className="font-heading text-2xl text-gold">{campaign?"Modifica campagna":"Nuova campagna"}</h2>
  <label className="block text-sm text-muted-foreground">Nome della campagna<input className={campaignField+" mt-1"} value={fields.title} onChange={e=>set("title",e.target.value)} required maxLength={CAMPAIGN_LIMITS.title} placeholder="Es. La maledizione di Strahd"/></label>
  <label className="block text-sm text-muted-foreground">Ambientazione (facoltativa)<input className={campaignField+" mt-1"} value={fields.setting} onChange={e=>set("setting",e.target.value)} maxLength={CAMPAIGN_LIMITS.title} placeholder="Es. Barovia"/></label>
  <label className="block text-sm text-muted-foreground">Descrizione (facoltativa)<textarea className={campaignField+" mt-1 resize-y"} rows={3} value={fields.summary} onChange={e=>set("summary",e.target.value)} maxLength={CAMPAIGN_LIMITS.summary} placeholder="L'inizio della vostra avventura…"/></label>
  <div className="flex flex-wrap gap-2"><Button type="submit" className={campaignButton} disabled={!fields.title.trim()}><Check/> {campaign?"SALVA MODIFICHE":"CREA CAMPAGNA"}</Button><Button type="button" className={campaignOutline} variant="outline" onClick={onCancel}>ANNULLA</Button></div>
 </form>;
}
function EntryEditor({section,entry,onSave,onCancel}){
 const config=campaignPanels[section];
 const [fields,setFields]=React.useState(()=>({title:entry?.title||"",notes:entry?.notes||"",date:entry?.date??todayLocal(),status:entry?.status||"active"}));
 const set=(name,value)=>setFields(p=>({...p,[name]:value}));
 return <form data-testid="campaign-entry-form" className="border border-gold-deep/50 bg-obsidian/60 p-4 space-y-3" onSubmit={e=>{e.preventDefault();if(fields.title.trim())onSave(fields);}}>
  <h3 className="font-heading text-xl text-gold">{entry?"Modifica":"Aggiungi"} {config.singular}</h3>
  <label className="block text-sm text-muted-foreground">{config.title}<input autoFocus className={campaignField+" mt-1"} required value={fields.title} maxLength={CAMPAIGN_LIMITS.title} onChange={e=>set("title",e.target.value)}/></label>
  {section==="sessions"&&<label className="block text-sm text-muted-foreground">Data<input type="date" className={campaignField+" mt-1"} value={fields.date} onChange={e=>set("date",e.target.value)}/></label>}
  {section==="quests"&&<label className="block text-sm text-muted-foreground">Stato<select className={campaignField+" mt-1"} value={fields.status} onChange={e=>set("status",e.target.value)}>{Object.entries(questLabels).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>}
  <label className="block text-sm text-muted-foreground">Note<textarea className={campaignField+" mt-1 resize-y"} rows={5} value={fields.notes} placeholder={config.notes} maxLength={CAMPAIGN_LIMITS.notes} onChange={e=>set("notes",e.target.value)}/></label>
  <div className="flex flex-wrap gap-2"><Button type="submit" className={campaignButton} disabled={!fields.title.trim()}><Check/> SALVA</Button><Button type="button" variant="outline" className={campaignOutline} onClick={onCancel}>ANNULLA</Button></div>
 </form>;
}
export function CampaignEntries({campaign,section,onSave,onRemove,onCards}){
 const config=campaignPanels[section],Icon=config.icon;
 const [editor,setEditor]=React.useState(null);
 const [questFilter,setQuestFilter]=React.useState("all");
 const rows=orderedEntries(campaign,section).filter(row=>section!=="quests"||questFilter==="all"||row.status===questFilter);
 return <section className={campaignPanel+" space-y-4"}>
  <header className="flex flex-wrap items-center justify-between gap-3">
   <h2 className="flex items-center gap-2 font-heading text-2xl text-gold"><Icon className="w-5 h-5"/>{config.label}</h2>
   <Button type="button" data-testid="campaign-add-entry" disabled={!!editor||campaign.entries[section].length>=CAMPAIGN_LIMITS.entries} className={campaignButton} onClick={()=>setEditor({entry:null})}><Plus/> AGGIUNGI</Button>
  </header>
  {section==="party"&&<div className="border border-gold-deep/30 bg-obsidian/50 p-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{campaign.cards.filter(c=>c.type==="character").length} schede personaggio collegate alla campagna.</p><Button type="button" variant="outline" className={campaignOutline} onClick={onCards}>COLLEGA / APRI SCHEDE</Button></div>}
  {editor&&<EntryEditor key={editor.entry?.id||"new"} section={section} entry={editor.entry} onCancel={()=>setEditor(null)} onSave={fields=>{if(onSave({...fields,id:editor.entry?.id}))setEditor(null);}}/>}
  {section==="quests"&&campaign.entries.quests.length>0&&<div className="flex flex-wrap gap-2" aria-label="Filtra missioni">{[["all","Tutte"],...Object.entries(questLabels)].map(([key,label])=><button type="button" key={key} aria-pressed={questFilter===key} className={"min-h-10 border px-3 text-xs font-label "+(questFilter===key?"border-gold bg-gold/15 text-gold":"border-border text-muted-foreground")} onClick={()=>setQuestFilter(key)}>{label}</button>)}</div>}
  {rows.length===0&&<p className="py-6 text-center text-sm text-muted-foreground">{section==="quests"&&questFilter!=="all"?"Nessuna missione con questo stato.":config.empty}</p>}
  {rows.map(row=><article key={row.id} className="border border-gold-deep/30 bg-obsidian/50 p-4 space-y-3">
   <div className="flex justify-between gap-3"><div className="min-w-0">
    {section==="sessions"&&<p className="flex items-center gap-1 text-xs text-gold/80"><CalendarDays className="w-3.5 h-3.5"/>{campaignDate(row.date)}</p>}
    <h3 className="font-heading text-xl text-foreground break-words">{row.title}</h3>
    {section==="quests"&&<p className={"text-xs "+(row.status==="completed"?"text-emerald-300":row.status==="paused"?"text-muted-foreground":"text-gold")}>{questLabels[row.status]}</p>}
   </div><div className="flex shrink-0 gap-1">
    <button type="button" aria-label={"Modifica "+row.title} className="h-10 w-10 border border-gold-deep/40 text-gold inline-flex items-center justify-center" disabled={!!editor} onClick={()=>setEditor({entry:row})}><Pencil className="w-4 h-4"/></button>
    <button type="button" aria-label={"Elimina "+row.title} className="h-10 w-10 border border-crimson/60 text-red-300 inline-flex items-center justify-center" disabled={!!editor} onClick={()=>{if(window.confirm("Eliminare "+row.title+" dal diario?"))onRemove(row.id);}}><Trash2 className="w-4 h-4"/></button>
   </div></div>
   {row.notes&&<p className="text-sm text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">{row.notes}</p>}
   {section==="quests"&&<div className="flex flex-wrap gap-2">
    {row.status!=="completed"&&<Button type="button" size="sm" variant="outline" className={campaignOutline} disabled={!!editor} onClick={()=>onSave({...row,status:"completed"})}><Check/> COMPLETA</Button>}
    {row.status==="active"&&<Button type="button" size="sm" variant="outline" className={campaignOutline} disabled={!!editor} onClick={()=>onSave({...row,status:"paused"})}><Pause/> SOSPENDI</Button>}
    {row.status!=="active"&&<Button type="button" size="sm" variant="outline" className={campaignOutline} disabled={!!editor} onClick={()=>onSave({...row,status:"active"})}>RIAPRI</Button>}
   </div>}
  </article>)}
 </section>;
}
