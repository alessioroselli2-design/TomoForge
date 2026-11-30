// Wait for real image pixels, not merely the complete flag (also true on error).
// Every listener is removed on success, failure and timeout.
export function waitForExportImage(image,{timeout=12000}={}){
 if(!image)return Promise.resolve(false);
 const ready=()=>Boolean(image.complete&&image.naturalWidth>0&&image.naturalHeight>0);
 if(image.complete)return Promise.resolve(ready());
 return new Promise(resolve=>{
  let timer;
  const finish=ok=>{
   clearTimeout(timer);
   image.removeEventListener?.("load",loaded);
   image.removeEventListener?.("error",failed);
   resolve(ok);
  };
  const loaded=()=>finish(ready());
  const failed=()=>finish(false);
  image.addEventListener("load",loaded);
  image.addEventListener("error",failed);
  timer=setTimeout(failed,timeout);
  if(image.loading==="lazy")image.loading="eager";
  if(image.complete)finish(ready());
 });
}

export async function loadExportArtwork(url,{ImageClass=Image,timeout=15000}={}){
 if(!url)throw new Error("URL artwork non disponibile");
 const image=new ImageClass();
 image.crossOrigin="anonymous";
 image.loading="eager";
 image.src=url;
 if(!await waitForExportImage(image,{timeout}))throw new Error("Artwork non caricato");
 // Safari may report the load event before all pixels are decoded.
 if(typeof image.decode==="function"){
  let timer;
  try{
   await Promise.race([image.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error("Timeout decodifica artwork")),timeout);})]);
  }finally{clearTimeout(timer);}
 }
 return image;
}
