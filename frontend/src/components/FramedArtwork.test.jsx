import React from "react";
import {createRoot} from "react-dom/client";
import {act} from "react";
import {FramedArtwork} from "./FramedArtwork";
import {ArtworkFramingControls} from "./ArtworkFramingControls";
import {defaultArtworkFraming} from "@/lib/artworkFraming";

test("gallery portrait fills the card at an upper focus, wide originals stay centered, manual framing remains available",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);
 const root=createRoot(node);
 const saved=global.IS_REACT_ACT_ENVIRONMENT;global.IS_REACT_ACT_ENVIRONMENT=true;
 const canvas=jest.spyOn(HTMLCanvasElement.prototype,"getContext").mockReturnValue(null);
 const render=async(src,appearance)=>act(async()=>root.render(<FramedArtwork card={{type:"class",appearance}} src={src}/>));
 const load=async(w,h)=>{
  const image=node.querySelector("img");
  Object.defineProperties(image,{naturalWidth:{configurable:true,value:w},naturalHeight:{configurable:true,value:h}});
  await act(async()=>image.dispatchEvent(new Event("load")));
  return image;
 };
 try{
  await render("/gallery/portrait.jpg",defaultArtworkFraming);
  expect(node.querySelector("img").style.objectFit).toBe("cover");
  const image=await load(600,900);
  expect(image.style.objectFit).toBe("cover");
  expect(image.style.objectPosition).toBe("50% 8%");
  expect(node.querySelectorAll("img")).toHaveLength(1);
  expect(node.querySelector("[data-artwork-fill]")).toBeNull();
  await render("/gallery/portrait.jpg",{artwork_mode:"auto",artwork_zoom:130});
  expect(parseFloat(image.style.width)).toBeCloseTo(130);
  expect(parseFloat(image.style.top)).toBeLessThan(0);
  expect(node.querySelector("[data-artwork-fill]")).toBeNull();
  await render("/gallery/portrait.jpg",defaultArtworkFraming);
  expect(image.style.objectFit).toBe("cover");
  expect(image.style.objectPosition).toBe("50% 8%");
  await render("/gallery/portrait.jpg",{artwork_mode:"manual",artwork_zoom:0});
  expect(node.querySelector("[data-artwork-fill]")).not.toBeNull();
  expect(parseFloat(image.style.width)).toBeLessThan(100);
  await render("/gallery/wide.jpg",defaultArtworkFraming);
  expect(node.querySelector("img").style.objectFit).toBe("cover");
  expect(node.querySelector("[data-artwork-fill]")).toBeNull();
  const wide=await load(2100,900);
  expect(wide.style.objectPosition).toBe("50% 50%");
  await render("/gallery/wide.jpg",{artwork_mode:"manual",artwork_zoom:100});
  expect(node.querySelector("img").style.objectFit).toBe("cover");
  expect(node.querySelector("img").style.objectPosition).toBe("50% 50%");
  expect(node.querySelector("[data-artwork-fill]")).toBeNull();
 }finally{await act(async()=>root.unmount());node.remove();canvas.mockRestore();global.IS_REACT_ACT_ENVIRONMENT=saved;}
});

test("manual corrections explicitly persist their mode and can reset to automatic",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);
 const root=createRoot(node);
 const saved=global.IS_REACT_ACT_ENVIRONMENT;global.IS_REACT_ACT_ENVIRONMENT=true;
 const onChange=jest.fn();
 try{
  await act(async()=>root.render(<ArtworkFramingControls card={{}} onChange={onChange}/>));
  const buttons=()=>Array.from(node.querySelectorAll("button"));
  expect(buttons()[0].disabled).toBe(true);
  const slider=()=>node.querySelector('[data-testid="artwork_zoom"]');
  expect(slider().min).toBe("100");
  expect(slider().max).toBe("150");
  expect(slider().value).toBe("100");
  await act(async()=>root.render(<ArtworkFramingControls card={{appearance:{artwork_mode:"auto",artwork_zoom:125}}} onChange={onChange}/>));
  expect(slider().value).toBe("125");
  expect(buttons()[0].disabled).toBe(false);
  await act(async()=>buttons()[0].click());
  expect(onChange).toHaveBeenLastCalledWith(defaultArtworkFraming);
  await act(async()=>root.render(<ArtworkFramingControls card={{}} onChange={onChange}/>));
  await act(async()=>buttons()[2].click());
  expect(onChange).toHaveBeenLastCalledWith({artwork_mode:"manual",artwork_zoom:100,artwork_x:50,artwork_y:50});
  await act(async()=>root.render(<ArtworkFramingControls card={{appearance:{artwork_mode:"manual"}}} onChange={onChange}/>));
  await act(async()=>buttons()[0].click());
  expect(onChange).toHaveBeenLastCalledWith(defaultArtworkFraming);
  await act(async()=>root.render(<ArtworkFramingControls card={{appearance:{artwork_mode:"manual",artwork_zoom:0}}} onChange={onChange}/>));
  expect(slider()).toBeNull();
  expect(buttons()[1].disabled).toBe(true);
  await act(async()=>buttons()[2].click());
  expect(onChange).toHaveBeenLastCalledWith({artwork_mode:"manual",artwork_zoom:100,artwork_x:50,artwork_y:50});
 }finally{await act(async()=>root.unmount());node.remove();global.IS_REACT_ACT_ENVIRONMENT=saved;}
});

