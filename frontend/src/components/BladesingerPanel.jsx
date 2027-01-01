import React from "react";
import {Button} from "@/components/ui/button";
import {bladesongInfo,bladesongBonus,bladesongActive,startBladesong,endBladesong,bladesingerWeaponOptions,chooseBladesingerWeapon} from "@/lib/bladesinger";
import {toast} from "sonner";
export default function BladesingerPanel({attrs,refs,dynamic,catalog,disabled,onChange}){
 const [armor,setArmor]=React.useState(""),[shield,setShield]=React.useState(""),[weapon,setWeapon]=React.useState("");
 let info=null,error="";try{info=bladesongInfo(attrs,refs,dynamic,catalog);}catch(e){error=e.message;}
 if(!info)return error?<p role="alert">{error}</p>:null;
 const options=bladesingerWeaponOptions(attrs,catalog,refs);
 const apply=fn=>{try{onChange(fn());}catch(e){toast.error(e.message);}};
 const active=info.active&&bladesongActive(attrs,refs,dynamic);
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="bladesinger-panel">
  <h3 className="font-heading text-gold">Canto della Lama{info.feature.recovery==="breve"?" · Costa della Spada 2015":" · Tasha"}</h3>
  <p>Competenza in armature leggere e Intrattenere. {!attrs.addestramento_lama_arma?options.length?"Scegli una nuova arma da mischia dell’Addestramento nella Guerra e nel Canto.":"Nessuna nuova competenza in armi disponibile.":"Arma: "+attrs.addestramento_lama_arma+"."}</p>
  {!attrs.addestramento_lama_arma&&options.length>0&&<div className="space-y-1"><label className="block">Arma a una mano<select className="w-full bg-input border p-2 min-h-11" value={weapon} onChange={e=>setWeapon(e.target.value)}><option value="">Scegli arma</option>{options.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label><Button type="button" disabled={disabled||!weapon} onClick={()=>apply(()=>chooseBladesingerWeapon(attrs,weapon,catalog,refs))}>REGISTRA ARMA</Button></div>}
  <p className="text-gold">Melodia della Lama · {info.pool.available}/{info.pool.total} utilizzi per riposo {info.feature.recovery}</p>
  {info.active?<><p>{active?"Attiva · "+info.active.rounds+" round · CA e concentrazione +"+bladesongBonus(attrs,refs,dynamic)+", velocità +3 m, vantaggio ad Acrobazia.":"Effetto incompatibile con l’equipaggiamento o la forma attuale."}</p><Button type="button" variant="outline" disabled={disabled} onClick={()=>apply(()=>endBladesong(attrs))}>TERMINA MELODIA</Button></>:<>
   {info.equipment?<p data-testid="bladesong-equipment">Equipaggiamento verificato: {info.equipment.armor==="light"?"armatura leggera":"nessuna armatura"}, nessuno scudo.</p>:!info.block&&<>
   <label className="block">Armatura effettivamente indossata<select className="w-full bg-input border p-2 min-h-11" value={armor} onChange={e=>setArmor(e.target.value)}><option value="">Seleziona equipaggiamento</option><option value="none">Nessuna</option><option value="light">Leggera</option><option value="medium">Media</option><option value="heavy">Pesante</option></select></label>
   <label className="block">Scudo impugnato<select className="w-full bg-input border p-2 min-h-11" value={shield} onChange={e=>setShield(e.target.value)}><option value="">Seleziona</option><option value="no">No</option><option value="yes">Sì</option></select></label></>}
   {info.block&&<p className="text-xs text-muted-foreground">{info.block}</p>}
   <Button type="button" disabled={disabled||Boolean(info.block)||!info.equipment&&(!["none","light"].includes(armor)||shield!=="no")} onClick={()=>apply(()=>startBladesong(attrs,info.equipment??{armor,shield:false},refs,dynamic,catalog))}>ATTIVA MELODIA</Button>
  </>}
  <p className="text-xs text-muted-foreground">Termina se incapacitato, se indossi armatura media/pesante o impugni uno scudo, o se usi due mani per attaccare. Se l’equipaggiamento al tavolo cambia, termina la melodia.</p>
 </section>;
}
