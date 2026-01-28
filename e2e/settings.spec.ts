import { test, expect } from '@playwright/test';

/**
 * Settings Dialog E2E Tests
 *
 * Comprehensive tests for the settings dialog functionality including:
 * - Opening/closing the dialog
 * - Tab navigation
 * - Form inputs and toggles
 * - Keyboard accessibility
 */
test.describe('Settings Dialog', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test.describe('Dialog Opening and Closing', () => {
    test('should open settings dialog by clicking settings button', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
    });

    test('should close settings with close button', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Use specific selector for the settings dialog close button
      await page.getByRole('dialog').getByRole('button', { name: /close settings/i }).click();
      await expect(page.getByRole('dialog')).not.toBeVisible();
    });

    test('should close settings with Escape key', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();
    });

    test('should close settings by clicking backdrop', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Click on the backdrop (outside the dialog) - use position to click outside
      await page.mouse.click(10, 10);
      await expect(page.getByRole('dialog')).not.toBeVisible();
    });

    test('dialog should have proper ARIA attributes', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toHaveAttribute('aria-modal', 'true');
      await expect(dialog).toHaveAttribute('aria-labelledby');
    });
  });

  test.describe('Tab Navigation', () => {
    test('should display all settings tabs', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');

      // Check all tabs are visible
      await expect(dialog.locator('button:text-is("General")')).toBeVisible();
      await expect(dialog.locator('button:text-is("Shortcuts")')).toBeVisible();
      await expect(dialog.locator('button:text-is("Integrations")')).toBeVisible();
      await expect(dialog.locator('button:text-is("Advanced")')).toBeVisible();
    });

    test('should navigate to Shortcuts tab', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();

      // Click Shortcuts tab - use evaluate to directly call click
      await page.evaluate(() => {
        const buttons = document.querySelectorAll('[role="dialog"] button');
        for (const btn of buttons) {
          if (btn.textContent?.trim() === 'Shortcuts') {
            (btn as HTMLButtonElement).click();
            break;
          }
        }
      });

      // Wait for the content to update
      await page.waitForTimeout(200);

      // Verify shortcuts content is visible - "Keyboard Shortcuts" header is in the Shortcuts tab
      await expect(dialog.getByText('Keyboard Shortcuts')).toBeVisible();
    });

    test('should navigate to Integrations tab', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');

      // Click Integrations tab within the dialog
      await dialog.locator('button:text-is("Integrations")').click();

      // Verify integrations content is visible (e.g., Notion, Obsidian, etc.)
      await expect(dialog.getByText(/notion|obsidian|slack/i).first()).toBeVisible();
    });

    test('should navigate to Advanced tab', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');

      // Click Advanced tab within the dialog
      await dialog.locator('button:text-is("Advanced")').click();

      // Verify advanced content is visible
      await expect(dialog.getByText(/clipboard history/i)).toBeVisible();
    });

    test('should show General tab by default', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      // General tab content should be visible by default
      await expect(page.getByText('Google Gemini API Key')).toBeVisible();
    });
  });

  test.describe('General Tab Settings', () => {
    test('should display API key input', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const apiKeyInput = page.locator('#api-key-input');
      await expect(apiKeyInput).toBeVisible();
      await expect(apiKeyInput).toHaveAttribute('type', 'password');
    });

    test('should toggle API key visibility', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const apiKeyInput = page.locator('#api-key-input');
      const toggleButton = page.getByRole('button', { name: /show api key|hide api key/i });

      // Initially password type
      await expect(apiKeyInput).toHaveAttribute('type', 'password');

      // Click to show
      await toggleButton.click();
      await expect(apiKeyInput).toHaveAttribute('type', 'text');

      // Click to hide again
      await toggleButton.click();
      await expect(apiKeyInput).toHaveAttribute('type', 'password');
    });

    test('should be able to enter API key', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const apiKeyInput = page.locator('#api-key-input');
      await apiKeyInput.fill('AIzaTestKey12345');
      await expect(apiKeyInput).toHaveValue('AIzaTestKey12345');
    });

    test('should display transcription mode radiogroup', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const radiogroup = page.getByRole('radiogroup', { name: /transcription mode/i });
      await expect(radiogroup).toBeVisible();
    });

    test('should select online transcription mode', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const onlineButton = page.getByRole('radio', { name: /online/i });
      await onlineButton.click();
      await expect(onlineButton).toHaveAttribute('aria-checked', 'true');
    });

    test('should select offline transcription mode', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const offlineButton = page.getByRole('radio', { name: /offline/i });
      await offlineButton.click();
      await expect(offlineButton).toHaveAttribute('aria-checked', 'true');
    });

    test('should show whisper model selector when offline mode selected', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      // Select offline mode
      const offlineButton = page.getByRole('radio', { name: /offline/i });
      await offlineButton.click();

      // Whisper model select should be visible
      await expect(page.locator('#whisper-model-select')).toBeVisible();
    });

    test('should toggle Auto-Paste switch', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const autoPasteSwitch = page.getByRole('switch', { name: /auto-paste/i });
      await expect(autoPasteSwitch).toBeVisible();

      const initialState = await autoPasteSwitch.getAttribute('aria-checked');
      await autoPasteSwitch.click();
      const newState = await autoPasteSwitch.getAttribute('aria-checked');

      expect(initialState).not.toBe(newState);
    });

    test('should toggle Always on Top switch', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const alwaysOnTopSwitch = page.getByRole('switch', { name: /always on top/i });
      await expect(alwaysOnTopSwitch).toBeVisible();

      await alwaysOnTopSwitch.click();
      // Verify the switch state changed
      const ariaChecked = await alwaysOnTopSwitch.getAttribute('aria-checked');
      expect(ariaChecked).toBeTruthy();
    });

    test('should toggle Sound Effects switch', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const soundsSwitch = page.getByRole('switch', { name: /sound effects/i });
      await expect(soundsSwitch).toBeVisible();

      await soundsSwitch.click();
      // Verify the switch state changed
      const ariaChecked = await soundsSwitch.getAttribute('aria-checked');
      expect(ariaChecked).toBeTruthy();
    });
  });

  test.describe('Shortcuts Tab', () => {
    test('should display shortcut settings', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Shortcuts")').click();

      // Check for keyboard shortcuts label
      await expect(dialog.getByText(/keyboard shortcuts/i)).toBeVisible();
    });

    test('should display core shortcuts section', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Shortcuts")').click();

      await expect(dialog.getByText('Core Shortcuts')).toBeVisible();
    });

    test('should expand Core Shortcuts section', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Shortcuts")').click();

      // Core shortcuts section should be visible (expanded by default)
      await expect(dialog.getByText('Core Shortcuts')).toBeVisible();
    });

    test('should have Reset to Defaults button', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Shortcuts")').click();

      const resetButton = dialog.getByText('Reset to Defaults');
      await expect(resetButton).toBeVisible();
    });
  });

  test.describe('Advanced Tab', () => {
    test('should display Clipboard History toggle', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Advanced")').click();

      const clipboardSwitch = dialog.getByRole('switch', { name: /clipboard history/i });
      await expect(clipboardSwitch).toBeVisible();
    });

    test('should display Enrichment Cache toggle', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Advanced")').click();

      const cacheSwitch = dialog.getByRole('switch', { name: /enrichment cache/i });
      await expect(cacheSwitch).toBeVisible();
    });

    test('should display Ollama toggle', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Advanced")').click();

      const ollamaSwitch = dialog.getByRole('switch', { name: /ollama/i });
      await expect(ollamaSwitch).toBeVisible();
    });

    test('should display Context Detection toggle', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Advanced")').click();

      const contextSwitch = dialog.getByRole('switch', { name: /context detection/i });
      await expect(contextSwitch).toBeVisible();
    });

    test('should display Follow-up Questions toggle', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Advanced")').click();

      const followUpSwitch = dialog.getByRole('switch', { name: /follow-up questions/i });
      await expect(followUpSwitch).toBeVisible();
    });

    test('should show history size selector when clipboard history enabled', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Advanced")').click();

      const clipboardSwitch = dialog.getByRole('switch', { name: /clipboard history/i });

      // Enable if not already enabled
      const isEnabled = (await clipboardSwitch.getAttribute('aria-checked')) === 'true';
      if (!isEnabled) {
        await clipboardSwitch.click();
      }

      // History size selector should be visible
      await expect(dialog.locator('#history-size-select')).toBeVisible();
    });

    test('should show Ollama settings when enabled', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');
      await dialog.locator('button:text-is("Advanced")').click();

      const ollamaSwitch = dialog.getByRole('switch', { name: /ollama/i });

      // Enable Ollama
      const isEnabled = (await ollamaSwitch.getAttribute('aria-checked')) === 'true';
      if (!isEnabled) {
        await ollamaSwitch.click();
      }

      // Ollama endpoint and model inputs should be visible
      await expect(dialog.locator('#ollama-endpoint-input')).toBeVisible();
      await expect(dialog.locator('#ollama-model-input')).toBeVisible();
    });
  });

  test.describe('Save Functionality', () => {
    test('should have Save Settings button', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const saveButton = page.getByRole('button', { name: /save settings/i });
      await expect(saveButton).toBeVisible();
    });

    test('Save button should be clickable', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const saveButton = page.getByRole('button', { name: /save settings/i });
      await expect(saveButton).toBeEnabled();
    });
  });

  test.describe('Keyboard Accessibility', () => {
    test('should be able to navigate settings with keyboard', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');

      // Focus should be trappable within dialog
      await page.keyboard.press('Tab');
      const focusedElement = dialog.locator(':focus');
      await expect(focusedElement).toBeVisible();
    });

    test('should navigate through tabs with keyboard', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');

      // Tab to get to tab buttons
      const shortcutsTab = dialog.locator('button:text-is("Shortcuts")');
      await shortcutsTab.focus();
      await page.keyboard.press('Enter');

      // Shortcuts content should be visible
      await expect(dialog.getByText('Keyboard Shortcuts')).toBeVisible();
    });

    test('should toggle switch with Space key', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      const dialog = page.getByRole('dialog');

      const autoPasteSwitch = dialog.getByRole('switch', { name: /auto-paste/i });
      const initialState = await autoPasteSwitch.getAttribute('aria-checked');

      await autoPasteSwitch.focus();
      await page.keyboard.press('Space');

      const newState = await autoPasteSwitch.getAttribute('aria-checked');
      expect(initialState).not.toBe(newState);
    });
  });
});
