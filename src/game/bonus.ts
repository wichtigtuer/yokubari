import type { GameConfig } from '../contracts/config';

/** The four eggs of one bonus round (spec §12.1 extras). */
export const BONUS_EGG_COUNT = 4;

/** Hatched creatures needed before the bonus round is offered (spec §12.1 extras). */
export const BONUS_HATCH_THRESHOLD = 10;

/** Ticks per bonus egg: the length of one shrinking timing bar (2 s at 60 Hz). */
export const BONUS_EGG_TICKS = 120;

/** The bonus round as the shell runs it: core state plus the current egg's remaining ticks. */
export type BonusRound = Readonly<{ state: BonusState; ticksLeft: number }>;

/** Which of the four bonus eggs is on screen. */
export type BonusEggIndex = 0 | 1 | 2 | 3;

/** Bonus-round progress: the current egg, its press window, and the rewards banked so far. */
export type BonusState = Readonly<{
    eggIndex: BonusEggIndex;
    rewards: readonly number[];
    windowOpen: boolean;
}>;

/** The egg that follows each egg; the last egg stays put so the round can finish. */
const NEXT_EGG: readonly BonusEggIndex[] = [1, 2, 3, 3];

/** The bonus round opens on the first egg with its timing window open. */
export function createBonusState(): BonusState {
    return { eggIndex: 0, rewards: [], windowOpen: true };
}

/** A fresh round: first egg, full timing bar. */
export function createBonusRound(): BonusRound {
    return { state: createBonusState(), ticksLeft: BONUS_EGG_TICKS };
}

/** The bonus round is offered after an endless game over with enough hatches (spec §12.1 extras). */
export function bonusEligible(hatched: number, config: GameConfig): boolean {
    return config.bonusEnabled && hatched >= BONUS_HATCH_THRESHOLD;
}

/** One tier up from the base reward, clamped at the top of the normal hatch tier table. */
function upgradedPoints(config: GameConfig): number {
    const next = Math.min(1, config.hatchTiers.length - 1);
    return config.hatchTiers[next].points;
}

/**
 * A Swap press on the current egg: inside the open window it upgrades the egg's reward one tier
 * (per the normal tier table) and closes the window; outside it earns nothing.
 */
export function pressBonus(state: BonusState, config: GameConfig): Readonly<{ reward: number; state: BonusState }> {
    if (!state.windowOpen) {
        return { reward: 0, state };
    }
    const reward = upgradedPoints(config);
    return { reward, state: { ...state, rewards: [...state.rewards, reward], windowOpen: false } };
}

/** The current egg's banked rewards: an unpressed egg banks its base (tier-1) reward first. */
function bankedRewards(state: BonusState, config: GameConfig): readonly number[] {
    if (state.windowOpen) {
        return [...state.rewards, config.hatchTiers[0].points];
    }
    return state.rewards;
}

/**
 * Moves to the next egg: an unpressed egg banks its base reward, and the next egg's window
 * opens. After the fourth egg the round stays on it with the window shut.
 */
export function advanceBonusEgg(state: BonusState, config: GameConfig): BonusState {
    const rewards = bankedRewards(state, config);
    if (rewards.length >= BONUS_EGG_COUNT) {
        return { eggIndex: state.eggIndex, rewards, windowOpen: false };
    }
    return { eggIndex: NEXT_EGG[state.eggIndex], rewards, windowOpen: true };
}

/** All four eggs resolved — the round is done and its total can be awarded. */
export function isBonusFinished(state: BonusState): boolean {
    return state.rewards.length >= BONUS_EGG_COUNT;
}

/**
 * The round's bonus: the banked rewards scaled by the config multiplier and growing with the
 * total hatch count (one threshold's worth of hatches applies the multiplier once).
 */
export function totalBonus(state: BonusState, hatched: number, config: GameConfig): number {
    let sum = 0;
    for (const reward of state.rewards) {
        sum += reward;
    }
    return Math.floor((sum * config.bonusPointMultiplier * hatched) / BONUS_HATCH_THRESHOLD);
}
