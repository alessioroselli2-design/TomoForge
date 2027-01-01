import {rangerOption} from "@/lib/optionalRanger";
import React from 'react';
import {Button} from '@/components/ui/button';
import {rangerExploration,rangerEnemyTypes,rangerTerrains,chooseRangerEnemy,chooseRangerTerrain} from '@/lib/rangerExploration';
import {toast} from 'sonner';
const field='w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base';
export default function RangerExplorationPanel({attrs,refs,disabled,onChange}){
 const status=rangerExploration(attrs,refs);
 const [enemy,setEnemy]=React.useState(''),[race1,setRace1]=React.useState(''),[race2,setRace2]=React.useState(''),[language,setLanguage]=React.useState(''),[terrain,setTerrain]=React.useState('');
 if(!status.level)return null;
 const enemyLabel=key=>rangerEnemyTypes.find(([id])=>id===key)?.[1];
 const terrainLabel=key=>rangerTerrains.find(([id])=>id===key)?.[1];
 return <details className="space-y-2 border border-border p-2" data-testid="ranger-exploration"><summary className="text-gold">Nemico prescelto ed Esploratore nato</summary>
 {!status.valid?<p role="alert" className="text-amber-200">Scelte Ranger salvate non riconosciute: nessun bonus automatico applicato.</p>:<>
 {rangerOption(attrs,"foe",refs)?<p className="text-gold">Nemico Prescelto sostituito da Avversario Prescelto.</p>:<>
 <p>Nemici · {status.enemies.length}/{status.enemyLimit}</p>{status.enemies.map((e,i)=><p key={i} className="text-gold">{e.type==='humanoid'?e.races.join(' e '):enemyLabel(e.type)}{e.language?' · '+e.language:''}</p>)}
 {status.enemies.length<status.enemyLimit&&<><label className="block">Nemico da scegliere<select className={field} value={enemy} onChange={e=>{setEnemy(e.target.value);setRace1('');setRace2('');setLanguage('');}}><option value="">Scegli tipo</option>{rangerEnemyTypes.filter(([id])=>id==='humanoid'||!status.enemies.some(e=>e.type===id)).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>{enemy==='humanoid'&&<><label className="block">Prima razza umanoide<input className={field} maxLength={80} value={race1} onChange={e=>setRace1(e.target.value)}/></label><label className="block">Seconda razza umanoide<input className={field} maxLength={80} value={race2} onChange={e=>setRace2(e.target.value)}/></label></>}<label className="block">Lingua scelta parlata dai nemici (se presente)<input className={field} maxLength={80} value={language} onChange={e=>setLanguage(e.target.value)}/></label><Button type="button" className="w-full" disabled={disabled||!enemy||enemy==='humanoid'&&(!race1.trim()||!race2.trim())} onClick={()=>{try{onChange(chooseRangerEnemy(attrs,{type:enemy,race1,race2,language},refs));setEnemy('');setRace1('');setRace2('');setLanguage('');}catch(e){toast.error(e.message);}}}>SCEGLI NEMICO</Button></>}</>}
 {status.deft?<p className="text-gold">Esploratore Nato sostituito da Esploratore Esperto.</p>:<>
 <p>Terreni · {status.terrains.length}/{status.terrainLimit}</p>{status.terrains.length>0&&<p className="text-gold">{status.terrains.map(terrainLabel).join(' · ')}</p>}
 {status.terrains.length<status.terrainLimit&&<><label className="block">Terreno da scegliere<select className={field} value={terrain} onChange={e=>setTerrain(e.target.value)}><option value="">Scegli terreno</option>{rangerTerrains.filter(([id])=>!status.terrains.includes(id)).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><Button type="button" className="w-full" disabled={disabled||!terrain} onClick={()=>{try{onChange(chooseRangerTerrain(attrs,terrain,refs));setTerrain('');}catch(e){toast.error(e.message);}}}>SCEGLI TERRENO</Button></>}
 <p className="text-xs">Durante viaggi di almeno un’ora nei terreni scelti, il gruppo ignora il rallentamento da terreno difficile, non si perde per cause non magiche e il Ranger rimane attento; da solo può essere furtivo alla normale andatura. Foraggiamento raddoppiato e dettagli delle tracce vengono stabiliti al tavolo.</p></>}
 </>}</details>;
}
