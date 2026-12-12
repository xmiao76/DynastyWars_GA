import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './test/red-cliffs',
  testMatch: '**/*.browser.ts',
  workers: 1,
  timeout: 35_000,
  reporter: 'list',
  outputDir: 'artifacts/red-cliffs/browser',
  webServer: [
    { command:'npm run red-cliffs:dev -- --port 5177', url:'http://localhost:5177', reuseExistingServer:false },
    { command:'npm run red-cliffs:build && npm run red-cliffs:preview', url:'http://localhost:4321', reuseExistingServer:false },
  ],
  use: { screenshot:'only-on-failure', video:'retain-on-failure', viewport:{width:1280,height:800} },
  projects: [
    { name:'development', use:{ browserName:'chromium', baseURL:'http://localhost:5177' } },
    { name:'production', use:{ browserName:'chromium', baseURL:'http://localhost:4321' } },
    { name:'production-firefox', testMatch:'**/shell.browser.ts', use:{ browserName:'firefox', baseURL:'http://localhost:4321' } },
    ...(process.env.RED_CLIFFS_WEBKIT === '1' ? [{
      name:'production-webkit', testMatch:'**/shell.browser.ts',
      use:{ browserName:'webkit' as const, baseURL:'http://localhost:4321' },
    }] : []),
  ],
})
