import {
    BONUS_EGG_TICKS,
    advanceBonusEgg,
    bonusEligible,
    createBonusRound,
    isBonusFinished,
    pressBonus,
    totalBonus
} from '../game/bonus';
import type { BonusRound, BonusState } from '../game/bonus';
import { none, some } from '../utils/result';
import type { AppEvent } from '../game/phases';
import { GAME_CONFIG } from '../contracts/config';
import type { Shell } from './session';
import { transition } from '../game/phases';

/** Applies a phase-graph event; illegal transitions simply do nothing. */
function applyEvent(shell: Shell, event: AppEvent): void {
    const next = transition(shell.app, event, GAME_CONFIG);
    if (next.type === 'ok') {
        shell.app = next.value;
    }
}

/** Offers the bonus round after an eligible endless game over (spec §12.1 extras). */
export function maybeEnterBonus(shell: Shell): void {
    if (!bonusEligible(shell.score.hatched, GAME_CONFIG)) {
        return;
    }
    applyEvent(shell, { type: 'enter-bonus' });
    if (shell.app.phase === 'bonus-round') {
        shell.bonus = some(createBonusRound());
    }
}

/** The round is done: award the scaled total and return to the final game-over screen. */
function finishBonus(shell: Shell, state: BonusState): void {
    shell.score = { ...shell.score, score: shell.score.score + totalBonus(state, shell.score.hatched, GAME_CONFIG) };
    shell.bonus = none();
    shell.dirty = true;
    applyEvent(shell, { type: 'advance' });
}

/** One bonus-round tick: shrink the bar; on expiry bank the egg, and finish after the fourth. */
export function stepBonus(shell: Shell, round: BonusRound): void {
    if (round.ticksLeft > 1) {
        shell.bonus = some({ ...round, ticksLeft: round.ticksLeft - 1 });
        shell.dirty = true;
        return;
    }
    const state = advanceBonusEgg(round.state, GAME_CONFIG);
    if (isBonusFinished(state)) {
        finishBonus(shell, state);
        return;
    }
    shell.bonus = some({ state, ticksLeft: BONUS_EGG_TICKS });
    shell.dirty = true;
}

/** Start during the bonus round: skip it; the endless score already stands (spec §12.1 extras). */
export function skipBonus(shell: Shell): void {
    shell.bonus = none();
    shell.dirty = true;
    applyEvent(shell, { type: 'advance' });
}

/** A Swap press on the current egg: inside the window it banks the upgraded tier. */
export function pressBonusEgg(shell: Shell, round: BonusRound): void {
    const pressed = pressBonus(round.state, GAME_CONFIG);
    shell.bonus = some({ ...round, state: pressed.state });
    shell.dirty = true;
}
