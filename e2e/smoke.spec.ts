import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

/*
 * The smoke test (PRD §12): New Game → Prologue → Chapter I's sealed game on the MockEngine →
 * Chapter Complete → Chapter II unlocked. Walking in the Phaser scene is left to people: the
 * story is moved along with the dev menu (backquote), and the sealed table is reached through the
 * Judge's Path, which sits down at Chapter I's table with the save in progress.
 */

/**
 * Clicks through dialogue, choices included, and closes Tamsin's letter when a seal lands on it,
 * until neither has been open for `quietMs`. A scene can start a moment after the screen does (the
 * city loads first), so an empty first look is not enough. The dev menu only opens once both are shut.
 */
async function skipDialogue(page: Page, quietMs = 5_000): Promise<void> {
  const box = page.getByRole('dialog', { name: /speaks|Story/ });
  const letter = page.getByRole('region', { name: /letter/ }).getByRole('button', { name: 'Continue' });
  let quietSince = Date.now();
  for (let i = 0; i < 1_000; i += 1) {
    if (await letter.isVisible().catch(() => false)) {
      await letter.click().catch(() => {});
      quietSince = Date.now();
    } else if (await box.isVisible().catch(() => false)) {
      const choice = box.getByRole('list', { name: 'Choices' }).getByRole('button').first();
      if (await choice.isVisible().catch(() => false)) await choice.click();
      else await page.keyboard.press('Enter');
      quietSince = Date.now();
    } else if (Date.now() - quietSince > quietMs) {
      return;
    }
    await page.waitForTimeout(60);
  }
  throw new Error('dialogue never ended');
}

async function devMenu(page: Page, action: string): Promise<void> {
  await page.keyboard.press('Backquote');
  const menu = page.getByRole('dialog', { name: 'Dev menu' });
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: action }).click();
}

test('New Game to Chapter II, through the first sealed table', async ({ page }) => {
  await page.goto('/');

  // The landing page comes first.
  await page.getByRole('button', { name: 'Start the game' }).first().click({ timeout: 30_000 });

  // First visit: play as a guest. Wait for whichever comes first, the choice or the menu
  // (isVisible does not wait, so on a page still loading it would miss the choice).
  const guest = page.getByRole('button', { name: 'Play as guest' });
  await expect(guest.or(page.getByRole('button', { name: 'New Game' }))).toBeVisible({ timeout: 30_000 });
  if (await guest.isVisible()) await guest.click();

  // New Game opens the Prologue.
  await page.getByRole('button', { name: 'New Game' }).click();
  await skipDialogue(page);
  await devMenu(page, 'Complete current chapter');
  await expect(page.getByRole('heading', { name: 'Prologue' })).toBeVisible();

  // On to Chapter I: the map, then back to the menu.
  await page.getByRole('button', { name: 'Next Chapter' }).click();
  await expect(page.getByRole('application', { name: /Map of Vitrea/ }).or(page.getByLabel(/Map of Vitrea/))).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Chapter Select' })).toBeVisible();
  await page.keyboard.press('Escape');

  // The Judge's Path: Chapter I's sealed table, on the MockEngine.
  await page.getByRole('button', { name: 'Judge’s Path' }).click();
  await page.getByRole('button', { name: 'Play now' }).click();
  await page.getByRole('button', { name: 'Start the game' }).click();
  await page.getByRole('button', { name: /Round 2: play with a hidden wick/ }).click({ timeout: 60_000 });

  const spark = page.getByRole('button', { name: /Burn some wick/ });
  const unseal = page.getByRole('button', { name: 'Show every turn' });
  for (let i = 0; i < 200 && !(await unseal.isVisible().catch(() => false)); i += 1) {
    // isEnabled waits for the button to exist, and it is gone once the wick bursts: ask briefly.
    if (await spark.isEnabled({ timeout: 500 }).catch(() => false)) await spark.click();
    await page.waitForTimeout(500);
  }
  await unseal.click({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Continue the story' }).click({ timeout: 30_000 });
  await skipDialogue(page);

  // Back in Chapter I: finish it, and see Chapter Complete.
  await page.getByRole('button', { name: 'Continue' }).click();
  await skipDialogue(page);
  await devMenu(page, 'Complete current chapter');
  await page.getByRole('button', { name: /Skip|Continue/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Chapter I' })).toBeVisible();
  // The Long Wick played on the MockEngine left its reveals on the Proof Card.
  await expect(page.getByRole('button', { name: 'Copy' })).toBeEnabled();

  // Chapter II is unlocked.
  await page.getByRole('button', { name: 'Return to Chapter Select' }).click();
  await expect(page.getByRole('article', { name: /Chapter II: Brinehook Docks\. Available\./ })).toBeVisible();
});
