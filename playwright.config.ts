import {defineConfig} from "@playwright/test";
export default defineConfig({
 testDir:"tests/e2e",
 use:{baseURL:"http://127.0.0.1:4199",channel:process.env.CI?undefined:"chrome"},
 webServer:{command:"node node_modules/serve/build/main.js out --no-clipboard --no-request-logging -l tcp://127.0.0.1:4199",url:"http://127.0.0.1:4199",timeout:60000}
});
