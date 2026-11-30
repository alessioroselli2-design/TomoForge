import React from "react";
export const completeSpellExcerpt=(source,fits)=>{
 const text=String(source||"").trim();
 if(!text)return "";
 if(fits(text)&&!text.endsWith("…"))return text;
 const endings=[...text.matchAll(/[.!?](?=\s|$)/g)].map(m=>m.index+1);
 return endings.map(end=>text.slice(0,end)).filter(candidate=>fits(candidate)).at(-1)||"";
};
export function SpellNarrativeText({value,full}){
 const ref=React.useRef(null);
 const [printed,setPrinted]=React.useState(value);
 React.useLayoutEffect(()=>{
  const node=ref.current,box=node?.parentElement;if(!box)return;
  let active=true;
  const update=()=>{
   if(!active)return;
   if(!box.clientWidth||!box.clientHeight){setPrinted(value);return;}
   const style=getComputedStyle(node);
   const probe=document.createElement("div");
   Object.assign(probe.style,{position:"fixed",visibility:"hidden",pointerEvents:"none",left:"-9999px",width:box.clientWidth+"px",fontFamily:style.fontFamily,fontSize:style.fontSize,fontWeight:style.fontWeight,lineHeight:style.lineHeight,overflowWrap:"break-word"});
   document.body.appendChild(probe);
   try{setPrinted(completeSpellExcerpt(value,text=>{probe.textContent=text;return probe.scrollHeight<=box.clientHeight+1;}));}finally{probe.remove();}
  };
  update();const observer=typeof ResizeObserver==="function"?new ResizeObserver(update):null;
  observer?.observe(box);document.fonts?.ready?.then(update);
  return()=>{active=false;observer?.disconnect();};
 },[value]);
 return <p ref={ref} data-qr-full={full}>{printed}</p>;
}
