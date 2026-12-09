import { advanceRamp, batchSpawned, registerFallen } from '../game/progression';
import type { FallContext } from '../game/gravity';
import { GAME_CONFIG } from '../contracts/config';
import type { Progression } from '../contracts/types';
import type { Shell } from './session';

/** The fall context for the solo board: input flags plus what the progression armed. */
export function soloContext(shell: Shell): FallContext {
    return {
        batchSize: shell.progression.pendingBatchSize,
        level: shell.progression.level,
        rampCounter: shell.progression.rampCounter,
        softDrop: shell.softDrop,
        speedMode: shell.menu.speed
    };
}

/** The progression after a tick: count landings, ramp up, and consume an armed level-up batch. */
export function settleProgression(
    progression: Progression,
    result: Readonly<{ events: readonly { type: string }[]; landedCount: number }>
): Progression {
    const counted = registerFallen(progression, result.landedCount, GAME_CONFIG);
    const ramped = advanceRamp(counted, GAME_CONFIG);
    if (result.events.some((event) => event.type === 'batch-spawned')) {
        return batchSpawned(ramped, GAME_CONFIG);
    }
    return ramped;
}
