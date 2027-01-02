import React from "react";
import {devilSightKnown,devilSightSees,ghostGazeActive,ghostDarkvisionSees,borrowedSensesActive,ownSenseBlocked} from "@/lib/warlockSenses";
const field="w-full min-h-11 bg-input border p-2";
export default function WarlockSightInputs({attrs,refs,value={},onChange,unseen=false,disabled=false,useExistingDistance=false}){
 const devil=devilSightKnown(attrs,refs),ghost=ghostGazeActive(attrs,refs),borrowed=borrowedSensesActive(attrs,refs),blocked=ownSenseBlocked(attrs,"sight",refs);
 if(!devil&&!ghost&&!borrowed&&!blocked)return null;
 const update=(k,v)=>onChange({...value,[k]:v});
 return <div data-testid="warlock-sight-facts" className="space-y-1 border border-gold-deep/30 p-2 text-sm">
 {blocked&&<p className="text-gold">Vista personale indisponibile.</p>}
 {borrowed&&<label className="block"><input type="checkbox" checked={value.borrowedSight===true} disabled={disabled} onChange={e=>update("borrowedSight",e.target.checked)}/> Vedo il bersaglio attraverso i sensi condivisi</label>}
 {(devil||ghost)&&unseen&&!blocked&&<><label className="block"><input type="checkbox" checked={value.darknessOnly===true} disabled={disabled} onChange={e=>onChange({...value,darknessOnly:e.target.checked,darknessNonmagical:false,darknessDistance:useExistingDistance?value.darknessDistance:""})}/> L’unico ostacolo alla vista è l’oscurità magica o comune</label>{ghost&&!devil&&value.darknessOnly&&<label className="block"><input type="checkbox" checked={value.darknessNonmagical===true} disabled={disabled} onChange={e=>update("darknessNonmagical",e.target.checked)}/> Oscurità non magica</label>}{value.darknessOnly&&!useExistingDistance&&<label className="block">Distanza nell’oscurità (m)<input type="number" step="any" min="0" className={field} disabled={disabled} value={value.darknessDistance??""} onChange={e=>update("darknessDistance",e.target.value)}/></label>}{devilSightSees(attrs,value,refs)&&<p className="text-gold">Vista del Diavolo: vedi normalmente il bersaglio entro 36 m.</p>}{ghostDarkvisionSees(attrs,value,refs)&&!devilSightSees(attrs,value,refs)&&<p className="text-gold">Sguardo Fantasma: scurovisione nell’oscurità non magica entro 9 m; non elimina la copertura totale.</p>}</>}
 </div>;
}
