import { deploymentEnvironment } from "./deploymentEnvironment";

test("identifies actual preview and production hosts without guessing", () => {
  expect(deploymentEnvironment("tomo-forge.vercel.app")).toBe("production");
  expect(deploymentEnvironment("tomo-forge-q4l1kryc4-alessio-roselli-s-projects.vercel.app")).toBe("preview");
  expect(deploymentEnvironment("tomo-forge-git-fix-mobile-sta-8dbe8e-alessio-roselli-s-projects.vercel.app")).toBe("preview");
  expect(deploymentEnvironment("tomo-forge.vercel.app.example.com")).toBe("unknown");
  expect(deploymentEnvironment("localhost")).toBe("unknown");
});
