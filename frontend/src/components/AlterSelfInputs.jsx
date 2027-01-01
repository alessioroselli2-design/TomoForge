import React from 'react';
import {Button} from '@/components/ui/button';
import {toast} from 'sonner';
import {changeAlterAppearance,validAlterSelfEffect} from '@/lib/alterSelfRules';
const field='w-full min-h-11 border border-border bg-input p-2 text-sm';
export function AlterSelfInputs({value,onChange,disabled}){
 const choice=value??{};return <div data-testid="alter-self-inputs" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><label className="block">Trasformazione<select aria-label="Trasformazione di Alterare Se Stesso" className={field} disabled={disabled} value={choice.mode??''} onChange={e=>onChange({mode:e.target.value})}><option value="">Scegli un’opzione</option><option value="aquatic">Adattamento acquatico</option><option value="appearance">Cambiamento d’aspetto</option><option value="natural">Armi naturali</option></select></label>
 {choice.mode==='aquatic'&&<p>Respiri sott’acqua e ottieni velocità di nuoto pari a quella di marcia.</p>}{choice.mode==='appearance'&&<><p>Non cambia statistiche, taglia o forma di base.</p><label>Nuovo aspetto<input aria-label="Nuovo aspetto" className={field} disabled={disabled} maxLength={100} value={choice.appearance??''} onChange={e=>onChange({...choice,appearance:e.target.value})}/></label></>}{choice.mode==='natural'&&<label>Tipo di danno<select aria-label="Tipo di danno naturale" className={field} disabled={disabled} value={choice.damageType??''} onChange={e=>onChange({...choice,damageType:e.target.value})}><option value="">Scegli</option>{['contundente','perforante','tagliente'].map(x=><option key={x}>{x}</option>)}</select><p>Colpi senz’armi magici, 1d6, +1 ai tiri per colpire e ai danni.</p></label>}</div>;
}
export function AlterSelfEffectPanel({attrs,row,refs,disabled,onChange}){
 const [appearance,setAppearance]=React.useState('');if(!validAlterSelfEffect(row))return null;const p=row.alter_self;
 const apply=()=>{try{onChange(changeAlterAppearance(attrs,row.id,appearance,refs));setAppearance('');}catch(e){toast.error(e.message);}};
 return <div data-testid="alter-self-effect" className="space-y-1 text-sm text-gold">{p.mode==='aquatic'?<p>Adattamento acquatico · respiri sott’acqua; nuoto pari alla marcia.</p>:p.mode==='natural'?<p>Armi naturali magiche · 1d6 {p.damageType} · +1 al tiro e ai danni senz’armi.</p>:<><p>Aspetto: {p.appearance} · statistiche invariate.</p><label className="block">Cambia aspetto<input className={field} disabled={disabled} maxLength={100} value={appearance} onChange={e=>setAppearance(e.target.value)}/></label><Button type="button" variant="outline" disabled={disabled||!appearance.trim()} onClick={apply}>CAMBIA ASPETTO (AZIONE)</Button></>}</div>;
}
