import {clearVigorTemp,VIGOR_TEMP_KEY} from "@/lib/vigorTempHp";
import {campaignFeatSetting,campaignFeatSettings} from "@/lib/campaignFeatSetting";
import {exhaustionHPBaseKnown,exhaustionHPMarker,exhaustionClampPatch,rawExhaustionLevel2014} from "@/lib/exhaustionRules";
import {movementBaseKnown,movementBaseMarker,editMovementField} from "@/lib/classMovementSpeed";
import {fixedCharacterHitPoints,initialCharacterRules} from "@/lib/initialCharacterRules";
import StartingTrainingPicker from "@/components/StartingTrainingPicker";
import {startingTrainingPlan} from "@/lib/startingClassTraining";
import {DivineFuryPicker} from "@/components/ZealotPanel";
import {hasDivineFury,divineFuryType} from "@/lib/zealotMechanics";
import MulticlassTrainingPicker from "@/components/MulticlassTrainingPicker";
import LoreSkillPicker from "@/components/LoreSkillPicker";
import {creationTrainingPlan} from "@/lib/multiclassTraining";
import {loreBard} from "@/lib/bardLore";
import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { attrLabel } from "@/lib/cardTypes";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {toast} from "sonner";
import MulticlassSplit from "@/components/MulticlassSplit";
import {classContext,hasMulticlass,multiclassContexts,multiclassComposition,multiclassPrerequisiteErrors,CLASS_NAMES,subclassUnlock,classHitDie,recomposeSlots} from "@/lib/classFeatures";
import {gameRuleset} from "@/lib/turnActions";
import useClassPlayCatalog from "@/lib/useClassPlayCatalog";

const inputCls = "bg-input border-border rounded-none font-body focus-visible:ring-gold text-sm";

const ObjectListEditor = ({ value, onChange }) => {
  const items = Array.isArray(value) ? value : [];
  const keys = items.length ? Object.keys(items[0]) : ["nome", "descrizione"];
  const update = (idx, k, v) => {
    const next = items.map((it, i) => (i === idx ? { ...it, [k]: v } : it));
    onChange(next);
  };
  const add = () => onChange([...items, keys.reduce((a, k) => ({ ...a, [k]: "" }), {})]);
  const remove = (idx) => onChange(items.filter((_, i) => i !== idx));
  return (
    <div className="space-y-3">
      {items.map((it, idx) => (
        <div key={idx} className="border border-border bg-obsidian/40 p-3 relative">
          <button type="button" onClick={() => remove(idx)}
            className="absolute top-2 right-2 text-muted-foreground hover:text-crimson transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
          {keys.map((k) => (
            <div key={k} className="mb-2 last:mb-0 pr-6">
              <Label className="font-label text-[10px] tracking-wide text-gold/70 uppercase">{attrLabel(k)}</Label>
              {k === "descrizione" || String(it[k]).length > 40 ? (
                <Textarea value={it[k] ?? ""} onChange={(e) => update(idx, k, e.target.value)} className={`${inputCls} mt-1 min-h-[60px]`} />
              ) : (
                <Input value={it[k] ?? ""} onChange={(e) => update(idx, k, e.target.value)} className={`${inputCls} mt-1`} />
              )}
            </div>
          ))}
        </div>
      ))}
      <Button type="button" variant="outline" onClick={add}
        className="rounded-none border-gold-deep/50 bg-transparent text-gold hover:bg-secondary font-label text-[11px] tracking-wide h-8">
        <Plus className="w-3.5 h-3.5 mr-1" /> Aggiungi
      </Button>
    </div>
  );
};

const StringListEditor = ({ value, onChange }) => {
  const text = Array.isArray(value) ? value.join("\n") : (value || "");
  return (
    <Textarea
      value={text}
      onChange={(e) => onChange(e.target.value.split("\n"))}
      placeholder="Un elemento per riga"
      className={`${inputCls} min-h-[80px]`}
    />
  );
};

