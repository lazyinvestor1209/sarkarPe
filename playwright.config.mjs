import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'tests/e2e',timeout:45000,workers:1,use:{baseURL:'http://127.0.0.1:4321',headless:true},webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4321',url:'http://127.0.0.1:4321',reuseExistingServer:false,timeout:30000},reporter:'list'});
