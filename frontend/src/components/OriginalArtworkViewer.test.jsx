import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react";
import { OriginalArtworkViewer } from "./OriginalArtworkViewer";
jest.mock("@/lib/api",()=>({artworkUrl:path=>"/mock/"+path}));
jest.mock("@/components/ui/dialog",()=>({
 Dialog:({children})=><div>{children}</div>,
 DialogTrigger:({children})=>children,
 DialogContent:({children})=><div>{children}</div>,
 DialogHeader:({children})=><div>{children}</div>,
 DialogTitle:({children})=><div>{children}</div>,
 DialogDescription:({children})=><div>{children}</div>,
}));
test("shows an original-artwork action only for existing saved artwork",async()=>{
 const node=document.createElement("div");document.body.appendChild(node);
 const root=createRoot(node);
 const previous=global.IS_REACT_ACT_ENVIRONMENT;global.IS_REACT_ACT_ENVIRONMENT=true;
 try{
  await act(async()=>root.render(<OriginalArtworkViewer card={{name:"Barbaro"}}/>));
  expect(node.querySelector('[data-testid="view-original-artwork"]')).toBeNull();
  await act(async()=>root.render(<OriginalArtworkViewer card={{name:"Barbaro",artwork_path:"artwork/barbaro.png"}}/>));
  expect(node.querySelector('[data-testid="view-original-artwork"]').textContent).toContain("MOSTRA ARTWORK ORIGINALE");
  expect(node.querySelector('[data-testid="original-artwork-image"]')).toBeNull();
 }finally{await act(async()=>root.unmount());node.remove();global.IS_REACT_ACT_ENVIRONMENT=previous;}
});
