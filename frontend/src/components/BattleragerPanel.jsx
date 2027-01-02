import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {battlerager,battleragerArmor,battleragerRage,battleragerState,battleragerDash} from "@/lib/battlerager";
import {actionBlock} from "@/lib/turnActions";
export default function BattleragerPanel({attrs,refs,disabled,onChange}){
 const c=battlerager(attrs,refs);if(!c)return null;
 let s;try{s=battleragerState(attrs);}catch(e){return <p role="alert">{e.message}</p>;}
 const worn=battleragerArmor(attrs,refs),rage=battleragerRage(attrs,refs);
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="battlerager-panel">
 <h4 className="font-heading text-gold">Cammino della Furia Combattente</h4>
 <p className="text-sm">Armatura Chiodata: {worn?"indossata":"non indossata"}. Armatura media · CA 14 + DES (max 2) · svantaggio Furtività.</p>
 {worn&&<p>{rage?"In Ira: attacco bonus con spuntoni dal pannello Attacca.":"L’attacco bonus con gli spuntoni richiede Ira."} Presa riuscita nell’azione Attaccare: 3 danni perforanti.</p>}
 {c.level>=6&&<p>Trasporto Irruento · PF temporanei di questo privilegio: {s.temporary}. Si ottengono usando Attacco Irruento in Ira e svaniscono quando termina.</p>}
 {c.level>=10&&<Button type="button" disabled={disabled||!rage||Boolean(actionBlock(attrs,"bonus"))} onClick={()=>{try{onChange(battleragerDash(attrs,refs));}catch(e){toast.error(e.message);}}}>CARICA · SCATTO COME AZIONE BONUS</Button>}
 {c.level>=14&&<p>Castigo Chiodato · {worn&&rage?"attivo; registra il colpo in mischia nel pannello Danni per calcolare 3 perforanti all’aggressore entro 1,5 m.":"richiede Ira e armatura chiodata."}{s.lastRetaliation&&" Ultimo aggressore: "+s.lastRetaliation.target+" · 3 perforanti."}</p>}
 </section>;
}
