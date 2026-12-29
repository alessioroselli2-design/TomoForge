import {buildSpellCardView, compactSpellUpcast, SPELL_SCHOOLS, spellSchoolAsset} from './spellCardView';
import {readFileSync} from 'fs';
import {resolve} from 'path';

describe('new independent Incantesimo master — source-data presentation',()=>{
  it('maps eight recreated circular school medals at the normalized 640px size',()=>{
    expect(SPELL_SCHOOLS).toHaveLength(8);
    SPELL_SCHOOLS.forEach((name,i)=>{
      const path=spellSchoolAsset(name);
      expect(path).toBe(`/emblemi/scuole-hd/scl-${String(i+1).padStart(2,'0')}-${name.toLowerCase()}-hd.png`);
      const file=readFileSync(resolve(__dirname,`../../public${path}`));
      expect(file.subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a');
      // PNG ottimizzati: i byte non sono una misura della risoluzione.
      // Tela quadrata 640x640 già normalizzata nella PR #704.
      expect(file.readUInt32BE(16)).toBe(640);
      expect(file.readUInt32BE(20)).toBe(640);
    });
  });
  it('uses Invocazione for fireball, school-only subtitle, damage and a half-save',()=>{
    const view=buildSpellCardView({type:'spell',name:'Palla di Fuoco',attributes:{
      scuola:'Invocazione',livello:3,tempo_lancio:'1 azione',gittata:'45 m',durata:'Istantanea',
      componenti:'V, S, M',tiro_salvezza:'Destrezza',esito_ts:'metà',
      area_effetto:'Sfera, raggio 6 m',tipo_danno:'Fuoco',danno:'8d6',aumento_livello:'+1d6'}});
    expect(view.subtitle).toBe('Incantesimo di Invocazione');
    expect(view.schoolAsset).toContain('scl-06-invocazione-hd.png');
    expect(view.level).toBe('3');
    expect(view.basics.map(x=>x.value)).toEqual(['1 azione','45 m','Istantanea','V, S, M']);
    expect(view.combat[0].value).toBe('TS Des · metà');
    expect(view.damageFormula).toBe('8d6');
    expect(view.dieAsset).toBe('/card-art/spell-dice/d6-blank-v31.webp');
    expect(view.footTitle).toBe('Aumento di livello');
  });
  it('marks concentration while leaving non-damaging spells without a damage die',()=>{
    const view=buildSpellCardView({type:'spell',name:'Benedizione',attributes:{
      scuola:'Ammaliamento',livello:'1',concentrazione:true,durata:'1 minuto',bersagli:'3 creature'}});
    expect(view.basics[2].value).toBe('Conc. 1 minuto');
    expect(view.damageFormula).toBe('');
    expect(view.dieAsset).toBe('');
    expect(view.combat[0].value).toBe('—');
  });
  it('represents the explicit no-effect-on-success saving throw and cantrip level',()=>{
    const view=buildSpellCardView({type:'spell',name:'Prova',attributes:{
      scuola:'Enchantment',livello:'0',tiro_salvezza:'Saggezza',esito_ts:'nega'}});
    expect(view.school).toBe('Ammaliamento');
    expect(view.combat[0].value).toBe('TS Sag · nega');
    expect(view.levelLabel).toBe('TRUC.');
  });
  it('keeps every stat absent when missing instead of assigning fictitious rules',()=>{
    const v=buildSpellCardView({type:'spell',name:'Senza dati'});
    expect(v.basics.every(x=>x.value==='—')).toBe(true);
    expect(v.combat.every(x=>x.value==='—')).toBe(true);
    expect(v.footTitle).toBe('');
    expect(v.schoolAsset).toBe('');
  });
  it('retains the complete spell master without the Class fixed headings',()=>{
    const file=readFileSync(resolve(__dirname,'../../public/card-art/master-incantesimo-5x7-v1.webp'));
    expect(file.subarray(0,4).toString()).toBe('RIFF');
    expect(file.subarray(8,12).toString()).toBe('WEBP');
    expect(file.byteLength).toBeGreaterThan(100000);
  });
});
// New character-context rule: no generic spell ever invents a fixed CD.
describe('spell DC and quick effect without changes to approved Class renderer',()=>{
 it('never invents a default save DC for a generic spell',()=>{
   const v=buildSpellCardView({type:'spell',attributes:{tiro_salvezza:'Saggezza',esito_ts:'nega'}});
   expect(v.spellDC).toBeNull();
   expect(v.combat[0].value).toBe('TS Sag · nega');
 });
 it('calculates DC only when a character context is supplied',()=>{
   const card={type:'spell',attributes:{tiro_salvezza:'Saggezza',esito_ts:'nega',effetto_rapido:'Paralizzato se fallisce'}};
   const v=buildSpellCardView(card,{bonusCompetenza:3,modificatoreIncantatore:4});
   expect(v.spellDC).toBe(15);
   expect(v.combat[0].value).toBe('TS Sag CD 15 · nega');
   expect(v.quickEffect).toBe('Paralizzato se fallisce');
   expect(buildSpellCardView(card,{bonusCompetenza:4,modificatoreIncantatore:5}).spellDC).toBe(17);
 });
 it('preserves non-damaging quick effects without displaying damage dice',()=>{
   const v=buildSpellCardView({type:'spell',name:'Scudo',attributes:{effetto_rapido:'+5 CA fino al prossimo turno'}});
   expect(v.quickEffect).toContain('+5 CA');
   expect(v.dieAsset).toBe('');
   expect(v.damageFormula).toBe('');
 });
 it('keeps the approved Class emblem geometry while optically matching school artwork',()=>{
   const css=readFileSync(resolve(__dirname,'../components/SpellCardFront.css'),'utf8');
   expect(css).toContain('left:3.05%;top:.992857%;width:25.5%');
   expect(css).toContain('padding:0;box-sizing:border-box');
   expect(css).toContain('filter:none;-webkit-filter:none');
   expect(css).not.toContain('padding:2.15%');
   expect(css).toContain('left:74.6%;top:3.95%;width:19.2%;height:12.3%');
   expect(css).toContain('font:700 clamp(22px,8cqw,30px)/1 Georgia,serif;');
   expect(css).toContain('transform:translateY(-2px)');
   expect(css).toContain('gap:4px;');
   expect(css).toContain('height:10.2%;grid-template-columns:repeat(4');
 });
});


describe('technical headers and visual effect of imported spells',()=>{
 it('extracts Palla di Fuoco from a real-style Italian source without altering it',()=>{
  const raw="Invocazione di 3° livello Tempo di Lancio: 1 azione Gittata: 45 metri Componenti: V, S, M (una piccola sfera di sterco di pipistrello e zolfo) Durata: Istantanea Una scia di luce parte dall'indice dell'incantatore e sfreccia fino a un punto a sua scelta entro gittata, dove detona con un profondo boato generando un'esplosione di fiamme. Ogni creatura situata entro una sfera del raggio di 6 metri centrata su quel punto deve effettuare un tiro salvezza su Destrezza. Una creatura subisce 8d6 danni da fuoco se fallisce il tiro salvezza, o la metà se lo supera. Ai Livelli Superiori: I danni aumentano di 1d6 per ogni slot sopra il 3°.";
  const v=buildSpellCardView({type:'spell',name:'Palla di Fuoco',description:raw,attributes:{scuola:'Invocazione',livello:'3'}});
  expect(v.fullDescription).toBe(raw);
  expect(v.description).toMatch(/^Una scia di luce/);
  expect(v.description).not.toMatch(/Tempo di Lancio|Gittata:|Componenti:|8d6|Ai Livelli Superiori/i);
  expect(v.basics.map(x=>x.value)).toEqual(['1 azione','45 metri','Istantanea','V, S, M']);
  expect(v.combat[0].value).toBe('TS Des · metà');
  expect(v.combat[1].value).toBe('Sfera, raggio 6 m');
  expect(v.combat[2].value).toBe('Fuoco');
  expect(v.damageFormula).toBe('8d6');
  expect(v.footTitle).toBe('Aumento di livello');
  expect(v.footText).toContain('1d6');
  expect(v.spellDC).toBeNull();
 });
 it('finds upcasting in the original Italian OCR heading when present',()=>{
  const full="Una scia di luce colpisce il bersaglio. Al Livelli Superiori. I danni aumentano di 1d6 per ogni slot sopra il 3°.";
  const v=buildSpellCardView({type:'spell',name:'Palla di Fuoco',description:full,attributes:{livello:'3'}});
  expect(v.description).toBe('Una scia di luce colpisce il bersaglio.');
  expect(v.footTitle).toBe('Aumento di livello');
  expect(v.footText).toContain('1d6');
 });
 it('reads the derived full-text mechanic supplied by the private library',()=>{
  const v=buildSpellCardView({type:'spell',name:'Palla di Fuoco',
    description:"Una scia di luce colpisce il bersaglio.",
    attributes:{livello:'3',aumento_livello:"I danni aumentano di 1d6 per ogni livello dello slot oltre il 3°."}});
  expect(v.footTitle).toBe('Aumento di livello');
  expect(v.footText).toContain('oltre il 3°');
 });
 it('does not invent tactics or CD from the name',()=>{
  const v=buildSpellCardView({type:'spell',name:'Palla di Fuoco',description:'Una scia di luce.'});
  expect(v.combat.map(x=>x.value)).toEqual(['—','—','—']);
  expect(v.damageFormula).toBe('');
  expect(v.spellDC).toBeNull();
 });
 it('keeps source booleans and computes CD only in an explicit character preview',()=>{
  const c={type:'spell',attributes:{concentrazione:'sì',rituale:'sì',durata:'1 minuto',tiro_salvezza:'Saggezza'}};
  const v=buildSpellCardView(c,{bonusCompetenza:3,modificatoreIncantatore:4});
  expect(v.concentration).toBe(true);
  expect(v.ritual).toBe(true);
  expect(v.basics[2].value).toBe('Conc. 1 minuto');
  expect(v.combat[0].value).toContain('CD 15');
 });
 it('does not copy the long material description into the tiny component box',()=>{
  const v=buildSpellCardView({type:'spell',description:"Il mago crea una fiamma.",attributes:{componenti:"V, S, M (una piccola sfera di sterco di pipistrello e zolfo)"}});
  expect(v.basics[3].value).toBe('V, S, M');
 });
});

describe('compact upcasting and automatic ritual/concentration',()=>{
 it('fits the real Palla di Fuoco scaling into one short sentence',()=>{
  const source="Quando l’incantatore lancia questo incantesimo usando uno slot incantesimo di 4° livello o superiore, i danni aumentano di 1d6 per ogni slot di livello superiore al 3°.";
  expect(compactSpellUpcast(source)).toBe('+1d6 danni per livello dello slot oltre il 3°');
  const view=buildSpellCardView({type:'spell',attributes:{livello:'3',aumento_livello:source}});
  expect(view.footText).toBe('+1d6 danni per livello dello slot oltre il 3°');
  expect(view.footTextFull).toBe(source);
 });
 it('keeps a brief source-based fallback and hides the footer without a rule',()=>{
  expect(compactSpellUpcast('')).toBe('');
  expect(buildSpellCardView({type:'spell',attributes:{}}).footTitle).toBe('');
  expect(compactSpellUpcast('Quando usi uno slot più alto, puoi scegliere un bersaglio aggiuntivo.').length).toBeLessThanOrEqual(68);
 });
 it('automatically reads concentration from duration and ritual from the imported header',()=>{
  const ritual=buildSpellCardView({type:'spell',description:'Divinazione di 2° livello (rituale) Tempo di Lancio: 1 azione. La magia rivela segreti.',attributes:{durata:'Concentrazione, fino a 1 minuto',tempo_lancio:'1 azione'}});
  expect(ritual.ritual).toBe(true);
  expect(ritual.concentration).toBe(true);
  expect(ritual.basics[0].value).toBe('1 azione · Rit.');
  expect(ritual.basics[2].value).toBe('Conc. 1 minuto');
  const plain=buildSpellCardView({type:'spell',attributes:{tempo_lancio:'1 azione',durata:'Istantanea'}});
  expect(plain.ritual).toBe(false);
  expect(plain.concentration).toBe(false);
  expect(plain.basics[0].value).toBe('1 azione');
  expect(plain.basics[2].value).toBe('Istantanea');
 });
});

describe('spell timing and range well legibility',()=>{
 it('normalizes the imported bonus-action terminology without changing an ordinary action',()=>{
  const view=buildSpellCardView({attributes:{tempo_lancio:'1 azione aggiuntiva',gittata:'Incantatore'}});
  expect(view.basics[0].value).toBe('1 azione bonus');
  expect(view.basics[1].value).toBe('Incantatore');
  expect(buildSpellCardView({attributes:{tempo_lancio:'1 azione'}}).basics[0].value).toBe('1 azione');
 });
 it('keeps the range icon inset and the self-range word unbroken in the shared renderer',()=>{
  const css=readFileSync(resolve(__dirname,'../components/SpellCardFront.css'),'utf8');
  expect(css).toContain('.tf-spell-basic-grid .tf-spell-cell-gittata{padding-inline-start:2.4cqw');
  expect(css).toContain('white-space:nowrap;overflow-wrap:normal;word-break:normal');
  expect(css).toContain('font-size:1.95cqw');
 });
});

describe("completezza dei campi incantesimo",()=>{
 it("riconosce un attacco magico a distanza esplicito",()=>{
  const v=buildSpellCardView({description:"Effettua un attacco a distanza con incantesimo. Infligge 2d8 danni da fuoco."},{bonusCompetenza:3,modificatoreIncantatore:4});
  expect(v.combat[0].value).toBe("Att. Distanza magico +7");
  expect(v.damageFormula).toBe("2d8");
 });
 it("non presenta un dado aggiunto a una prova come dado dei danni",()=>{
  const v=buildSpellCardView({description:"Il bersaglio aggiunge 1d4 a una prova di caratteristica."});
  expect(v.damageFormula).toBe("");
  expect(v.description).toContain("1d4");
 });
 it("conserva la formula di cura esplicita e ignora un segnaposto nel campo",()=>{
  const v=buildSpellCardView({attributes:{danno:"—"},description:"Il bersaglio recupera 2d8 punti ferita."});
  expect(v.damageFormula).toBe("2d8");
 });
});
