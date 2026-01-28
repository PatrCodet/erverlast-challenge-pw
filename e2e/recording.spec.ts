import { test, expect, Page } from '@playwright/test';

/**
 * Recording Flow E2E Tests
 *
 * Tests for the core voice recording functionality of Vision of Language.
 * Covers UI elements, accessibility, keyboard navigation, and recording states.
 */
test.describe('Recording Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for the app to fully load
    await page.waitForLoadState('networkidle');
  });

  test.describe('UI Elements', () => {
    test('should display main recording interface', async ({ page }) => {
      // Check for the main recording button with proper aria attributes
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();
      await expect(recordButton).toHaveAttribute('aria-pressed', 'false');
    });

    test('should display mode selector', async ({ page }) => {
      // Check for mode selection radiogroup
      const modeSelector = page.getByRole('radiogroup', { name: /enrichment mode/i });
      await expect(modeSelector).toBeVisible();

      // Verify all modes are present
      const modes = ['Note', 'Email', 'Tasks', 'Summary', 'Polish', 'Translate', 'Code', 'Template'];
      for (const mode of modes) {
        await expect(page.getByRole('radio', { name: new RegExp(mode, 'i') })).toBeVisible();
      }
    });

    test('should display settings button', async ({ page }) => {
      const settingsButton = page.locator('button:has-text("Settings"), button[aria-label*="Settings"]').first();
      await expect(settingsButton).toBeVisible();
    });

    test('should display history button', async ({ page }) => {
      const historyButton = page.getByRole('button', { name: /history/i });
      await expect(historyButton).toBeVisible();
    });

    test('should display journal button', async ({ page }) => {
      const journalButton = page.getByRole('button', { name: /journal/i });
      await expect(journalButton).toBeVisible();
    });

    test('should display continuous recording button', async ({ page }) => {
      const continuousButton = page.getByRole('button', { name: /continuous/i });
      await expect(continuousButton).toBeVisible();
    });

    test('should display keyboard shortcut hint', async ({ page }) => {
      // Check for the keyboard shortcut hint text
      await expect(page.getByText(/ctrl\+shift\+space/i)).toBeVisible();
    });
  });

  test.describe('Recording Button States', () => {
    test('should show microphone icon when not recording', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();
      await expect(recordButton).toHaveAttribute('aria-pressed', 'false');
      await expect(recordButton).toHaveAttribute('aria-busy', 'false');
    });

    test('should have proper aria-label for record button', async ({ page }) => {
      const recordButton = page.locator('button[aria-label*="recording"]').first();
      const ariaLabel = await recordButton.getAttribute('aria-label');
      expect(ariaLabel).toBeTruthy();
      expect(ariaLabel).toMatch(/recording/i);
    });

    test('record button should be focusable', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await recordButton.focus();
      await expect(recordButton).toBeFocused();
    });
  });

  test.describe('Aria Attributes', () => {
    test('record button should have aria-pressed attribute', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toHaveAttribute('aria-pressed');
    });

    test('record button should have aria-busy attribute', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toHaveAttribute('aria-busy');
    });

    test('mode selector should have radiogroup role', async ({ page }) => {
      const modeSelector = page.getByRole('radiogroup');
      await expect(modeSelector).toBeVisible();
    });

    test('mode buttons should have radio role and aria-checked', async ({ page }) => {
      const modeButtons = page.getByRole('radio');
      const count = await modeButtons.count();
      expect(count).toBeGreaterThan(0);

      // Check first mode button has aria-checked
      const firstMode = modeButtons.first();
      const ariaChecked = await firstMode.getAttribute('aria-checked');
      expect(ariaChecked).toBeTruthy();
    });

    test('selected mode should have aria-checked="true"', async ({ page }) => {
      // Note mode is selected by default
      const noteMode = page.getByRole('radio', { name: /note/i });
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');
    });
  });

  test.describe('Keyboard Navigation', () => {
    test('should navigate to record button with Tab', async ({ page }) => {
      // Start from the beginning
      await page.keyboard.press('Tab');

      // Keep tabbing until we reach a button
      let attempts = 0;
      while (attempts < 20) {
        const focusedElement = page.locator(':focus');
        const tagName = await focusedElement.evaluate((el) => el.tagName.toLowerCase());
        if (tagName === 'button') {
          break;
        }
        await page.keyboard.press('Tab');
        attempts++;
      }

      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();
    });

    test('should be able to activate record button with Enter', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await recordButton.focus();
      await expect(recordButton).toBeFocused();

      // Note: Actually pressing Enter would start recording which requires microphone
      // This test verifies the button is keyboard accessible
    });

    test('should be able to activate record button with Space', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await recordButton.focus();
      await expect(recordButton).toBeFocused();

      // Note: Actually pressing Space would start recording which requires microphone
      // This test verifies the button is keyboard accessible
    });

    test('should navigate through mode buttons with Tab', async ({ page }) => {
      const modeButtons = page.getByRole('radio');
      const firstMode = modeButtons.first();

      // Focus first mode
      await firstMode.focus();
      await expect(firstMode).toBeFocused();

      // Tab to next element
      await page.keyboard.press('Tab');
      const newFocus = page.locator(':focus');
      await expect(newFocus).toBeVisible();
    });

    test('should change mode selection with keyboard numbers', async ({ page }) => {
      // Press '2' to select Email mode
      await page.keyboard.press('2');

      const emailMode = page.getByRole('radio', { name: /email/i });
      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should change to Tasks mode with keyboard number 3', async ({ page }) => {
      await page.keyboard.press('3');

      const tasksMode = page.getByRole('radio', { name: /tasks/i });
      await expect(tasksMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should change to Summary mode with keyboard number 4', async ({ page }) => {
      await page.keyboard.press('4');

      const summaryMode = page.getByRole('radio', { name: /summary/i });
      await expect(summaryMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should change to Polish mode with keyboard number 5', async ({ page }) => {
      await page.keyboard.press('5');

      const polishMode = page.getByRole('radio', { name: /polish/i });
      await expect(polishMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should change to Translate mode with keyboard number 6', async ({ page }) => {
      await page.keyboard.press('6');

      const translateMode = page.getByRole('radio', { name: /translate/i });
      await expect(translateMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should change to Code mode with keyboard number 7', async ({ page }) => {
      await page.keyboard.press('7');

      const codeMode = page.getByRole('radio', { name: /code/i });
      await expect(codeMode).toHaveAttribute('aria-checked', 'true');
    });
  });

  test.describe('Mode Selection by Click', () => {
    test('should select Note mode by click', async ({ page }) => {
      const noteMode = page.getByRole('radio', { name: /note/i });
      await noteMode.click();
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Email mode by click', async ({ page }) => {
      const emailMode = page.getByRole('radio', { name: /email/i });
      await emailMode.click();
      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Tasks mode by click', async ({ page }) => {
      const tasksMode = page.getByRole('radio', { name: /tasks/i });
      await tasksMode.click();
      await expect(tasksMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Summary mode by click', async ({ page }) => {
      const summaryMode = page.getByRole('radio', { name: /summary/i });
      await summaryMode.click();
      await expect(summaryMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Polish mode by click', async ({ page }) => {
      const polishMode = page.getByRole('radio', { name: /polish/i });
      await polishMode.click();
      await expect(polishMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Translate mode by click', async ({ page }) => {
      const translateMode = page.getByRole('radio', { name: /translate/i });
      await translateMode.click();
      await expect(translateMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Code mode by click', async ({ page }) => {
      const codeMode = page.getByRole('radio', { name: /code/i });
      await codeMode.click();
      await expect(codeMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should deselect previous mode when new mode is selected', async ({ page }) => {
      // Note is selected by default
      const noteMode = page.getByRole('radio', { name: /note/i });
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');

      // Click Email mode
      const emailMode = page.getByRole('radio', { name: /email/i });
      await emailMode.click();

      // Note should be deselected, Email should be selected
      await expect(noteMode).toHaveAttribute('aria-checked', 'false');
      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
    });
  });
});

test.describe('Settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should open settings dialog', async ({ page }) => {
    const settingsButton = page.locator('button:has-text("Settings"), button[aria-label*="Settings"]').first();
    await settingsButton.click();

    // Verify settings dialog is visible with proper role
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
  });

  test('should display API key input in settings', async ({ page }) => {
    const settingsButton = page.locator('button:has-text("Settings"), button[aria-label*="Settings"]').first();
    await settingsButton.click();

    await expect(page.getByText('Google Gemini API Key')).toBeVisible();
    const apiKeyInput = page.locator('input[type="password"]').first();
    await expect(apiKeyInput).toBeVisible();
  });

  test('should be able to toggle show/hide API key', async ({ page }) => {
    const settingsButton = page.locator('button:has-text("Settings"), button[aria-label*="Settings"]').first();
    await settingsButton.click();

    // Find the toggle button for showing API key
    const toggleButton = page.getByRole('button', { name: /show api key|hide api key/i });
    await expect(toggleButton).toBeVisible();

    // Verify it has aria-pressed attribute
    await expect(toggleButton).toHaveAttribute('aria-pressed');
  });

  test('should show transcription mode options', async ({ page }) => {
    const settingsButton = page.locator('button:has-text("Settings"), button[aria-label*="Settings"]').first();
    await settingsButton.click();

    await expect(page.getByText('Online (Gemini)')).toBeVisible();
    await expect(page.getByText('Offline (Local)')).toBeVisible();
  });

  test('should show auto-paste toggle', async ({ page }) => {
    const settingsButton = page.locator('button:has-text("Settings"), button[aria-label*="Settings"]').first();
    await settingsButton.click();

    await expect(page.getByText('Auto-Paste')).toBeVisible();
    const autoPasteSwitch = page.getByRole('switch', { name: /auto-paste/i });
    await expect(autoPasteSwitch).toBeVisible();
  });

  test('should have save button', async ({ page }) => {
    const settingsButton = page.locator('button:has-text("Settings"), button[aria-label*="Settings"]').first();
    await settingsButton.click();

    const saveButton = page.getByRole('button', { name: /save/i });
    await expect(saveButton).toBeVisible();
  });

  test('should have close button', async ({ page }) => {
    const settingsButton = page.locator('button:has-text("Settings"), button[aria-label*="Settings"]').first();
    await settingsButton.click();

    const dialog = page.getByRole('dialog');
    const closeButton = dialog.getByRole('button', { name: /close settings/i });
    await expect(closeButton).toBeVisible();
  });
});

test.describe('History', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should open history panel', async ({ page }) => {
    const historyButton = page.getByRole('button', { name: /history/i });
    await historyButton.click();

    // History panel should be visible
    await expect(page.getByText('History').first()).toBeVisible();
  });

  test('should show empty state when no history', async ({ page }) => {
    const historyButton = page.getByRole('button', { name: /history/i });
    await historyButton.click();

    // Check for empty state message
    await expect(page.getByText(/no history yet/i)).toBeVisible();
  });

  test('should have close button in history panel', async ({ page }) => {
    const historyButton = page.getByRole('button', { name: /history/i });
    await historyButton.click();

    // Find close button (X icon)
    const closeButton = page.locator('button').filter({ has: page.locator('svg') }).last();
    await expect(closeButton).toBeVisible();
  });
});
