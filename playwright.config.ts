import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright Configuration for Vision of Language E2E Tests
 *
 * This configuration provides comprehensive testing across multiple browsers
 * with optimized settings for both local development and CI environments.
 */
export default defineConfig({
  testDir: './e2e',

  // Run tests in parallel for faster execution
  fullyParallel: true,

  // Fail the build on CI if test.only() is accidentally left in the code
  forbidOnly: !!process.env.CI,

  // Retry failed tests on CI for stability
  retries: process.env.CI ? 2 : 0,

  // Limit parallel workers on CI to prevent resource exhaustion
  workers: process.env.CI ? 1 : undefined,

  // Comprehensive reporting
  reporter: [
    ['html', { outputFolder: 'test-results/html-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['list'],
  ],

  // Test timeout settings
  timeout: 30000,
  expect: {
    timeout: 5000,
  },

  // Shared settings for all projects
  use: {
    baseURL: 'http://localhost:3000',

    // Capture trace on first retry for debugging
    trace: 'on-first-retry',

    // Screenshot on failure for visual debugging
    screenshot: 'only-on-failure',

    // Video recording on failure
    video: 'on-first-retry',

    // Viewport settings
    viewport: { width: 1280, height: 720 },

    // Action timeout
    actionTimeout: 10000,
  },

  // Browser projects
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Grant microphone permission for recording tests
        permissions: ['microphone'],
      },
    },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        // Firefox requires specific launch options for microphone
        launchOptions: {
          firefoxUserPrefs: {
            'media.navigator.permission.disabled': true,
            'media.navigator.streams.fake': true,
          },
        },
      },
    },
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
      },
    },
    // Mobile viewports for responsive testing
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 5'],
        permissions: ['microphone'],
      },
    },
  ],

  // Development server configuration
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
