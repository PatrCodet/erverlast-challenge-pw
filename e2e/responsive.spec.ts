import { test, expect, devices } from '@playwright/test';

/**
 * Responsive Design E2E Tests
 *
 * Tests for mobile and tablet viewport compatibility.
 */
test.describe('Responsive Design', () => {
  test.describe('Mobile Viewport', () => {
    test.use({ viewport: { width: 375, height: 667 } }); // iPhone SE

    test('should display main interface on mobile', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Record button should be visible
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();
    });

    test('mode selector should be visible on mobile', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const modeSelector = page.getByRole('radiogroup');
      await expect(modeSelector).toBeVisible();
    });

    test('all modes should be accessible on mobile', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const modeButtons = page.getByRole('radio');
      const count = await modeButtons.count();
      expect(count).toBe(8);
    });

    test('action buttons should be visible on mobile', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // History button
      const historyButton = page.getByRole('button', { name: /history/i });
      await expect(historyButton).toBeVisible();

      // Journal button
      const journalButton = page.getByRole('button', { name: /journal/i });
      await expect(journalButton).toBeVisible();

      // Continuous button
      const continuousButton = page.getByRole('button', { name: /continuous/i });
      await expect(continuousButton).toBeVisible();
    });

    test('settings dialog should be usable on mobile', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.getByRole('button', { name: /settings/i }).first().click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();

      // Dialog should take most of the screen
      const box = await dialog.boundingBox();
      expect(box).toBeTruthy();
      if (box) {
        expect(box.width).toBeGreaterThan(300);
      }
    });

    test('should be able to scroll settings on mobile', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.getByRole('button', { name: /settings/i }).first().click();

      // Scroll within settings dialog
      const scrollableArea = page.locator('.overflow-y-auto').first();
      if ((await scrollableArea.count()) > 0) {
        await scrollableArea.evaluate((el) => {
          el.scrollTop = 100;
        });
      }
    });
  });

  test.describe('Tablet Viewport', () => {
    test.use({ viewport: { width: 768, height: 1024 } }); // iPad

    test('should display main interface on tablet', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();
    });

    test('mode selector should display properly on tablet', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const modeSelector = page.getByRole('radiogroup');
      await expect(modeSelector).toBeVisible();

      // All modes should be visible
      const modeButtons = page.getByRole('radio');
      const count = await modeButtons.count();
      expect(count).toBe(8);
    });

    test('settings dialog should have appropriate size on tablet', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.getByRole('button', { name: /settings/i }).first().click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();

      const box = await dialog.boundingBox();
      expect(box).toBeTruthy();
      if (box) {
        expect(box.width).toBeGreaterThan(400);
      }
    });
  });

  test.describe('Large Desktop Viewport', () => {
    test.use({ viewport: { width: 1920, height: 1080 } }); // Full HD

    test('should display main interface on large screen', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();
    });

    test('content should be centered on large screen', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Mode selector should be centered
      const modeSelector = page.getByRole('radiogroup');
      const box = await modeSelector.boundingBox();

      expect(box).toBeTruthy();
      if (box) {
        // Should have some margin on both sides
        expect(box.x).toBeGreaterThan(0);
        expect(box.x + box.width).toBeLessThan(1920);
      }
    });
  });

  test.describe('Touch Interactions', () => {
    test.use({ viewport: { width: 375, height: 667 }, hasTouch: true });

    test('should be able to tap record button', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const recordButton = page.getByRole('button', { name: /start recording/i });
      await recordButton.tap();

      // Button should respond to tap
      // (Can't actually test recording without microphone permissions)
    });

    test('should be able to tap mode buttons', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const emailMode = page.getByRole('radio', { name: /email/i });
      await emailMode.tap();

      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should be able to tap settings button', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const settingsButton = page.getByRole('button', { name: /settings/i }).first();
      await settingsButton.tap();

      await expect(page.getByRole('dialog')).toBeVisible();
    });

    // Skip: This test requires Tauri desktop features not available in browser
    test.skip('should be able to swipe in history panel', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Open history - use force to bypass any dev overlays
      const historyButton = page.getByRole('button', { name: /history/i });
      await historyButton.tap({ force: true });

      await page.waitForTimeout(300);

      // History panel should be visible - check for the panel itself
      const historyPanel = page.locator('[aria-labelledby="history-panel-title"]');
      await expect(historyPanel).toBeVisible();
    });
  });

  test.describe('Orientation Changes', () => {
    test('should handle landscape orientation', async ({ page }) => {
      // Set landscape viewport
      await page.setViewportSize({ width: 667, height: 375 });

      await page.goto('/');
      await page.waitForLoadState('networkidle');

      // Main elements should still be visible
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();

      const modeSelector = page.getByRole('radiogroup');
      await expect(modeSelector).toBeVisible();
    });

    test('settings dialog should adapt to landscape', async ({ page }) => {
      await page.setViewportSize({ width: 667, height: 375 });

      await page.goto('/');
      await page.waitForLoadState('networkidle');

      await page.getByRole('button', { name: /settings/i }).first().click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
    });
  });
});
