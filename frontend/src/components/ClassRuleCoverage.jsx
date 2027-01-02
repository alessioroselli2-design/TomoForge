import React from "react";
import {classRuleCoverage} from "@/lib/classRuleCoverage";
const labels={heading:"Riepilogo di progressione",linked:"Collegato",displayed:"Beneficio calcolato/indicato",pending:"Da collegare",partial:"Parziale","source-pending":"Fonte/edizione da associare"};
export default function ClassRuleCoverage({attrs,catalog,refs}){
 const [open,setOpen]=React.useState(false);
 // A rules audit is intentionally not recalculated on ordinary combat taps.
 // Recompute for the current character only while the user is inspecting it.
 const rows=React.useMemo(()=>open?classRuleCoverage(attrs,catalog,refs):[],[open,attrs,catalog,refs]);
 return <details className="text-xs text-muted-foreground" onToggle={e=>setOpen(e.currentTarget.open)}><summary className="cursor-pointer">Regole e copertura</summary><div className="space-y-2 mt-2">{rows.map(c=><div key={c.id}><h5 className="font-heading text-sm text-gold">{c.name} · {c.level}</h5><p>{c.entries.filter(r=>r.status==="linked").length}/{c.entries.filter(r=>r.status!=="heading").length} voci collegate. I riepiloghi di progressione non sono privilegi separati. Le voci parziali o informative non sono conteggiate come complete.</p>{(!c.available||!c.subAvailable)&&<p>Progressione della biblioteca incompleta o non verificata.</p>}{c.entries.length>0&&<div className="space-y-1">{c.entries.map((r,i)=><div key={i} className="flex items-start justify-between gap-2 border-b border-border/50 py-1"><span>{r.level??"—"} · {r.label}</span><span className={r.status==="heading"?"text-muted-foreground":r.status!=="linked"?"text-amber-200":"text-gold"}>{labels[r.status]}</span></div>)}</div>}</div>)}</div><p className="mt-2">Le scelte, i bersagli e i risultati del Master restano fatti registrati al tavolo. I privilegi privi di un collegamento verificato non vengono attivati automaticamente.</p></details>;
}
