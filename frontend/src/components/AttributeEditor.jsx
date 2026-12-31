import {DivineFuryPicker} from "@/components/ZealotPanel";
import {hasDivineFury,divineFuryType} from "@/lib/zealotMechanics";
import MulticlassTrainingPicker from "@/components/MulticlassTrainingPicker";
import LoreSkillPicker from "@/components/LoreSkillPicker";
import {creationTrainingPlan} from "@/lib/multiclassTraining";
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
  const split=characterMode&&multiclassContexts(attrs,sourceRefs).length>=2;
  const legacyMulti=characterMode&&hasMulticlass(attrs)&&!split;
  const currentClass=classContext({...attrs,livello:1},sourceRefs);
  const eligible=characterMode&&gameRuleset(attrs,sourceRefs)==="2014"&&!legacyMulti&&(!attrs.classe||Boolean(currentClass));
  const {data:catalog}=useClassPlayCatalog("2014",Boolean(split));
  const training=split&&newCharacter&&trainingDraft?.enabled?creationTrainingPlan(attrs,trainingDraft,catalog,sourceRefs):null;
  const updateSplit=patch=>{const next={...attrs,...patch};onChange({...next,slot_incantesimi:recomposeSlots(attrs,next,sourceRefs)});};
  const startSplit=()=>{const name=currentClass?.name??"Ladro",l=Math.max(1,Math.min(19,Number(attrs.livello)||1)),sub=l>=subclassUnlock(name)?attrs.sottoclasse||"":"";
    const second=CLASS_NAMES.find(c=>c!==name);try{if(newCharacter)onTrainingDraftChange?.({enabled:true,byClass:{},loreSkills:[]});updateSplit(multiclassComposition([{classe:name,livello:l,sottoclasse:sub},{classe:second,livello:1,sottoclasse:""}]));}catch(err){toast.error(err.message);}};
  const removeSplit=()=>{if(newCharacter)onTrainingDraftChange?.(null);const next={...attrs};const first=attrs.livelli_classi[0];delete next.livelli_classi;next.livello=first.livello;next.classe=first.classe;next.sottoclasse=first.sottoclasse;next.bonus_competenza=2+Math.floor((first.livello-1)/4);next.dadi_vita=first.livello+"d"+classHitDie(first.classe);onChange({...next,slot_incantesimi:recomposeSlots(attrs,next,sourceRefs)});};

  const setField = (key, val) => onChange({ ...attrs, [key]: val });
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
      {characterMode&&(split?<MulticlassSplit rows={attrs.livelli_classi} catalog={catalog} onChange={updateSplit} onRemove={removeSplit} errors={multiclassPrerequisiteErrors(attrs,sourceRefs)}/>:<div className="space-y-1"><Button type="button" data-testid="add-multiclass" variant="outline" disabled={!eligible} onClick={startSplit}><Plus className="w-4 h-4 mr-1"/> MULTICLASSE</Button>{!eligible&&<p className="text-xs text-muted-foreground">Multiclasse disponibile per le 13 classi delle regole 2014.</p>}</div>)}
      {training&&<section data-testid="creation-multiclass-training" className="space-y-3 border border-gold-deep/40 p-3"><h3 className="font-heading text-gold">Competenze delle classi aggiunte</h3><p className="text-xs text-muted-foreground">Le competenze che possiedi già restano nei dati della scheda. Qui scegli soltanto quelle nuove, che verranno aggiunte automaticamente al salvataggio.</p>{training.steps.map(step=><MulticlassTrainingPicker key={step.id} attrs={step.attrs} name={step.name} refs={sourceRefs} catalog={catalog} choice={step.choice} onChange={choice=>onTrainingDraftChange?.({...trainingDraft,byClass:{...trainingDraft.byClass,[step.id]:choice}})}/>)}{training.lore&&<LoreSkillPicker attrs={training.loreAttrs} choice={trainingDraft.loreSkills??[]} onChange={loreSkills=>onTrainingDraftChange?.({...trainingDraft,loreSkills})}/>}
      {training.errors.length>0&&<p role="status" className="text-xs text-amber-200">{training.errors.join(" · ")}</p>}</section>}
      {characterMode&&hasDivineFury(attrs,sourceRefs)&&<DivineFuryPicker choice={divineFuryType(attrs)} onChange={v=>setField("furia_divina_tipo",v)}/>}
      {Object.entries(attrs).filter(([key])=>!(characterMode&&key==="furia_divina_tipo")&&!(split&&["classe","sottoclasse","livello","livelli_classi","bonus_competenza","dadi_vita","regolamento","slot_incantesimi"].includes(key))).map(([key, val]) => {
        const isObjList = Array.isArray(val) && val.length > 0 && typeof val[0] === "object";
        const isStrList = Array.isArray(val) && !isObjList;
        const isLong = typeof val === "string" && val.length > 60;
        return (
          <div key={key}>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="font-label text-xs tracking-widest text-gold/80 uppercase">{attrLabel(key)}</Label>
              {allowCustomFields && (
                <button type="button" onClick={() => removeField(key)} className="text-muted-foreground hover:text-crimson transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {isObjList ? (
              <ObjectListEditor value={val} onChange={(v) => setField(key, v)} />
            ) : isStrList ? (
              <StringListEditor value={val} onChange={(v) => setField(key, v)} />
            ) : isLong ? (
              <Textarea data-testid={`attr-${key}`} value={val} onChange={(e) => setField(key, e.target.value)} className={`${inputCls} min-h-[70px]`} />
            ) : (
              <Input data-testid={`attr-${key}`} value={val ?? ""} onChange={(e) => setField(key, e.target.value)} className={inputCls} />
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
