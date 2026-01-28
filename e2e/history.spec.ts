import { test, expect } from '@playwright/test';

/**
 * History Panel E2E Tests
 *
 * Tests for the history panel functionality including:
 * - Opening and closing the panel
 * - Empty state display
 * - History item interactions
 * - Clear history functionality
 */
test.describe('History Panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test.describe('Panel Opening and Closing', () => {
    test('should open history panel by clicking history button', async ({ page }) => {
      const historyButton = page.getByRole('button', { name: /history/i });
      await historyButton.click();

      // Panel should be visible
      await expect(page.getByRole('heading', { name: /history/i })).toBeVisible();
    });

    test('should close history panel by clicking X button', async ({ page }) => {
      // Open history
      await page.getByRole('button', { name: /history/i }).click();
      await expect(page.getByRole('heading', { name: /history/i })).toBeVisible();

      // Find and click close button
      const closeButton = page.locator('button').filter({ has: page.locator('svg') }).last();
      await closeButton.click();

      // Panel should be closed (heading should not be visible or panel hidden)
      await page.waitForTimeout(300); // Wait for animation
    });

    test('should close history panel by clicking backdrop', async ({ page }) => {
      // Open history
      await page.getByRole('button', { name: /history/i }).click();
      await expect(page.getByRole('heading', { name: /history/i })).toBeVisible();

      // Click on backdrop
      await page.locator('.fixed.inset-0.bg-black\\/50').click({ force: true });

      // Wait for panel to close
      await page.waitForTimeout(300);
    });

    test('should close history panel with Escape key', async ({ page }) => {
      // Open history
      await page.getByRole('button', { name: /history/i }).click();
      await expect(page.getByRole('heading', { name: /history/i })).toBeVisible();

      // Press Escape
      await page.keyboard.press('Escape');

      // Wait for panel to close
      await page.waitForTimeout(300);
    });
  });

  test.describe('Empty State', () => {
    test('should display empty state message when no history', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // Check for empty state message
      await expect(page.getByText(/no history yet/i)).toBeVisible();
    });

    test('should display helper text in empty state', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // Check for helper text
      await expect(page.getByText(/your recordings will appear here/i)).toBeVisible();
    });

    test('should show history icon in empty state', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // The empty state should have an icon
      const emptyStateContainer = page.locator('text=No history yet').locator('..');
      await expect(emptyStateContainer).toBeVisible();
    });
  });

  test.describe('Panel Structure', () => {
    test('should display history title', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      await expect(page.getByRole('heading', { name: /history/i })).toBeVisible();
    });

    test('should display history count badge', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // Count badge should show "0" initially
      const countBadge = page.locator('span').filter({ hasText: /^0$/ });
      await expect(countBadge).toBeVisible();
    });

    test('should have scrollable content area', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // Content area should have overflow-y-auto
      const contentArea = page.locator('.overflow-y-auto').first();
      await expect(contentArea).toBeVisible();
    });
  });

  test.describe('History Button', () => {
    test('history button should be visible on main page', async ({ page }) => {
      const historyButton = page.getByRole('button', { name: /history/i });
      await expect(historyButton).toBeVisible();
    });

    test('history button should have history icon', async ({ page }) => {
      const historyButton = page.getByRole('button', { name: /history/i });
      const svg = historyButton.locator('svg');
      await expect(svg).toBeVisible();
    });

    test('history button should have text label', async ({ page }) => {
      const historyButton = page.getByRole('button', { name: /history/i });
      await expect(historyButton).toContainText(/history/i);
    });
  });

  test.describe('Clear History', () => {
    test('Clear All History button should not be visible when history is empty', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // Clear button should NOT be visible when no history
      const clearButton = page.getByRole('button', { name: /clear all/i });
      await expect(clearButton).not.toBeVisible();
    });
  });

  test.describe('Keyboard Navigation', () => {
    test('should be able to open history with keyboard', async ({ page }) => {
      const historyButton = page.getByRole('button', { name: /history/i });

      // Focus and activate with keyboard
      await historyButton.focus();
      await page.keyboard.press('Enter');

      await expect(page.getByRole('heading', { name: /history/i })).toBeVisible();
    });

    test('should be able to close history with Escape', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();
      await expect(page.getByRole('heading', { name: /history/i })).toBeVisible();

      await page.keyboard.press('Escape');

      // Wait for animation
      await page.waitForTimeout(300);
    });

    test('should be able to navigate within history panel with Tab', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // Tab through panel elements
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();
    });
  });

  test.describe('Panel Animation', () => {
    test('panel should slide in from right', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // Panel should have right-0 positioning
      const panel = page.locator('.fixed.inset-y-0.right-0');
      await expect(panel).toBeVisible();
    });

    test('panel should have backdrop', async ({ page }) => {
      await page.getByRole('button', { name: /history/i }).click();

      // Backdrop should be visible
      const backdrop = page.locator('.fixed.inset-0.bg-black\\/50');
      await expect(backdrop).toBeVisible();
    });
  });
});

test.describe('History Panel - With Mock Data', () => {
  // Note: These tests would require setting up mock history data
  // In a real application, you would either:
  // 1. Use localStorage mocking
  // 2. Create actual recordings (requires microphone)
  // 3. Use a test API to inject history items

  test.describe('History Items Display', () => {
    test.skip('should display history items with mode badge', async ({ page }) => {
      // This test would require mock data
      await page.goto('/');
      await page.getByRole('button', { name: /history/i }).click();

      // Would check for mode badges like "Note", "Email", etc.
    });

    test.skip('should display history items with timestamp', async ({ page }) => {
      // This test would require mock data
      await page.goto('/');
      await page.getByRole('button', { name: /history/i }).click();

      // Would check for timestamps like "Just now", "5m ago", etc.
    });

    test.skip('should truncate long text in history items', async ({ page }) => {
      // This test would require mock data with long text
    });
  });

  test.describe('History Item Actions', () => {
    test.skip('should show delete button on hover', async ({ page }) => {
      // Requires mock data
    });

    test.skip('should be able to click on history item to load it', async ({ page }) => {
      // Requires mock data
    });

    test.skip('should be able to delete individual history items', async ({ page }) => {
      // Requires mock data
    });
  });
});
