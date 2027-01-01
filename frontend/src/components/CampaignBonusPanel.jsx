import {HighSorceryPicker} from "@/components/HighSorceryPanel";
import {highSorceryDefinitions} from "@/lib/highSorceryFeats";
import React from 'react';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
import {campaignBonusMilestones,campaignBonusOptions,campaignBonusFeatPatch,advanceFeatAbilities,advanceFeatKey,advanceFeatSkillChoices,abilityOptions} from '@/lib/abilityAdvance';
const field='w-full min-h-11 bg-input border p-2';
function Bonus({attrs,catalog,refs,level,disabled,onChange}){
 const [choice,setChoice]=React.useState({});const options=campaignBonusOptions(attrs,catalog,level,refs),selected=options.find(r=>r.id===choice.feat),abilities=advanceFeatAbilities(selected),profs=advanceFeatSkillChoices(attrs,selected,catalog);
 const set=o=>setChoice(v=>({...v,...o}));
 return <details className="space-y-2 border border-gold-deep/30 p-2" data-testid={`campaign-bonus-${level}`}><summary className="text-gold cursor-pointer">Talento bonus di campagna · livello complessivo {level}</summary><p className="text-xs">È separato dall'aumento di caratteristica della classe.</p><label className="block">Talento bonus<select className={field} disabled={disabled} value={choice.feat??''} onChange={e=>setChoice({feat:e.target.value})}><option value="">Scegli</option>{options.map(r=><option key={r.id} value={r.id}>{r.name}{r.existing?' · già presente':''}</option>)}</select></label>
 {selected?.existing?<p>Registra che questo era il beneficio originario; nessun nuovo incremento.</p>:<>{abilities.length>1&&<label className="block">Caratteristica<select className={field} value={choice.ability??''} onChange={e=>set({ability:e.target.value})}><option value="">Scegli</option>{abilityOptions.filter(([k])=>abilities.includes(k)).map(([k,n])=><option value={k} key={k} disabled={Number(attrs[k])>=20||!Number(attrs[k])}>{n}</option>)}</select></label>}{advanceFeatKey(selected?.name)==='skilled'&&Array.from({length:3},(_,i)=><label className="block" key={i}>Competenza {i+1}<select className={field} value={choice.proficiencies?.[i]??''} onChange={e=>{const values=Array.from({length:3},(_,j)=>choice.proficiencies?.[j]??'');values[i]=e.target.value;set({proficiencies:values});}}><option value="">Scegli</option>{profs.map(r=><option value={r.id} key={r.id} disabled={choice.proficiencies?.some((v,j)=>j!==i&&v===r.id)}>{r.name}</option>)}</select></label>)}</>}
 {selected&&!selected.existing&&Object.hasOwn(highSorceryDefinitions,advanceFeatKey(selected.name))&&<HighSorceryPicker attrs={attrs} catalog={catalog} id={advanceFeatKey(selected.name)} choice={choice} onChange={set} disabled={disabled}/>}
 <Button type="button" disabled={disabled||!selected} onClick={()=>{try{onChange(campaignBonusFeatPatch(attrs,catalog,level,{...choice,existing:selected.existing},refs));setChoice({});}catch(e){toast.error(e.message);}}}>{selected?.existing?'REGISTRA TALENTO ORIGINARIO':'ACQUISISCI TALENTO BONUS'}</Button>
 {!options.length&&<p className="text-xs">Nessun talento bonus verificato disponibile nel catalogo.</p>}
 </details>;
}
export default function CampaignBonusPanel(props){return <>{campaignBonusMilestones(props.attrs,props.refs).map(m=><Bonus key={m.level} {...props} level={m.level}/>)}</>;}
