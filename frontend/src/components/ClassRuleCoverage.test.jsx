import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import ClassRuleCoverage from './ClassRuleCoverage';
import {classRuleCoverage} from '@/lib/classRuleCoverage';
global.IS_REACT_ACT_ENVIRONMENT=true;
jest.mock('@/lib/classRuleCoverage',()=>({classRuleCoverage:jest.fn(()=>[{id:'druid',name:'Druido',level:2,available:true,subAvailable:true,entries:[{status:'linked',label:'Carta Celeste',level:2}]}])}));
test('closed coverage does not recompute during ordinary sheet updates; opening shows real current audit',async()=>{
 classRuleCoverage.mockImplementation(()=>[{id:'druid',name:'Druido',level:2,available:true,subAvailable:true,entries:[{status:'linked',label:'Carta Celeste',level:2}]}]);
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host),catalog={},refs=[];
 try{await act(async()=>root.render(<ClassRuleCoverage attrs={{livello:2}} catalog={catalog} refs={refs}/>));expect(classRuleCoverage).not.toHaveBeenCalled();await act(async()=>root.render(<ClassRuleCoverage attrs={{livello:3}} catalog={catalog} refs={refs}/>));expect(classRuleCoverage).not.toHaveBeenCalled();const d=host.querySelector('details');await act(async()=>{d.open=true;d.dispatchEvent(new Event('toggle',{bubbles:true}));});expect(classRuleCoverage).toHaveBeenLastCalledWith({livello:3},catalog,refs);expect(host.textContent).toContain('Carta Celeste');await act(async()=>{d.open=false;d.dispatchEvent(new Event('toggle',{bubbles:true}));});classRuleCoverage.mockClear();await act(async()=>root.render(<ClassRuleCoverage attrs={{livello:4}} catalog={catalog} refs={refs}/>));expect(classRuleCoverage).not.toHaveBeenCalled();}finally{await act(async()=>root.unmount());host.remove();}
});
