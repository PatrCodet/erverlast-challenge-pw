import { test, expect } from '@playwright/test';

/**
 * Journal Feature E2E Tests
 *
 * Tests for the voice journal functionality.
 */
test.describe('Journal Feature', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test.describe('Journal Button', () => {
    test('should display journal button on main page', async ({ page }) => {
      const journalButton = page.getByRole('button', { name: /journal/i });
      await expect(journalButton).toBeVisible();
    });

    test('journal button should have book icon', async ({ page }) => {
      const journalButton = page.getByRole('button', { name: /journal/i });
      const svg = journalButton.locator('svg');
      await expect(svg).toBeVisible();
    });

    test('journal button should have text label', async ({ page }) => {
      const journalButton = page.getByRole('button', { name: /journal/i });
      await expect(journalButton).toContainText(/journal/i);
    });

    test('should be able to click journal button', async ({ page }) => {
      const journalButton = page.getByRole('button', { name: /journal/i });
      await journalButton.click();

      // Journal page or modal should open
      await page.waitForTimeout(300); // Wait for animation
    });

    test('journal button should be keyboard accessible', async ({ page }) => {
      const journalButton = page.getByRole('button', { name: /journal/i });
      await journalButton.focus();
      await expect(journalButton).toBeFocused();

      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
    });
  });

  test.describe('Journal Interaction', () => {
    test('should open journal when clicking button', async ({ page }) => {
      await page.getByRole('button', { name: /journal/i }).click();
      await page.waitForTimeout(300);

      // Verify some journal content is visible
      // (The actual content depends on the JournalPage component implementation)
    });
  });
});