export default function AttributeEditor({ attributes, onChange, allowCustomFields, characterMode=false, sourceRefs=[], newCharacter=false, trainingDraft=null, onTrainingDraftChange }) {
  const attrs = attributes || {};
  const initial=characterMode&&newCharacter?initialCharacterRules(attrs,sourceRefs):{};
  const fixedHP=characterMode&&newCharacter&&Number(attrs.livello)>1?fixedCharacterHitPoints(attrs,sourceRefs):null;
  const split=characterMode&&multiclassContexts(attrs,sourceRefs).length>=2;
  const legacyMulti=characterMode&&hasMulticlass(attrs)&&!split;
  const currentClass=classContext({...attrs,livello:1},sourceRefs);
  const eligible=characterMode&&gameRuleset(attrs,sourceRefs)==="2014"&&!legacyMulti&&(!attrs.classe||Boolean(currentClass));
  const {data:catalog}=useClassPlayCatalog("2014",Boolean(split));
  const starting=characterMode&&newCharacter?startingTrainingPlan(attrs,trainingDraft??{},catalog,sourceRefs):null;
  const training=newCharacter&&(split||loreBard(attrs,sourceRefs))?creationTrainingPlan(starting?.working??attrs,trainingDraft??{},catalog,sourceRefs):null;
  const updateSplit=patch=>{const next={...attrs,...patch};onChange({...next,slot_incantesimi:recomposeSlots(attrs,next,sourceRefs)});};
  const startSplit=()=>{const name=currentClass?.name??"Ladro",l=Math.max(1,Math.min(19,Number(attrs.livello)||1)),sub=l>=subclassUnlock(name)?attrs.sottoclasse||"":"";
    const second=CLASS_NAMES.find(c=>c!==name);try{if(newCharacter)onTrainingDraftChange?.({...trainingDraft,enabled:true,byClass:{},loreSkills:[]});updateSplit(multiclassComposition([{classe:name,livello:l,sottoclasse:sub},{classe:second,livello:1,sottoclasse:""}]));}catch(err){toast.error(err.message);}};
  const removeSplit=()=>{if(newCharacter)onTrainingDraftChange?.({...trainingDraft,enabled:false,byClass:{},loreSkills:[]});const next={...attrs};const first=attrs.livelli_classi[0];delete next.livelli_classi;next.livello=first.livello;next.classe=first.classe;next.sottoclasse=first.sottoclasse;next.bonus_competenza=2+Math.floor((first.livello-1)/4);next.dadi_vita=first.livello+"d"+classHitDie(first.classe);onChange({...next,slot_incantesimi:recomposeSlots(attrs,next,sourceRefs)});};

  const setField = (key, val) => onChange(characterMode?{...editMovementField(attrs,key,val,sourceRefs),...(key==="pf_temporanei"&&String(attrs[key]??"")!==String(val??"")?clearVigorTemp(attrs):{})}:{ ...attrs, [key]: val });
  const removeField = (key) => {
    const next = { ...attrs };
    delete next[key];
    onChange(next);
  };
  const addField = () => {
    let i = 1;
    let key = `campo_${i}`;
    while (attrs[key] !== undefined) { i += 1; key = `campo_${i}`; }
    onChange({ ...attrs, [key]: "" });
  };

  return (
    <div className="space-y-5">
      {characterMode&&gameRuleset(attrs,sourceRefs)==="2014"&&<label className="block text-xs text-gold">Ambientazione della campagna<select data-testid="character-campaign-setting" className={inputCls} value={campaignFeatSetting(attrs)} onChange={e=>setField("ambientazione_regole",e.target.value)}><option value="">Non specificata</option>{campaignFeatSettings.map(([k,label])=><option key={k} value={k}>{label}</option>)}</select></label>}
      {characterMode&&(split?<MulticlassSplit rows={attrs.livelli_classi} catalog={catalog} attributes={attrs} onChange={updateSplit} onRemove={removeSplit} errors={multiclassPrerequisiteErrors(attrs,sourceRefs)}/>:<div className="space-y-1"><Button type="button" data-testid="add-multiclass" variant="outline" disabled={!eligible} onClick={startSplit}><Plus className="w-4 h-4 mr-1"/> MULTICLASSE</Button>{!eligible&&<p className="text-xs text-muted-foreground">Multiclasse disponibile per le 13 classi delle regole 2014.</p>}</div>)}
      {characterMode&&gameRuleset(attrs,sourceRefs)==="2014"&&[attrs.classe,...(Array.isArray(attrs.livelli_classi)?attrs.livelli_classi.map(r=>r.classe):[])].some(n=>["paladino","paladina","paladin"].includes(String(n??"").toLowerCase()))&&<label className="block text-xs text-gold"><input type="checkbox" checked={attrs.apostata_permesso_dm===true} onChange={e=>setField("apostata_permesso_dm",e.target.checked)}/> Opzione di campagna: il Master consente il Paladino Apostata (richiede anche allineamento malvagio)</label>}
      {characterMode&&gameRuleset(attrs,sourceRefs)==="2014"&&[attrs.classe,...(Array.isArray(attrs.livelli_classi)?attrs.livelli_classi.map(r=>r.classe):[])].some(n=>["barbaro","barbara","barbarian"].includes(String(n??"").toLowerCase()))&&<label className="block text-xs text-gold"><input type="checkbox" checked={attrs.furia_combattente_eccezione_dm===true} onChange={e=>setField("furia_combattente_eccezione_dm",e.target.checked)}/> Opzione di campagna: il Master rimuove la restrizione nanica del Cammino della Furia Combattente</label>}
      {characterMode&&newCharacter&&Object.keys(initial).length>0&&<p data-testid="initial-character-rules" className="text-xs text-muted-foreground">I campi automatici si aggiornano con classe, livello e caratteristiche. I valori che inserisci a mano hanno precedenza.{initial.slot_incantesimi?.length>0&&` Slot: ${initial.slot_incantesimi.map(r=>`L${r.livello} ${r.totale} (${r.recupero==="breve"?"Patto":"lunghi"})`).join(" · ")}.`}</p>}
      {starting?.options&&<StartingTrainingPicker plan={starting} draft={trainingDraft??{}} onChange={onTrainingDraftChange}/>}
      {training&&<section data-testid="creation-multiclass-training" className="space-y-3 border border-gold-deep/40 p-3"><h3 className="font-heading text-gold">{split?"Competenze delle classi aggiunte":"Competenze della sottoclasse"}</h3><p className="text-xs text-muted-foreground">Le competenze che possiedi già restano nei dati della scheda. Qui scegli soltanto quelle nuove, che verranno aggiunte automaticamente al salvataggio.</p>{training.steps.map(step=><MulticlassTrainingPicker key={step.id} attrs={step.attrs} name={step.name} refs={sourceRefs} catalog={catalog} choice={step.choice} onChange={choice=>onTrainingDraftChange?.({...trainingDraft,byClass:{...trainingDraft?.byClass,[step.id]:choice}})}/>)}{training.lore&&<LoreSkillPicker attrs={training.loreAttrs} choice={trainingDraft?.loreSkills??[]} onChange={loreSkills=>onTrainingDraftChange?.({...trainingDraft,loreSkills})}/>}
      {training.errors.length>0&&<p role="status" className="text-xs text-amber-200">{training.errors.join(" · ")}</p>}</section>}
      {characterMode&&hasDivineFury(attrs,sourceRefs)&&<DivineFuryPicker choice={divineFuryType(attrs)} onChange={v=>setField("furia_divina_tipo",v)}/>}
      {Object.entries(attrs).filter(([key])=>!(characterMode&&["ambientazione_regole","furia_divina_tipo","apostata_permesso_dm","furia_combattente_eccezione_dm","velocita_base_gioco","pf_massimi_base_gioco",VIGOR_TEMP_KEY].includes(key))&&!(split&&["classe","sottoclasse","livello","livelli_classi","bonus_competenza","dadi_vita","regolamento","slot_incantesimi"].includes(key))).map(([key, val]) => {
        const isObjList = Array.isArray(val) && val.length > 0 && typeof val[0] === "object";
        const isStrList = Array.isArray(val) && !isObjList;
        const isLong = typeof val === "string" && val.length > 60;
        return (
          <div key={key}>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="font-label text-xs tracking-widest text-gold/80 uppercase">{characterMode&&key==="velocita"&&(newCharacter||movementBaseKnown(attrs))?"Velocità base · prima dei bonus di classe":characterMode&&key==="punti_ferita"&&(newCharacter||exhaustionHPBaseKnown(attrs))&&rawExhaustionLevel2014(attrs,sourceRefs)>=4?"PF massimi normali · prima dell’indebolimento":attrLabel(key)}</Label>
              {allowCustomFields && (
                <button type="button" onClick={() => removeField(key)} className="text-muted-foreground hover:text-crimson transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {characterMode&&key==="velocita"&&!newCharacter&&!movementBaseKnown(attrs)&&gameRuleset(attrs,sourceRefs)==="2014"&&<details className="mb-1.5 border border-gold-deep/30 p-2"><summary className="cursor-pointer text-xs text-gold">Indica la velocità base effettiva</summary><p className="text-[11px] text-muted-foreground">Il valore già salvato resta invariato finché non inserisci la velocità prima dei bonus di classe. I bonus poi vengono calcolati automaticamente.</p><LegacyMovementBase attrs={attrs} refs={sourceRefs} onChange={onChange}/></details>}
            {characterMode&&key==="punti_ferita"&&!newCharacter&&!exhaustionHPBaseKnown(attrs)&&rawExhaustionLevel2014(attrs,sourceRefs)>=4&&<details className="mb-1.5 border border-gold-deep/30 p-2"><summary className="cursor-pointer text-xs text-gold">Indica i PF massimi normali</summary><p className="text-[11px] text-muted-foreground">Il massimo già salvato potrebbe essere ridotto. Inserisci il valore senza indebolimento; il calcolo sarà automatico.</p><LegacyExhaustionHP attrs={attrs} refs={sourceRefs} onChange={onChange}/></details>}
            {key==="punti_ferita"&&fixedHP!==null&&<div className="mb-1.5 flex flex-wrap items-center gap-2"><Button type="button" size="sm" variant="outline" data-testid="fixed-starting-hp" onClick={()=>setField(key,String(fixedHP))}>Usa PF fissi: {fixedHP}</Button><span className="text-[11px] text-muted-foreground">Oppure inserisci il totale ottenuto con i tiri.</span></div>}
            {isObjList ? (
              <ObjectListEditor value={val} onChange={(v) => setField(key, v)} />
            ) : isStrList ? (
              <StringListEditor value={val} onChange={(v) => setField(key, v)} />
            ) : isLong ? (
              <Textarea data-testid={`attr-${key}`} value={val} onChange={(e) => setField(key, e.target.value)} className={`${inputCls} min-h-[70px]`} />
            ) : (
              <Input data-testid={`attr-${key}`} placeholder={typeof initial[key]==="string"?`${initial[key]} (automatico)`:undefined} value={val ?? ""} onChange={(e) => setField(key, e.target.value)} className={inputCls} />
            )}
          </div>
        );
      })}
      {allowCustomFields && (
        <Button type="button" variant="outline" onClick={addField}
          className="rounded-none border-gold-deep/50 bg-transparent text-gold hover:bg-secondary font-label text-[11px] tracking-wide h-8">
          <Plus className="w-3.5 h-3.5 mr-1" /> Aggiungi campo
        </Button>
      )}
    </div>
  );
}

function LegacyMovementBase({attrs,refs,onChange}){
 const [value,setValue]=React.useState("");
 const base={...attrs,velocita:value},patch=movementBaseMarker(base,refs);
 return <div className="flex items-center gap-2"><Input aria-label="Velocità base effettiva (m)" className={inputCls} placeholder="es. 9 m" value={value} onChange={e=>setValue(e.target.value)}/><Button type="button" variant="outline" disabled={!Object.keys(patch).length} onClick={()=>onChange({...base,...patch})}>USA BASE</Button></div>;
}

function LegacyExhaustionHP({attrs,refs,onChange}){
 const [value,setValue]=useState("");
 const base={...attrs,punti_ferita:value},marker=exhaustionHPMarker(base,refs);
 const valid=Object.keys(marker).length>0;
 return <div className="flex gap-2 mt-1"><Input aria-label="PF massimi normali" type="number" min="1" max="9999" className={inputCls} value={value} onChange={event=>setValue(event.target.value)}/><Button type="button" size="sm" disabled={!valid} onClick={()=>{const next={...base,...marker};onChange({...next,...exhaustionClampPatch(next,refs)});}}>SALVA BASE</Button></div>;
}
