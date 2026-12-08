import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

/*
 * The smoke test (PRD §12): New Game → Prologue → Chapter I's sealed game on the MockEngine →
 * Chapter Complete → Chapter II unlocked. Walking in the Phaser scene is left to people: the
 * story is moved along with the dev menu (backquote), and the sealed table is reached through the
 * Judge's Path, which sits down at Chapter I's table with the save in progress.
 */

/** Clicks through whatever dialogue is open, choices included, until none is left. */
async function skipDialogue(page: Page): Promise<void> {
  const box = page.getByRole('dialog', { name: /speaks|Story/ });
  for (let i = 0; i < 300 && (await box.count()) > 0; i += 1) {
    const choice = box.getByRole('list', { name: 'Choices' }).getByRole('button').first();
    if (await choice.isVisible().catch(() => false)) await choice.click();
    else await page.keyboard.press('Enter');
    await page.waitForTimeout(60);
  }
}

async function devMenu(page: Page, action: string): Promise<void> {
  await page.keyboard.press('Backquote');
  const menu = page.getByRole('dialog', { name: 'Dev menu' });
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: action }).click();
}

test('New Game to Chapter II, through the first sealed table', async ({ page }) => {
  await page.goto('/');

  // First visit: play as a guest.
  const guest = page.getByRole('button', { name: 'Play as guest' });
  if (await guest.isVisible({ timeout: 15_000 }).catch(() => false)) await guest.click();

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
  await page.getByRole('button', { name: 'Take a seat' }).click();
  await page.getByRole('button', { name: /Round two: seal a wick/ }).click({ timeout: 30_000 });

  const spark = page.getByRole('button', { name: /Buy a spark/ });
  const unseal = page.getByRole('button', { name: 'Unseal the burn log' });
  for (let i = 0; i < 200 && !(await unseal.isVisible().catch(() => false)); i += 1) {
    if (await spark.isEnabled().catch(() => false)) await spark.click();
    await page.waitForTimeout(500);
  }
  await unseal.click({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Leave the table' }).click({ timeout: 30_000 });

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
