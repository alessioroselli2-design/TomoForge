import React from "react";
import {createRoot} from "react-dom/client";
import {act} from "react";
import {FramedArtwork} from "./FramedArtwork";
import {ArtworkFramingControls} from "./ArtworkFramingControls";
import {artworkPlacement,defaultArtworkFraming} from "@/lib/artworkFraming";
import {artworkWindowFor} from "@/lib/cardArtworkWindows";

test("gallery portrait is fitted in the card, updates for another original and keeps explicit manual cover",async()=>{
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
  expect(node.querySelector("img").style.objectFit).toBe("contain");
  const image=await load(600,900);
  const box=artworkWindowFor("class");
  const p=artworkPlacement(600,900,box.w*5,box.h*7,defaultArtworkFraming,box.points);
  expect(parseFloat(image.style.width)).toBeCloseTo(p.width/(box.w*5)*100);
  expect(parseFloat(image.style.height)).toBeCloseTo(p.height/(box.h*7)*100);
  expect(node.querySelectorAll("img")).toHaveLength(1);
  expect(node.querySelector("[data-artwork-fill]")).not.toBeNull();
  await render("/gallery/wide.jpg",defaultArtworkFraming);
  expect(node.querySelector("img").style.objectFit).toBe("contain");
  expect(node.querySelector("[data-artwork-fill]")).toBeNull();
  await load(2100,900);
  await render("/gallery/wide.jpg",{artwork_mode:"manual",artwork_zoom:100});
  expect(node.querySelector("img").style.objectFit).toBe("cover");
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
  await act(async()=>buttons()[2].click());
  expect(onChange).toHaveBeenLastCalledWith({artwork_mode:"manual",artwork_zoom:100,artwork_x:50,artwork_y:50});
  await act(async()=>root.render(<ArtworkFramingControls card={{appearance:{artwork_mode:"manual"}}} onChange={onChange}/>));
  await act(async()=>buttons()[0].click());
  expect(onChange).toHaveBeenLastCalledWith(defaultArtworkFraming);
 }finally{await act(async()=>root.unmount());node.remove();global.IS_REACT_ACT_ENVIRONMENT=saved;}
});
