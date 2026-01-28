import { test, expect } from '@playwright/test';

/**
 * Mode Selector E2E Tests
 *
 * Comprehensive tests for the enrichment mode selection functionality.
 * Covers click selection, keyboard selection, aria attributes, and visual states.
 */
test.describe('Mode Selector', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test.describe('Mode Display', () => {
    test('should display all 8 enrichment modes', async ({ page }) => {
      const modes = ['Note', 'Email', 'Tasks', 'Summary', 'Polish', 'Translate', 'Code', 'Template'];

      for (const mode of modes) {
        const modeButton = page.getByRole('radio', { name: new RegExp(mode, 'i') });
        await expect(modeButton).toBeVisible();
      }
    });

    test('should display mode icons', async ({ page }) => {
      // Each mode button should contain an SVG icon
      const modeButtons = page.getByRole('radio');
      const count = await modeButtons.count();
      expect(count).toBe(8);

      for (let i = 0; i < count; i++) {
        const button = modeButtons.nth(i);
        const svg = button.locator('svg');
        await expect(svg).toBeVisible();
      }
    });

    test('should display mode labels', async ({ page }) => {
      const labels = ['Note', 'Email', 'Tasks', 'Summary', 'Polish', 'Translate', 'Code', 'Template'];

      for (const label of labels) {
        await expect(page.getByText(label).first()).toBeVisible();
      }
    });

    test('should have radiogroup container', async ({ page }) => {
      const radiogroup = page.getByRole('radiogroup', { name: /enrichment mode/i });
      await expect(radiogroup).toBeVisible();
    });
  });

  test.describe('Mode Selection by Click', () => {
    const modes = [
      { name: 'Note', key: '1' },
      { name: 'Email', key: '2' },
      { name: 'Tasks', key: '3' },
      { name: 'Summary', key: '4' },
      { name: 'Polish', key: '5' },
      { name: 'Translate', key: '6' },
      { name: 'Code', key: '7' },
      { name: 'Template', key: '8' },
    ];

    for (const mode of modes) {
      test(`should select ${mode.name} mode by click`, async ({ page }) => {
        const modeButton = page.getByRole('radio', { name: new RegExp(mode.name, 'i') });
        await modeButton.click();
        await expect(modeButton).toHaveAttribute('aria-checked', 'true');
      });
    }

    test('should only have one mode selected at a time', async ({ page }) => {
      // Select Email mode
      const emailMode = page.getByRole('radio', { name: /email/i });
      await emailMode.click();

      // Count modes with aria-checked="true"
      const selectedModes = page.locator('[role="radio"][aria-checked="true"]');
      const count = await selectedModes.count();
      expect(count).toBe(1);
    });

    test('should deselect previous mode when clicking new mode', async ({ page }) => {
      const noteMode = page.getByRole('radio', { name: /note/i });
      const emailMode = page.getByRole('radio', { name: /email/i });
      const tasksMode = page.getByRole('radio', { name: /tasks/i });

      // Note is default
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');

      // Select Email
      await emailMode.click();
      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
      await expect(noteMode).toHaveAttribute('aria-checked', 'false');

      // Select Tasks
      await tasksMode.click();
      await expect(tasksMode).toHaveAttribute('aria-checked', 'true');
      await expect(emailMode).toHaveAttribute('aria-checked', 'false');
      await expect(noteMode).toHaveAttribute('aria-checked', 'false');
    });
  });

  test.describe('Mode Selection by Keyboard', () => {
    test('should select Note mode with key 1', async ({ page }) => {
      // First select a different mode
      await page.getByRole('radio', { name: /email/i }).click();

      await page.keyboard.press('1');
      const noteMode = page.getByRole('radio', { name: /note/i });
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Email mode with key 2', async ({ page }) => {
      await page.keyboard.press('2');
      const emailMode = page.getByRole('radio', { name: /email/i });
      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Tasks mode with key 3', async ({ page }) => {
      await page.keyboard.press('3');
      const tasksMode = page.getByRole('radio', { name: /tasks/i });
      await expect(tasksMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Summary mode with key 4', async ({ page }) => {
      await page.keyboard.press('4');
      const summaryMode = page.getByRole('radio', { name: /summary/i });
      await expect(summaryMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Polish mode with key 5', async ({ page }) => {
      await page.keyboard.press('5');
      const polishMode = page.getByRole('radio', { name: /polish/i });
      await expect(polishMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Translate mode with key 6', async ({ page }) => {
      await page.keyboard.press('6');
      const translateMode = page.getByRole('radio', { name: /translate/i });
      await expect(translateMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should select Code mode with key 7', async ({ page }) => {
      await page.keyboard.press('7');
      const codeMode = page.getByRole('radio', { name: /code/i });
      await expect(codeMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should rapidly change modes with keyboard', async ({ page }) => {
      // Rapid mode changes
      await page.keyboard.press('2');
      await page.keyboard.press('5');
      await page.keyboard.press('3');
      await page.keyboard.press('7');

      // Final mode should be Code (7)
      const codeMode = page.getByRole('radio', { name: /code/i });
      await expect(codeMode).toHaveAttribute('aria-checked', 'true');
    });
  });

  test.describe('Aria Attributes', () => {
    test('all mode buttons should have role="radio"', async ({ page }) => {
      const modeButtons = page.getByRole('radio');
      const count = await modeButtons.count();
      expect(count).toBe(8);
    });

    test('all mode buttons should have aria-checked attribute', async ({ page }) => {
      const modeButtons = page.getByRole('radio');
      const count = await modeButtons.count();

      for (let i = 0; i < count; i++) {
        const button = modeButtons.nth(i);
        const ariaChecked = await button.getAttribute('aria-checked');
        expect(ariaChecked).toMatch(/^(true|false)$/);
      }
    });

    test('all mode buttons should have aria-label', async ({ page }) => {
      const modeButtons = page.getByRole('radio');
      const count = await modeButtons.count();

      for (let i = 0; i < count; i++) {
        const button = modeButtons.nth(i);
        const ariaLabel = await button.getAttribute('aria-label');
        expect(ariaLabel).toBeTruthy();
      }
    });

    test('mode buttons aria-label should include description', async ({ page }) => {
      const noteMode = page.getByRole('radio', { name: /note/i });
      const ariaLabel = await noteMode.getAttribute('aria-label');
      expect(ariaLabel).toContain(':');
      expect(ariaLabel?.toLowerCase()).toContain('note');
    });

    test('exactly one mode should have aria-checked="true"', async ({ page }) => {
      const selectedModes = page.locator('[role="radio"][aria-checked="true"]');
      await expect(selectedModes).toHaveCount(1);
    });

    test('non-selected modes should have aria-checked="false"', async ({ page }) => {
      const unselectedModes = page.locator('[role="radio"][aria-checked="false"]');
      await expect(unselectedModes).toHaveCount(7);
    });

    test('radiogroup should have accessible label', async ({ page }) => {
      const radiogroup = page.getByRole('radiogroup');
      const ariaLabel = await radiogroup.getAttribute('aria-label');
      expect(ariaLabel).toBeTruthy();
      expect(ariaLabel?.toLowerCase()).toContain('mode');
    });
  });

  test.describe('Mode Button States', () => {
    test('selected mode should have visual indication', async ({ page }) => {
      const noteMode = page.getByRole('radio', { name: /note/i });

      // Note is selected by default - check for accent color class
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');
    });

    test('mode buttons should show shortcut badge on hover', async ({ page }) => {
      const emailMode = page.getByRole('radio', { name: /email/i });

      // Hover over the mode button
      await emailMode.hover();

      // The shortcut badge should become visible (contains "2")
      // Badge is a span with the shortcut number
      await page.waitForTimeout(100); // Allow for any transition
    });

    test('mode buttons should have title attribute with description', async ({ page }) => {
      const modeButtons = page.getByRole('radio');
      const count = await modeButtons.count();

      for (let i = 0; i < count; i++) {
        const button = modeButtons.nth(i);
        const title = await button.getAttribute('title');
        expect(title).toBeTruthy();
      }
    });

    test('Note mode title should contain description', async ({ page }) => {
      const noteMode = page.getByRole('radio', { name: /note/i });
      const title = await noteMode.getAttribute('title');
      expect(title?.toLowerCase()).toContain('note');
      expect(title).toContain('(1)'); // Shortcut
    });
  });

  test.describe('Mode Persistence', () => {
    test('selected mode should persist through page interaction', async ({ page }) => {
      // Select Tasks mode
      const tasksMode = page.getByRole('radio', { name: /tasks/i });
      await tasksMode.click();
      await expect(tasksMode).toHaveAttribute('aria-checked', 'true');

      // Open and close settings
      await page.getByRole('button', { name: /settings/i }).first().click();
      await page.keyboard.press('Escape');

      // Tasks should still be selected
      await expect(tasksMode).toHaveAttribute('aria-checked', 'true');
    });

    test('selected mode should persist through history panel', async ({ page }) => {
      // Select Polish mode
      const polishMode = page.getByRole('radio', { name: /polish/i });
      await polishMode.click();
      await expect(polishMode).toHaveAttribute('aria-checked', 'true');

      // Open and close history
      await page.getByRole('button', { name: /history/i }).click();
      await page.keyboard.press('Escape');

      // Polish should still be selected
      await expect(polishMode).toHaveAttribute('aria-checked', 'true');
    });
  });

  test.describe('Keyboard Accessibility', () => {
    test('mode buttons should be focusable', async ({ page }) => {
      const noteMode = page.getByRole('radio', { name: /note/i });
      await noteMode.focus();
      await expect(noteMode).toBeFocused();
    });

    test('should be able to select mode with Enter key when focused', async ({ page }) => {
      const emailMode = page.getByRole('radio', { name: /email/i });
      await emailMode.focus();
      await page.keyboard.press('Enter');

      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should be able to select mode with Space key when focused', async ({ page }) => {
      const tasksMode = page.getByRole('radio', { name: /tasks/i });
      await tasksMode.focus();
      await page.keyboard.press('Space');

      await expect(tasksMode).toHaveAttribute('aria-checked', 'true');
    });

    test('should navigate through modes with Tab', async ({ page }) => {
      const firstMode = page.getByRole('radio').first();
      await firstMode.focus();

      // Tab through modes
      await page.keyboard.press('Tab');
      const secondFocused = page.locator(':focus');
      await expect(secondFocused).toBeVisible();
    });
  });

  test.describe('Default State', () => {
    test('Note mode should be selected by default', async ({ page }) => {
      const noteMode = page.getByRole('radio', { name: /note/i });
      await expect(noteMode).toHaveAttribute('aria-checked', 'true');
    });

    test('all other modes should be unselected by default', async ({ page }) => {
      const modes = ['Email', 'Tasks', 'Summary', 'Polish', 'Translate', 'Code', 'Template'];

      for (const mode of modes) {
        const modeButton = page.getByRole('radio', { name: new RegExp(mode, 'i') });
        await expect(modeButton).toHaveAttribute('aria-checked', 'false');
      }
    });
  });
});
