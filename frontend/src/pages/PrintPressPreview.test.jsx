import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import jsPDF from 'jspdf';
import {addCharacterSheetPdfPages,createCardPng,createCardBackPng} from '@/lib/cardExport';
import PrintPressPreview from './PrintPressPreview';

global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('@/components/TradingCard',()=>({CardFront:()=>null}));
jest.mock('@/lib/frameColorProof',()=>({getMetalProofLayers:jest.fn().mockResolvedValue(null)}));
jest.mock('@/lib/cardExport',()=>({
 addCharacterSheetPdfPages:jest.fn().mockResolvedValue([]),
 addSingleCardA4PdfPages:jest.fn(),
 createCardPng:jest.fn(),createCardBackPng:jest.fn(),
}));
jest.mock('jspdf',()=>jest.fn());

it('offers a disposable multiclass proof and full A4 sheet without creating a saved card',async()=>{
 const canvas={width:1020,height:1428,toDataURL:()=> 'data:image/png;base64,AA=='};
 createCardPng.mockResolvedValue(canvas);createCardBackPng.mockResolvedValue(canvas);
 const save=jest.fn();jsPDF.mockImplementation(()=>({save}));
 const container=document.createElement('div');document.body.appendChild(container);
 const root=createRoot(container);
 try{
  await act(async()=>root.render(<PrintPressPreview/>));
  const select=container.querySelector('select');
  const option=Array.from(select.options).find(row=>row.text==='Collaudo Multiclasse');
  expect(option).toBeDefined();
  await act(async()=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));});
  const button=Array.from(container.querySelectorAll('button')).find(row=>row.textContent==='SCARICA SCHEDA PERSONAGGIO A4');
  expect(button.disabled).toBe(false);
  await act(async()=>button.click());
  expect(addCharacterSheetPdfPages).toHaveBeenCalledWith(expect.anything(),expect.objectContaining({type:'character',attributes:expect.objectContaining({livello:6,livelli_classi:[{classe:'Ladro',livello:3,sottoclasse:'Furfante'},{classe:'Guerriero',livello:3,sottoclasse:'Campione'}]})}));
  expect(save).toHaveBeenCalledWith('tomeforge-prova-scheda-personaggio.pdf');
  expect(container.textContent).toContain('Nessun dato salvato');
 }finally{await act(async()=>root.unmount());container.remove();}
});
