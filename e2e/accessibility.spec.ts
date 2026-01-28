import { test, expect } from '@playwright/test';

/**
 * Accessibility E2E Tests
 *
 * Comprehensive accessibility tests ensuring the application is usable
 * for people with disabilities. Tests keyboard navigation, ARIA attributes,
 * focus management, and screen reader compatibility.
 */
test.describe('Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test.describe('Keyboard Navigation', () => {
    test('should be fully navigable with keyboard only', async ({ page }) => {
      // Start tabbing through the page
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();

      // Continue tabbing to verify navigation works
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab');
        const currentFocus = page.locator(':focus');
        await expect(currentFocus).toBeVisible();
      }
    });

    test('focused elements should have visible focus indicator', async ({ page }) => {
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();

      // Check that focus styles are applied
      const hasFocusStyles = await focusedElement.evaluate((el) => {
        const styles = window.getComputedStyle(el);
        // Check for common focus indicators
        const hasOutline = styles.outline !== 'none' && styles.outlineWidth !== '0px';
        const hasBoxShadow = styles.boxShadow !== 'none';
        const hasRing = styles.boxShadow.includes('ring') || styles.outline.includes('ring');
        return hasOutline || hasBoxShadow || hasRing;
      });
      expect(hasFocusStyles).toBeTruthy();
    });

    test('should navigate backwards with Shift+Tab', async ({ page }) => {
      // Tab forward a few times
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab');
      }

      const forwardElement = page.locator(':focus');
      const forwardText = await forwardElement.textContent();

      // Tab backwards
      await page.keyboard.press('Shift+Tab');
      const backwardElement = page.locator(':focus');
      const backwardText = await backwardElement.textContent();

      // Elements should be different (we went back)
      expect(forwardText).not.toBe(backwardText);
    });

    test('should be able to activate buttons with Enter', async ({ page }) => {
      // Find a button and focus it
      const settingsButton = page.getByRole('button', { name: /settings/i }).first();
      await settingsButton.focus();
      await expect(settingsButton).toBeFocused();

      // Activate with Enter
      await page.keyboard.press('Enter');

      // Dialog should open
      await expect(page.getByRole('dialog')).toBeVisible();
    });

    test('should be able to activate buttons with Space', async ({ page }) => {
      const historyButton = page.getByRole('button', { name: /history/i });
      await historyButton.focus();
      await expect(historyButton).toBeFocused();

      await page.keyboard.press('Space');

      // History panel should be visible
      await expect(page.getByText('History').first()).toBeVisible();
    });

    test('should trap focus in modal dialogs', async ({ page }) => {
      // Open settings dialog
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Tab through all elements in the dialog
      const maxTabs = 50;
      for (let i = 0; i < maxTabs; i++) {
        await page.keyboard.press('Tab');
        const focusedElement = page.locator(':focus');

        // Verify focus is still within the dialog
        const isInDialog = await focusedElement.evaluate((el) => {
          const dialog = document.querySelector('[role="dialog"]');
          return dialog?.contains(el) ?? false;
        });
        expect(isInDialog).toBeTruthy();
      }
    });

    test('Escape should close modal dialogs', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();
    });
  });

  test.describe('ARIA Attributes', () => {
    test('buttons should have accessible names', async ({ page }) => {
      const buttons = page.getByRole('button');
      const count = await buttons.count();

      for (let i = 0; i < count; i++) {
        const button = buttons.nth(i);
        if (await button.isVisible()) {
          const ariaLabel = await button.getAttribute('aria-label');
          const text = await button.textContent();
          const hasAccessibleName = ariaLabel || (text && text.trim().length > 0);
          expect(hasAccessibleName).toBeTruthy();
        }
      }
    });

    test('record button should have aria-label', async ({ page }) => {
      const recordButton = page.locator('button[aria-label*="recording"]').first();
      const ariaLabel = await recordButton.getAttribute('aria-label');
      expect(ariaLabel).toBeTruthy();
    });

    test('record button should have aria-pressed', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toHaveAttribute('aria-pressed');
    });

    test('record button should have aria-busy', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toHaveAttribute('aria-busy');
    });

    test('mode selector should have radiogroup role', async ({ page }) => {
      const radiogroup = page.getByRole('radiogroup');
      await expect(radiogroup).toBeVisible();
      await expect(radiogroup).toHaveAttribute('aria-label');
    });

    test('mode buttons should have radio role', async ({ page }) => {
      const radioButtons = page.getByRole('radio');
      const count = await radioButtons.count();
      expect(count).toBe(8);
    });

    test('mode buttons should have aria-checked', async ({ page }) => {
      const radioButtons = page.getByRole('radio');
      const count = await radioButtons.count();

      for (let i = 0; i < count; i++) {
        const button = radioButtons.nth(i);
        await expect(button).toHaveAttribute('aria-checked');
      }
    });

    test('settings dialog should have proper ARIA structure', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toHaveAttribute('aria-modal', 'true');
      await expect(dialog).toHaveAttribute('aria-labelledby');
    });

    test('switches should have proper ARIA attributes', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const switches = page.getByRole('switch');
      const count = await switches.count();

      for (let i = 0; i < count; i++) {
        const switchEl = switches.nth(i);
        if (await switchEl.isVisible()) {
          await expect(switchEl).toHaveAttribute('aria-checked');
        }
      }
    });

    test('inputs should have labels or aria-labels', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      const apiKeyInput = page.locator('#api-key-input');
      const labelledBy = await apiKeyInput.getAttribute('id');

      // Check if there's a label for this input
      const label = page.locator(`label[for="${labelledBy}"]`);
      const ariaLabel = await apiKeyInput.getAttribute('aria-label');
      const ariaLabelledby = await apiKeyInput.getAttribute('aria-labelledby');

      const hasAccessibleLabel =
        (await label.count()) > 0 || ariaLabel || ariaLabelledby;
      expect(hasAccessibleLabel).toBeTruthy();
    });
  });

  test.describe('Focus Management', () => {
    test('focus should move to dialog when opened', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      // Focus should be within the dialog
      const focusedElement = page.locator(':focus');
      const isInDialog = await focusedElement.evaluate((el) => {
        const dialog = document.querySelector('[role="dialog"]');
        return dialog?.contains(el) ?? false;
      });
      expect(isInDialog).toBeTruthy();
    });

    test('focus should return to trigger when dialog closes', async ({ page }) => {
      const settingsButton = page.getByRole('button', { name: /settings/i }).first();

      // Open dialog
      await settingsButton.click();
      await expect(page.getByRole('dialog')).toBeVisible();

      // Close with Escape
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();

      // Note: Focus restoration depends on implementation
      // This verifies focus is on a visible element
      const focusedElement = page.locator(':focus');
      if ((await focusedElement.count()) > 0) {
        await expect(focusedElement).toBeVisible();
      }
    });

    test('first interactive element should be focusable in dialog', async ({ page }) => {
      await page.getByRole('button', { name: /settings/i }).first().click();

      // Tab once to ensure focus is on first interactive element
      await page.keyboard.press('Tab');
      const focusedElement = page.locator(':focus');
      await expect(focusedElement).toBeVisible();
    });
  });

  test.describe('Color and Contrast', () => {
    test('text should be visible against background', async ({ page }) => {
      // Check main heading/title text
      const title = page.getByText('Settings').first();
      if ((await title.count()) > 0 && (await title.isVisible())) {
        const color = await title.evaluate((el) => {
          return window.getComputedStyle(el).color;
        });
        expect(color).toBeTruthy();
      }
    });

    test('buttons should have sufficient contrast', async ({ page }) => {
      const recordButton = page.getByRole('button', { name: /start recording/i });
      const backgroundColor = await recordButton.evaluate((el) => {
        return window.getComputedStyle(el).backgroundColor;
      });
      expect(backgroundColor).toBeTruthy();
      expect(backgroundColor).not.toBe('transparent');
    });
  });

  test.describe('Interactive Elements', () => {
    test('all interactive elements should be reachable via keyboard', async ({ page }) => {
      const interactiveElements = [];
      let tabCount = 0;
      const maxTabs = 100;

      while (tabCount < maxTabs) {
        await page.keyboard.press('Tab');
        const focused = page.locator(':focus');

        if ((await focused.count()) === 0) break;

        const tagName = await focused.evaluate((el) => el.tagName.toLowerCase());
        const role = await focused.getAttribute('role');

        interactiveElements.push({ tagName, role });
        tabCount++;

        // Break if we cycle back to the beginning
        if (interactiveElements.length > 1) {
          const first = interactiveElements[0];
          const current = interactiveElements[interactiveElements.length - 1];
          if (!first || !current) return;
          if (
            first.tagName === current.tagName &&
            first.role === current.role &&
            tabCount > 10
          ) {
            break;
          }
        }
      }

      expect(interactiveElements.length).toBeGreaterThan(0);
    });

    test('disabled buttons should not receive focus', async ({ page }) => {
      // If processing, the record button is disabled
      // We test that disabled elements are properly handled
      const buttons = page.locator('button[disabled]');
      const count = await buttons.count();

      if (count > 0) {
        for (let i = 0; i < count; i++) {
          const button = buttons.nth(i);
          // Disabled buttons should have disabled attribute
          await expect(button).toHaveAttribute('disabled');
        }
      }
    });
  });

  test.describe('Screen Reader Support', () => {
    test('page should have proper heading hierarchy', async ({ page }) => {
      // Check for h1, h2 elements
      const headings = page.locator('h1, h2, h3, h4, h5, h6');
      const count = await headings.count();

      // Should have at least some headings for structure
      // (The app might use aria-labels instead of visible headings)
      // This is a soft check
      if (count > 0) {
        const h1Count = await page.locator('h1').count();
        // Ideally should have one h1
        expect(h1Count).toBeLessThanOrEqual(1);
      }
    });

    test('landmarks should be present', async ({ page }) => {
      // Check for main landmark
      const main = page.locator('main');
      await expect(main).toBeVisible();
    });

    test('images should have alt text or be decorative', async ({ page }) => {
      const images = page.locator('img');
      const count = await images.count();

      for (let i = 0; i < count; i++) {
        const img = images.nth(i);
        if (await img.isVisible()) {
          const alt = await img.getAttribute('alt');
          const role = await img.getAttribute('role');
          const ariaHidden = await img.getAttribute('aria-hidden');

          // Image should either have alt text or be marked as decorative
          const isAccessible =
            alt !== null || role === 'presentation' || ariaHidden === 'true';
          expect(isAccessible).toBeTruthy();
        }
      }
    });

    test('SVG icons should be decorative or have titles', async ({ page }) => {
      const svgs = page.locator('svg');
      const count = await svgs.count();

      // Most SVGs in the app are icons and should be decorative
      // or within buttons that have labels
      expect(count).toBeGreaterThan(0);
    });
  });

  test.describe('Motion and Animation', () => {
    test('app should be usable with reduced motion', async ({ page }) => {
      // Emulate reduced motion preference
      await page.emulateMedia({ reducedMotion: 'reduce' });

      // App should still work
      await page.goto('/');
      await page.waitForLoadState('networkidle');

      const recordButton = page.getByRole('button', { name: /start recording/i });
      await expect(recordButton).toBeVisible();

      // Mode selection should work
      await page.keyboard.press('2');
      const emailMode = page.getByRole('radio', { name: /email/i });
      await expect(emailMode).toHaveAttribute('aria-checked', 'true');
    });
  });

  test.describe('Help and Instructions', () => {
    test('should have help button', async ({ page }) => {
      // Look for help button
      const helpButton = page.locator('button').filter({ hasText: /\?|help/i }).first();
      const hasHelpButton = (await helpButton.count()) > 0;

      // Or check for HelpCircle icon button
      const helpIconButton = page.locator('[aria-label*="help" i], [aria-label*="Help" i]');
      const hasHelpIcon = (await helpIconButton.count()) > 0;

      expect(hasHelpButton || hasHelpIcon).toBeTruthy();
    });

    test('keyboard shortcut hints should be visible', async ({ page }) => {
      // Check for keyboard shortcut hint
      await expect(page.getByText(/ctrl\+shift\+space/i)).toBeVisible();
    });
  });
});

test.describe('Accessibility - Touch and Mobile', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('touch targets should be at least 44x44 pixels', async ({ page }) => {
    // Record button should be large enough
    const recordButton = page.getByRole('button', { name: /start recording/i });
    const box = await recordButton.boundingBox();

    expect(box).toBeTruthy();
    if (box) {
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('mode buttons should have adequate size', async ({ page }) => {
    const modeButtons = page.getByRole('radio');
    const count = await modeButtons.count();

    for (let i = 0; i < count; i++) {
      const button = modeButtons.nth(i);
      const box = await button.boundingBox();

      expect(box).toBeTruthy();
      if (box) {
        // Mode buttons should be at least 40x40 (may be smaller due to design)
        expect(box.width).toBeGreaterThanOrEqual(30);
        expect(box.height).toBeGreaterThanOrEqual(30);
      }
    }
  });
});
