import React from "react";
import {Link} from "react-router-dom";

export default class EditorErrorBoundary extends React.Component {
  state = {failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(error){
    // Record only the error class, never card text or session credentials.
    console.error("TomoForge interface failure:", this.props.section || "editor", error?.name || "Error");
  }
  componentDidUpdate(previous){
    if(this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({failed:false});
  }
  render(){
    if(!this.state.failed)return this.props.children;
    if(this.props.inline)return <div role="alert" className="border border-gold-deep/50 bg-card p-4 text-center">
      <p className="text-sm text-gold">Questa sezione non è disponibile. Puoi continuare a modificare la carta.</p>
      <button type="button" onClick={()=>this.setState({failed:false})} className="mt-3 border border-gold px-3 py-2 text-gold text-xs">RIPROVA</button>
    </div>;
    return <main role="alert" className="min-h-screen bg-obsidian flex flex-col gap-4 items-center justify-center px-6 text-center">
      <h1 className="font-heading text-gold text-xl">TomoForge ha incontrato un errore</h1>
      <p className="text-sm text-muted-foreground">Le carte già salvate non sono state modificate. Le modifiche non salvate potrebbero essere perse.</p>
      <button type="button" onClick={()=>window.location.reload()} className="border border-gold px-4 py-2 text-gold">RICARICA LA PAGINA</button>
      <Link to="/collezione" onClick={()=>this.setState({failed:false})} className="text-gold underline">Torna alla collezione</Link>
    </main>;
  }
}
