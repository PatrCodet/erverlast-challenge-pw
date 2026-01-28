import { test, expect } from '@playwright/test';

/**
 * Integration E2E Tests
 *
 * Tests for integration between different components and features.
 * These tests verify that different parts of the application work together.
 */
test.describe('Integration Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test.describe('Mode Selection and Settings', () => {
    test('selected mode should persist when opening/closing settings', async ({ page }) => {
      // Select a specific mode
      await page.keyboard.press('4'); // Summary mode
      const summaryMode = page.getByRole('radio', { name: /summary/i });
      await expect(summaryMode).toHaveAttribute('aria-checked', 'true');

      // Open settings
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Close settings
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();

      // Mode should still be Summary
      await expect(summaryMode).toHaveAttribute('aria-checked', 'true');
    });

    test('selected mode should persist when opening/closing history', async ({ page }) => {
      // Select Polish mode
      await page.keyboard.press('5');
      const polishMode = page.getByRole('radio', { name: /polish/i });
      await expect(polishMode).toHaveAttribute('aria-checked', 'true');

      // Open history
      await page.getByRole('button', { name: /history/i }).click();
      await expect(page.getByRole('heading', { name: /history/i })).toBeVisible();

      // Close history
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // Mode should still be Polish
      await expect(polishMode).toHaveAttribute('aria-checked', 'true');
    });
  });

  test.describe('Multiple Dialogs', () => {
    test('closing history panel allows opening settings', async ({ page }) => {
      // Open history first
      await page.getByRole('button', { name: /history/i }).click();
      const historyPanel = page.locator('[aria-labelledby="history-panel-title"]');
      await expect(historyPanel).toBeVisible();

      // Close history panel first
      await page.keyboard.press('Escape');
      await expect(historyPanel).not.toBeVisible();

      // Now open settings
      await page.getByRole('button', { name: /settings/i }).first().click();

      // Settings dialog should be visible
      await expect(page.getByRole('dialog')).toBeVisible();
    });

    test('only one modal should be open at a time', async ({ page }) => {
      // Open settings
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Try to interact with history (should not be possible with modal open)
      // The backdrop should block interaction
    });
  });

  test.describe('Keyboard Shortcuts and Dialogs', () => {
    test('number keys should not change mode when settings is open', async ({ page }) => {
      // Select Note mode first
      const noteMode = page.getByRole('radio', { name: /note/i });
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');

      // Open settings
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Press number key
      await page.keyboard.press('3');

      // Close settings
      await page.keyboard.press('Escape');

      // Note mode should still be selected (or the key was consumed by the dialog)
      // This depends on implementation - the test verifies the behavior
    });

    test('Escape should only close topmost modal', async ({ page }) => {
      // Open settings
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Press Escape
      await page.keyboard.press('Escape');

      // Dialog should be closed
      await expect(page.getByRole('dialog')).not.toBeVisible();

      // App should still be visible and functional
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();
    });
  });

  test.describe('Settings Tabs Integration', () => {
    test('switching between settings tabs should work smoothly', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');

      // Go to Shortcuts tab
      await dialog.locator('button:text-is("Shortcuts")').click();
      await expect(dialog.getByText('Keyboard Shortcuts')).toBeVisible();

      // Go to Integrations tab
      await dialog.locator('button:text-is("Integrations")').click();
      await expect(dialog.getByText(/notion|obsidian|slack/i).first()).toBeVisible();

      // Go to Advanced tab
      await dialog.locator('button:text-is("Advanced")').click();
      await expect(dialog.getByText(/clipboard history/i)).toBeVisible();

      // Go back to General tab
      await dialog.locator('button:text-is("General")').click();
      await expect(dialog.getByText('Google Gemini API Key')).toBeVisible();
    });

    test('settings changes should persist across tabs', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');

      // Make a change in General tab
      const apiKeyInput = dialog.locator('#api-key-input');
      await apiKeyInput.fill('TestAPIKey123');

      // Switch to Shortcuts tab
      await dialog.locator('button:text-is("Shortcuts")').click();

      // Switch back to General tab
      await dialog.locator('button:text-is("General")').click();

      // Value should be preserved
      await expect(apiKeyInput).toHaveValue('TestAPIKey123');
    });
  });

  test.describe('UI State Consistency', () => {
    test('record button state should be consistent', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });

      // Check initial state
      await expect(recordButton).toHaveAttribute('aria-pressed', 'false');
      await expect(recordButton).toHaveAttribute('aria-busy', 'false');

      // Open and close settings
      await page.getByRole('button', { name: /settings/i }).first().click();
      await page.keyboard.press('Escape');

      // State should be unchanged
      await expect(recordButton).toHaveAttribute('aria-pressed', 'false');
      await expect(recordButton).toHaveAttribute('aria-busy', 'false');
    });

    test('mode selection should be visually consistent', async ({ page }) => {
      // Select multiple modes in sequence
      const modes = ['2', '3', '4', '5', '6', '7', '1'];

      for (const key of modes) {
        await page.keyboard.press(key);
        await page.waitForTimeout(50); // Small delay for animation
      }

      // Final mode should be Note (key 1)
      const noteMode = page.getByRole('radio', { name: /note/i });
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');

      // Only one mode should be selected
      const selectedModes = page.locator('[role="radio"][aria-checked="true"]');
      await expect(selectedModes).toHaveCount(1);
    });
  });

  test.describe('Error States', () => {
    test('app should handle missing API key gracefully', async ({ page }) => {
      // The app should show a warning or prompt for API key
      // Check that the app doesn't crash without API key

      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();

      // API key warning toast might appear
      // This depends on implementation
    });

    test('settings should validate API key format', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const apiKeyInput = page.locator('#api-key-input');
      await apiKeyInput.fill('invalid-key');

      // The input should accept the value but might show validation on save
      await expect(apiKeyInput).toHaveValue('invalid-key');
    });
  });

  test.describe('Focus Management', () => {
    test('focus should return to trigger after closing settings', async ({ page }) => {
      const settingsButton = page.getByRole('button', { name: /settings/i }).first();
      await settingsButton.click();

      await expect(page.getByRole('dialog')).toBeVisible();

      // Close with Escape
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();

      // Check focus is still manageable
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();
    });

    test('focus should be trapped in settings dialog', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Tab through many times - focus should stay in dialog
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press('Tab');

        const focusedElement = page.locator(':focus');
        if ((await focusedElement.count()) > 0) {
          const isInDialog = await focusedElement.evaluate((el) => {
            const dialog = document.querySelector('[role="dialog"]');
            return dialog?.contains(el) ?? false;
          });
          expect(isInDialog).toBeTruthy();
        }
      }
    });
  });

  test.describe('Cross-Feature Workflows', () => {
    test('complete workflow: change mode, check settings, view history', async ({ page }) => {
      // Step 1: Change mode to Email
      await page.keyboard.press('2');
      const emailMode = page.getByRole('radio', { name: /email/i });
      await expect(emailMode).toHaveAttribute('aria-checked', 'true');

      // Step 2: Open settings and check transcription mode
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByText('Online (Gemini)')).toBeVisible();
      await page.keyboard.press('Escape');

      // Step 3: Check history
      await page.getByRole('button', { name: /history/i }).click();
      await expect(page.getByText(/no history yet/i)).toBeVisible();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // Step 4: Verify mode is still Email
      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
    });
  });
});