test("the open controls show the same crop and keep touch gestures synchronized with exact sliders",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);
 const root=createRoot(node);
 const saved=global.IS_REACT_ACT_ENVIRONMENT;global.IS_REACT_ACT_ENVIRONMENT=true;
 const canvas=jest.spyOn(HTMLCanvasElement.prototype,"getContext").mockReturnValue(null);
 const changes=jest.fn();
 function Harness(){
  const [appearance,setAppearance]=React.useState(defaultArtworkFraming);
  return <ArtworkFramingControls card={{type:"class",artwork_path:"gallery/portrait.jpg",appearance}} onChange={patch=>{changes(patch);setAppearance(previous=>({...previous,...patch}));}}/>;
 }
 const slider=id=>node.querySelector('[data-testid="'+id+'"]');
 const pointer=async(target,name,id,x,y)=>act(async()=>{
  const event=new Event(name,{bubbles:true,cancelable:true});
  Object.defineProperties(event,{pointerId:{value:id},clientX:{value:x},clientY:{value:y},button:{value:0},pointerType:{value:"touch"}});
  target.dispatchEvent(event);
 });
 try{
  await act(async()=>root.render(<Harness/>));
  expect(node.querySelector("img")).toBeNull();
  const details=node.querySelector("details");
  await act(async()=>{details.open=true;details.dispatchEvent(new Event("toggle"));});
  const preview=slider("artwork-gesture-preview");
  expect(preview).not.toBeNull();
  const image=preview.querySelector("img");
  Object.defineProperties(image,{naturalWidth:{configurable:true,value:600},naturalHeight:{configurable:true,value:900}});
  await act(async()=>image.dispatchEvent(new Event("load")));
  preview.getBoundingClientRect=()=>({left:0,top:0,width:400,height:180});
  expect(image.style.objectPosition).toBe("50% 8%");
  await pointer(preview,"pointerdown",1,150,90);
  await pointer(preview,"pointerup",1,150,90);
  expect(changes).not.toHaveBeenCalled();
  await pointer(preview,"pointerdown",1,150,90);
  await pointer(preview,"pointermove",1,150,60);
  expect(slider("artwork_y").value).toBe("15");
  expect(slider("artwork_zoom").value).toBe("100");
  await pointer(preview,"pointermove",1,150,90);
  expect(slider("artwork_y").value).toBe("8");
  await pointer(preview,"pointerdown",2,250,90);
  await pointer(preview,"pointermove",2,280,90);
  expect(slider("artwork_zoom").value).toBe("130");
  expect(slider("artwork_zoom").step).toBe("1");
  expect(slider("artwork_x").step).toBe("1");
  expect(slider("artwork_y").step).toBe("1");
  await pointer(preview,"pointerup",2,280,90);
  await pointer(preview,"pointermove",1,150,70);
  expect(slider("artwork_zoom").value).toBe("130");
  await pointer(preview,"pointerup",1,150,70);
  expect(image.style.width).toBe("130%");
  expect(preview.querySelector("[data-artwork-fill]")).toBeNull();
  const prior=changes.mock.calls.length;
  await act(async()=>node.querySelectorAll("button")[1].click());
  await pointer(preview,"pointerdown",1,150,90);
  await pointer(preview,"pointermove",1,150,60);
  await pointer(preview,"pointerup",1,150,60);
  expect(changes).toHaveBeenCalledTimes(prior+1);
  expect(slider("artwork_zoom")).toBeNull();
 }finally{await act(async()=>root.unmount());node.remove();canvas.mockRestore();global.IS_REACT_ACT_ENVIRONMENT=saved;}
});
