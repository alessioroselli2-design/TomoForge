import {gameClassContexts} from './classFeatures';
import {hasFightingStyle} from './fightingStyles';
import {spellTrainingOptions} from './spellTrainingFeats';
import {normalizeRuleName as norm} from './transformationState';
// Tasha IT, owner physical p.61 (Paladin) and p.65 (Ranger): two
// class cantrips from cleric/druid list; one replacement at each class level.
const configs={ranger:{style:'druidic-warrior',list:'druid',label:'Guerriero Druidico'},paladin:{style:'blessed-warrior',list:'cleric',label:'Guerriero Benedetto'}};
const key=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const text=v=>typeof v==='string'&&v.trim().length>0&&v.length<=200;
const levelOf=r=>/^trucchetto$/i.test(String(r?.attributes?.livello))?0:Number(String(r?.attributes?.livello??'').match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/i)?.[1]??NaN);
export function styleCantripState(a){
 const s=a.trucchetti_stile_gioco;
 if(s==null)return {version:1,ranger:[],paladin:[]};
 if(s.version!==1||!['ranger','paladin'].every(c=>Array.isArray(s[c])&&(s[c].length===0||s[c].length===2)&&new Set(s[c].map(r=>key(r?.name))).size===s[c].length&&s[c].every(r=>text(r.id)&&text(r.name)&&r.level===0)))throw Error('Registro trucchetti dello stile non riconosciuto.');
 return s;
}
export function styleCantripInfo(a,catalog,refs=[]){
 const s=styleCantripState(a);
 return gameClassContexts(a,refs).filter(c=>c.edition==='2014'&&configs[c.id]&&c.level>=2&&hasFightingStyle(a,configs[c.id].style,refs)).map(c=>{
  const choices=spellTrainingOptions(catalog,configs[c.id].list,0),selected=s[c.id];
  return {id:c.id,name:c.name,level:c.level,label:configs[c.id].label,style:configs[c.id].style,choices,selected,verified:selected.every(r=>choices.some(q=>q.id===r.id&&key(q.name)===key(r.name)))};
 });
}
export function learnStyleCantrips(a,catalog,classId,ids,refs=[]){
 const p=styleCantripInfo(a,catalog,refs).find(r=>r.id===classId);
 if(!p||p.selected.length||!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||!ids.every(id=>p.choices.some(r=>r.id===id)))throw Error('Scegli due trucchetti distinti dalla lista verificata dello stile di combattimento.');
 return {trucchetti_stile_gioco:{...styleCantripState(a),[classId]:ids.map(id=>({id,name:p.choices.find(r=>r.id===id).name,level:0}))}};
}
export function styleCantripKnown(a,card,options={}){
 if(levelOf(card)!==0||a.trucchetti_stile_gioco==null||options.catalog?.edition!=='2014')return [];
 let state;try{state=styleCantripState(a);}catch{return [];}
 const possible=['ranger','paladin'].filter(c=>state[c].some(r=>key(r.name)===key(card?.name)));
 return possible.filter(c=>gameClassContexts(a,options.sourceRefs).some(r=>r.id===c&&r.edition==='2014'&&r.level>=2)&&hasFightingStyle(a,configs[c].style,options.sourceRefs)&&state[c].every(r=>spellTrainingOptions(options.catalog,configs[c].list,0).some(q=>q.id===r.id&&key(q.name)===key(r.name))));
}
export function styleCantripReplacementOptions(a,catalog,className,nextLevel,refs=[]){
 const p=styleCantripInfo(a,catalog,refs).find(r=>r.name===className&&r.level+1===Number(nextLevel)&&r.selected.length===2&&r.verified);
 return p?{id:p.id,label:p.label,from:p.selected,to:p.choices.filter(r=>!p.selected.some(q=>key(q.name)===key(r.name)))}:null;
}
export function replaceStyleCantripAtLevel(a,next,catalog,className,nextLevel,choice={},refs=[]){
 if(!choice?.from&&!choice?.to)return {};
 const p=styleCantripReplacementOptions(a,catalog,className,nextLevel,refs);
 if(!p||!hasFightingStyle(next,configs[p.id].style,refs)||!gameClassContexts(next,refs).some(c=>c.id===p.id&&c.level===Number(nextLevel)))throw Error('Puoi sostituire un trucchetto dello stile solo aumentando il livello della classe che lo ha appreso.');
 const from=p.from.find(r=>r.id===choice.from),to=p.to.find(r=>r.id===choice.to);
 if(!from||!to)throw Error('Scegli uno dei due trucchetti dello stile e un nuovo trucchetto verificato.');
 return {trucchetti_stile_gioco:{...styleCantripState(next),[p.id]:p.from.map(r=>r.id===from.id?{id:to.id,name:to.name,level:0}:r)}};
}
export function removeStyleCantrips(a,style){
 const id=Object.keys(configs).find(k=>configs[k].style===style);
 if(!id||a.trucchetti_stile_gioco==null)return {};
 return {trucchetti_stile_gioco:{...styleCantripState(a),[id]:[]}};
}
