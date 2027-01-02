import React from 'react';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
import {poisonerKnown,gunnerKnown,poisonerState,poisonerWeapons,poisonerCraft,poisonerCoat} from '@/lib/tableCombatFeats';
import {actionBlock,turnState} from '@/lib/turnActions';
const field='w-full min-h-11 bg-input border p-2';
export function PoisonerHitPicker({coat,creature,outcome,value,onChange,disabled}){
 if(!coat||!outcome)return null;
 const set=(k,v)=>onChange({...value,[k]:v});
 if(outcome==='miss'||!creature)return coat.kind==='ammo'?<label className="block text-xs"><input type="checkbox" checked={value.discard===true} disabled={disabled} onChange={e=>set('discard',e.target.checked)}/> Munizione di gioco non recuperata</label>:null;
 return <div className="space-y-2 border p-2" data-testid="poisoner-hit">
  <strong className="text-gold">Maestria dei Veleni · dose di gioco</strong>
  <label className="block">Creatura colpita<input className={field} value={value.target??''} disabled={disabled} onChange={e=>set('target',e.target.value)}/></label>
  <label className="block">L’attacco ha inflitto danni?<select className={field} value={value.damageDealt===undefined?'':String(value.damageDealt)} disabled={disabled} onChange={e=>set('damageDealt',e.target.value===''?undefined:e.target.value==='true')}><option value="">Registra esito</option><option value="true">Sì</option><option value="false">No</option></select></label>
  {value.damageDealt===true&&<label className="block">TS Costituzione della creatura · CD 14<select className={field} value={value.save??''} disabled={disabled} onChange={e=>set('save',e.target.value)}><option value="">Esito effettivo</option><option value="success">Successo</option><option value="failure">Fallimento</option></select></label>}
  {value.damageDealt===true&&value.save==='failure'&&<>
   {[0,1].map(i=><label key={i} className="block">Dado d8 #{i+1}<input type="number" min="1" max="8" className={field} value={value.dice?.[i]??''} disabled={disabled} onChange={e=>{const dice=[...(value.dice??['',''])];dice[i]=e.target.value;set('dice',dice);}}/></label>)}
   <label className="block">Difesa della creatura<select className={field} value={value.defense??''} disabled={disabled} onChange={e=>set('defense',e.target.value)}><option value="">Scegli difesa effettiva</option><option value="normal">Normale</option><option value="resistant">Resistenza (ignorata)</option><option value="immune">Immunità</option><option value="vulnerable">Vulnerabilità</option></select></label>
   <label className="block"><input type="checkbox" disabled={disabled} checked={value.conditionImmune===true} onChange={e=>set('conditionImmune',e.target.checked)}/> Immune alla condizione Avvelenato</label>
  </>}
 </div>;
}
export default function TableCombatFeatPanel({attrs,refs,catalog,disabled,onChange}){
 const [weapon,setWeapon]=React.useState(''),[craft,setCraft]=React.useState({});const known=poisonerKnown(attrs,refs),gunner=gunnerKnown(attrs,refs);
 if(!known&&!gunner)return null;
 const s=known?poisonerState(attrs):null,options=known?poisonerWeapons(attrs,catalog,refs).filter(w=>!s.coats.some(c=>c.weaponId===w.id)):[];
 const apply=fn=>{try{onChange(fn());setWeapon('');setCraft({});}catch(e){toast.error(e.message);}};
 return <div className="space-y-2" data-testid="table-combat-feats">
 {gunner&&<details className="border border-gold-deep/30 p-2"><summary className="text-gold cursor-pointer">Pistolero</summary><p>Competenza nelle armi da fuoco del gioco. Ignora la proprietà Ricarica e lo svantaggio degli attacchi a distanza dovuto alla vicinanza di un nemico, non gli altri svantaggi.</p></details>}
 {known&&<details className="border border-gold-deep/30 p-2 space-y-2" data-testid="poisoner-panel"><summary className="text-gold cursor-pointer">Maestria dei Veleni · {s.doses} dosi</summary><p>Resistenza al danno da veleno ignorata, non immunità. Competenza negli strumenti di gioco.</p>
 <p>Registro monete d’oro del gioco spese: {s.spentGold}</p>
 <label className="block"><input type="checkbox" checked={craft.kitPresent===true} onChange={e=>setCraft(o=>({...o,kitPresent:e.target.checked}))}/> Strumenti di gioco disponibili</label>
 <label className="block"><input type="checkbox" checked={craft.gameGoldSpent===true} onChange={e=>setCraft(o=>({...o,gameGoldSpent:e.target.checked}))}/> Spese 50 monete d’oro del personaggio</label>
 <label className="block"><input type="checkbox" checked={craft.hourCompleted===true} onChange={e=>setCraft(o=>({...o,hourCompleted:e.target.checked}))}/> Ora di attività di gioco completata</label>
 <Button type="button" disabled={disabled||!craft.gameGoldSpent||!craft.kitPresent||!craft.hourCompleted} onClick={()=>apply(()=>poisonerCraft(attrs,craft,refs))}>REGISTRA DOSI DI GIOCO</Button>
 <label className="block">Arma o munizione dell’equipaggiamento<select className={field} value={weapon} onChange={e=>setWeapon(e.target.value)} disabled={disabled}><option value="">Scegli</option>{options.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
 <Button type="button" disabled={disabled||!weapon||s.doses<1||Boolean(actionBlock(attrs,'bonus'))} onClick={()=>apply(()=>poisonerCoat(attrs,catalog,weapon,refs))}>PREPARA DOSE · AZIONE BONUS</Button>
 {s.coats.map(c=><p key={c.weaponId}>{c.name} · rimangono {c.remaining} round</p>)}{s.last?.kind==='hit'&&<p role="status">{s.last.target} · {s.last.damage} danni da veleno{s.last.poisoned&&turnState(attrs).round<=s.last.expiresRound?' · Avvelenato fino alla fine del turno '+s.last.expiresRound:''}</p>}
 </details>}
 </div>;
}
