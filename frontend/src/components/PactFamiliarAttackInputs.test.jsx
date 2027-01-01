import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import PactFamiliarAttackInputs from './PactFamiliarAttackInputs';
global.IS_REACT_ACT_ENVIRONMENT=true;
const attrs={classe:'Warlock',livello:3,regolamento:'2014',car:16,suppliche_conosciute:[],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{'warlock-pact':['chain']},short:false,long:false}};
test('changing the target poison save preserves the already-entered physical attack dice',async()=>{
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);
 function Fixture(){const [v,set]=React.useState({});return <PactFamiliarAttackInputs attrs={attrs} refs={[]} form='Imp' value={v} onChange={set}/>;}
 const label=title=>[...container.querySelectorAll('label')].find(x=>x.textContent.trim().startsWith(title))?.querySelector('input');
 const fill=async(title,n)=>{const e=label(title);expect(e).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,n);e.dispatchEvent(new Event('input',{bubbles:true}));});};
 try{await act(async()=>root.render(<Fixture/>));await fill('Distanza dal famiglio','1.5');await fill('CA effettiva','18');await fill('d20 effettivo','20');await fill('Danno d4 1','2');await fill('Danno d4 2','4');await fill('TS Costituzione','11');expect(label('Danno d4 1').value).toBe('2');expect(label('Danno d4 2').value).toBe('4');await fill('Veleno d6 1','3');await fill('Veleno d6 2','4');await fill('Veleno d6 3','4');expect(container.querySelector('[data-testid="pact-familiar-attack-result"]').textContent).toContain('9 danni perforante · 5 veleno');await fill('TS Costituzione','10');expect(label('Danno d4 1').value).toBe('2');expect(label('Danno d4 2').value).toBe('4');expect(label('Veleno d6 1').value).toBe('');}finally{await act(async()=>root.unmount());container.remove();}
});
