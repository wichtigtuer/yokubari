import {
    BONUS_EGG_COUNT,
    BONUS_HATCH_THRESHOLD,
    advanceBonusEgg,
    bonusEligible,
    createBonusState,
    isBonusFinished,
    pressBonus,
    totalBonus
} from './bonus';
import { describe, expect, it } from 'vite-plus/test';
import type { BonusState } from './bonus';
import { GAME_CONFIG } from '../contracts/config';

const disabledConfig = { ...GAME_CONFIG, bonusEnabled: false };

const pressAndAdvance = (state: BonusState): BonusState =>
    advanceBonusEgg(pressBonus(state, GAME_CONFIG).state, GAME_CONFIG);

describe('bonusEligible', () => {
    it('offers the round at exactly the hatch threshold', () => {
        expect(bonusEligible(BONUS_HATCH_THRESHOLD, GAME_CONFIG)).toBe(true);
    });

    it('refuses the round one hatch below the threshold', () => {
        expect(bonusEligible(BONUS_HATCH_THRESHOLD - 1, GAME_CONFIG)).toBe(false);
    });

    it('refuses the round when the config flag disables it', () => {
        expect(bonusEligible(BONUS_HATCH_THRESHOLD, disabledConfig)).toBe(false);
    });
});

describe('pressBonus', () => {
    it('upgrades the egg one tier when the window is open', () => {
        const pressed = pressBonus(createBonusState(), GAME_CONFIG);
        expect(pressed.reward).toBe(GAME_CONFIG.hatchTiers[1].points);
        expect(pressed.state.windowOpen).toBe(false);
        expect(pressed.state.rewards).toEqual([GAME_CONFIG.hatchTiers[1].points]);
    });

    it('earns nothing once the window has closed', () => {
        const pressed = pressBonus(createBonusState(), GAME_CONFIG);
        const again = pressBonus(pressed.state, GAME_CONFIG);
        expect(again.reward).toBe(0);
        expect(again.state).toEqual(pressed.state);
    });
});

describe('advanceBonusEgg', () => {
    it('banks the base tier for an unpressed egg and reopens the next window', () => {
        const advanced = advanceBonusEgg(createBonusState(), GAME_CONFIG);
        expect(advanced).toEqual({ eggIndex: 1, rewards: [GAME_CONFIG.hatchTiers[0].points], windowOpen: true });
    });

    it('keeps the pressed reward when the egg was pressed', () => {
        const pressed = pressBonus(createBonusState(), GAME_CONFIG);
        const advanced = advanceBonusEgg(pressed.state, GAME_CONFIG);
        expect(advanced.rewards).toEqual([GAME_CONFIG.hatchTiers[1].points]);
        expect(advanced.eggIndex).toBe(1);
    });

    it('finishes after the fourth egg with the window shut', () => {
        let state = createBonusState();
        for (let egg = 0; egg < BONUS_EGG_COUNT; egg += 1) {
            state = advanceBonusEgg(state, GAME_CONFIG);
        }
        expect(isBonusFinished(state)).toBe(true);
        expect(state.windowOpen).toBe(false);
        expect(state.rewards).toHaveLength(BONUS_EGG_COUNT);
    });
});

describe('totalBonus', () => {
    it('scales the banked rewards by the multiplier and the hatch count', () => {
        let state = createBonusState();
        for (let egg = 0; egg < BONUS_EGG_COUNT; egg += 1) {
            state = pressAndAdvance(state);
        }
        const expected =
            (GAME_CONFIG.hatchTiers[1].points * BONUS_EGG_COUNT * GAME_CONFIG.bonusPointMultiplier * 12) / 10;
        expect(totalBonus(state, 12, GAME_CONFIG)).toBe(Math.floor(expected));
    });

    it('is zero before any egg has banked a reward', () => {
        expect(totalBonus(createBonusState(), BONUS_HATCH_THRESHOLD, GAME_CONFIG)).toBe(0);
    });
});
