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
