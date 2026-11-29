// Use the actual origin, never the page title, query string or session state.
export function deploymentEnvironment(hostname) {
  const host = String(hostname || "").toLowerCase();
  if (host === "tomo-forge.vercel.app") return "production";
  if (/^tomo-forge-[a-z0-9-]+-alessio-roselli-s-projects\.vercel\.app$/.test(host)) return "preview";
  return "unknown";
}
