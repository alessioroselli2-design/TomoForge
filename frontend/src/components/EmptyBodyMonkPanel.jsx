import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {emptyBodyInfo,enterEmptyBody} from "@/lib/emptyBodyMonk";
import {actionBlock} from "@/lib/turnActions";
import {classIncapacitated} from "@/lib/classFeatures";
export default function EmptyBodyMonkPanel({attrs,refs,disabled,onChange}){
 let info=null;try{info=emptyBodyInfo(attrs,refs);}catch{}
 if(!info)return null;
 return <section data-testid="empty-body-monk" className="space-y-2 border border-gold-deep/30 p-2"><h4 className="font-heading text-gold">Corpo Vuoto</h4>
 {info.active?<p role="status">Attivo · invisibile e resistente a tutti i danni eccetto forza.</p>:<Button type="button" className="w-full" disabled={disabled||info.pool.available<4||classIncapacitated(attrs)||Boolean(actionBlock(attrs,"action"))} onClick={()=>{try{onChange(enterEmptyBody(attrs,refs));}catch(e){toast.error(e.message);}}}>CORPO VUOTO · AZIONE · 4 KI</Button>}
 <p className="text-xs">Proiezione Astrale: 8 Ki, solo su te stesso e senza componenti materiali, dalla carta verificata nel Grimorio.</p>
 </section>;
}
