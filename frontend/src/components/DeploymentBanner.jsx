import React from "react";
import { deploymentEnvironment } from "@/lib/deploymentEnvironment";

export default function DeploymentBanner() {
  const hostname = typeof window === "undefined" ? "" : window.location.hostname;
  const environment = deploymentEnvironment(hostname);
  const label = environment === "preview" ? "ANTEPRIMA · TOMOFORGE · FORMA SELVATICA DA MANUALE"
    : environment === "production" ? "PRODUZIONE · APP UFFICIALE" : "AMBIENTE NON RICONOSCIUTO";
  return <div className="tf-environment-banner" data-testid="preview-build"
    data-environment={environment} aria-label={label} title={hostname}>{label}</div>;
}





