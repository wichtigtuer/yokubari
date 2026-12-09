import { dispatchInput, expect, getState, gotoTestMode, stepFrames, test } from './base-fixtures';
import type { GameStateSnapshot } from '../src/test-api';

import type { Page } from '@playwright/test';

const OVERFLOW_SEED = 1;
const ELIGIBLE_HATCHED = 10;
const STEP_CHUNK = 60;
const MAX_CHUNKS = 60;
const EGG_TICKS = 120;

const soloOf = (state: GameStateSnapshot): Extract<GameStateSnapshot['session'], { kind: 'solo' }>['solo'] => {
    if (state.session.kind !== 'solo') {
        throw new Error(`expected a solo session, got ${state.session.kind} in phase ${state.phase}`);
    }
    return state.session.solo;
};

/** Starts a solo game with the hatched count preset, then lets the board overflow unattended. */
const overflowWithHatched = async (page: Page, hatched: number): Promise<GameStateSnapshot> => {
    await gotoTestMode(page, OVERFLOW_SEED, hatched);
    await dispatchInput(page, 'start');
    await dispatchInput(page, 'start');
    await dispatchInput(page, 'start');
    await dispatchInput(page, 'soft-drop-on');
    let state = await getState(page);
    for (let chunk = 0; chunk < MAX_CHUNKS && state.phase === 'playing'; chunk += 1) {
        state = await stepFrames(page, STEP_CHUNK);
    }
    return state;
};

test('bonus round triggers at ten hatches but not at nine (spec §12.1 extras)', async ({ page }) => {
    // Act: overflow with nine hatches — no bonus round
    const nine = await overflowWithHatched(page, ELIGIBLE_HATCHED - 1);
    expect(nine.phase).toBe('game-over');

    // Act: overflow with exactly ten hatches — the bonus round opens
    await page.reload();
    const ten = await overflowWithHatched(page, ELIGIBLE_HATCHED);
    expect(ten.phase).toBe('bonus-round');
    expect(soloOf(ten).bonus).not.toBe('none');
});

test('skipping the bonus round keeps the endless score (spec §12.1 extras)', async ({ page }) => {
    const state = await overflowWithHatched(page, ELIGIBLE_HATCHED);
    expect(state.phase).toBe('bonus-round');
    const scoreBefore = soloOf(state).score;

    // Act: Start skips the round
    await dispatchInput(page, 'start');

    // Assert: back on the final game-over screen, score untouched
    const skipped = await getState(page);
    expect(skipped.phase).toBe('game-over');
    expect(soloOf(skipped).score).toBe(scoreBefore);
});

test('finishing the bonus round awards the scaled total (spec §12.1 extras)', async ({ page }) => {
    const state = await overflowWithHatched(page, ELIGIBLE_HATCHED);
    expect(state.phase).toBe('bonus-round');
    const scoreBefore = soloOf(state).score;

    // Act: press each egg inside its window, letting the bar expire between presses
    for (let egg = 0; egg < 4; egg += 1) {
        await dispatchInput(page, 'swap');
        await stepFrames(page, EGG_TICKS);
    }

    // Assert: four eggs banked, the round finished, the bonus added on top
    const finished = await getState(page);
    expect(finished.phase).toBe('game-over');
    expect(soloOf(finished).score).toBeGreaterThan(scoreBefore);
});

test('the menu music field cycles off through the three tracks (spec §12.1 extras)', async ({ page }) => {
    await gotoTestMode(page);
    await dispatchInput(page, 'start');

    // Act: select the music field and cycle it once around
    const menuMusic = async (): Promise<string> => {
        const state = await getState(page);
        if (state.session.kind !== 'none') {
            throw new Error('expected the pre-game session');
        }
        return String(state.session.menu.music);
    };
    expect(await menuMusic()).toBe('off');
    await dispatchInput(page, 'menu-field');
    await dispatchInput(page, 'menu-field');
    await dispatchInput(page, 'menu-field');
    await dispatchInput(page, 'cursor-right');

    // Assert: track 0 selected, and cycling wraps back to off after the three tracks
    expect(await menuMusic()).toBe('0');
    await dispatchInput(page, 'cursor-right');
    await dispatchInput(page, 'cursor-right');
    await dispatchInput(page, 'cursor-right');
    expect(await menuMusic()).toBe('off');
});
