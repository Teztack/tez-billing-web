import { defineConfig } from "@teztack/standards-check/config";

/*
  Thresholds for every gate (`tez check`, CI); defaults are the company standard.
  Changing one needs an ADR under `deviations` (see docs/TESTING.md).
*/
export default defineConfig({
  template: "frontend-web",
  lighthouse: { paths: ["/", "/projects/p-acme-1"] },
});
