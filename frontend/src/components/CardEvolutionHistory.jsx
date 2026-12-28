import React from "react";
import {Sparkles} from "lucide-react";
import {evolutionHistory} from "@/lib/cardEvolutions";
export default function CardEvolutionHistory({card}){
 const rows=evolutionHistory(card);
 if(!rows.length)return null;
 return <section data-testid="card-evolution-history" className="border border-gold-deep/50 bg-card/75 p-4 space-y-3">
  <h2 className="font-heading text-xl text-gold flex items-center gap-2"><Sparkles className="w-5 h-5"/> Storia evolutiva</h2>
  {[...rows].reverse().map((entry,index)=><article key={entry.id} className="border-l-2 border-gold-deep/60 pl-3 space-y-1">
   <p className="text-xs text-muted-foreground">{index===0?"Fase attuale · ":""}{new Date(entry.at).toLocaleDateString("it-IT")}</p>
   <h3 className="font-heading text-gold break-words">{entry.stage}</h3>
   <p className="text-sm break-words">{entry.power}</p>
   {entry.event&&<p className="text-sm text-muted-foreground break-words">{entry.event}</p>}
  </article>)}
 </section>;
}
