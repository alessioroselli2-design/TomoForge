import React from "react";
import {api} from "./api";
export default function useClassPlayCatalog(edition,enabled=true,demo=false,artificer=false,summons=false,companions=false){
 const [state,setState]=React.useState({edition:null,data:null,status:"idle"}),[retry,setRetry]=React.useState(0);
 React.useEffect(()=>{
  if(!enabled)return;
  const controller=new AbortController();
  setState({edition,data:null,status:"loading"});
  api.get("/library/class-play-catalog",{params:{edition,demo,...(artificer?{artificer:true}:{}),...(summons?{summons:true}:{}),...(companions?{companions:true}:{})},signal:controller.signal,timeout:20000}).then(({data})=>{
   if(!controller.signal.aborted)setState({edition,data,status:data?.edition===edition?"ready":"error"});
  }).catch(()=>{if(!controller.signal.aborted)setState({edition,data:null,status:"error"});});
  return()=>controller.abort();
 },[edition,enabled,retry,demo,artificer,summons,companions]);
 return {...(enabled&&state.edition===edition?state:{data:null,status:"idle"}),retry:()=>setRetry(n=>n+1)};
}
