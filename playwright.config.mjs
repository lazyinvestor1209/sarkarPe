import { defineConfig } from '@playwright/test';
// Existing functional tests model a visitor who has already explicitly selected
// English. Clean first-visit contexts are exercised separately in locale.spec.
export default defineConfig({testDir:'tests/e2e',timeout:45000,workers:1,use:{baseURL:'http://127.0.0.1:4321',headless:true,storageState:{cookies:[],origins:[{origin:'http://127.0.0.1:4321',localStorage:[{name:'sarkarpe-language-v1',value:'en'}]}]}},webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4321',url:'http://127.0.0.1:4321',reuseExistingServer:false,timeout:30000},reporter:'list'});
