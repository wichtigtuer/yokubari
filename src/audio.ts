import { err, ok } from './utils/result';
import type { GameConfig } from './contracts/config';
import type { MusicChoice } from './game/menu';
import type { Result } from './utils/result';

/** Why a music selection failed; the caller logs it and stays silent (spec §12.1 extras). */
export type AudioError = Readonly<{ reason: 'play-failed' | 'unknown-track'; track: MusicChoice }>;

/** The menu music player: three looping HTMLAudio tracks or off, presentation only. */
export type MusicPlayer = Readonly<{
    pause: () => void;
    resume: () => void;
    select: (track: MusicChoice) => Result<true, AudioError>;
}>;

/** Placeholder tracks live in public/, so they keep their relative URL in any base folder. */
function trackUrl(track: number): string {
    return `./audio/track-${track}.wav`;
}

function reportFailure(track: number): void {
    console.warn(`music track ${String(track)} unavailable; staying silent`);
}

/**
 * Creates the menu music player. `off` loads nothing; numeric tracks lazily create one looping
 * HTMLAudio element each. A missing file or a blocked autoplay rejects the play promise, which is
 * caught and logged — the game never crashes over music (spec §12.1 extras).
 */
export function createMusicPlayer(config: GameConfig): MusicPlayer {
    const elements = new Map<number, HTMLAudioElement>();
    let current: MusicChoice = 'off';

    function elementFor(track: number): HTMLAudioElement {
        const existing = elements.get(track);
        if (existing) {
            return existing;
        }
        const element = new Audio(trackUrl(track));
        element.loop = true;
        elements.set(track, element);
        return element;
    }

    function play(track: number): void {
        const attempt = elementFor(track).play();
        attempt.catch(() => {
            reportFailure(track);
        });
    }

    function stopAll(): void {
        for (const element of elements.values()) {
            element.pause();
        }
    }

    function select(track: MusicChoice): Result<true, AudioError> {
        if (track !== 'off' && track >= config.musicTrackCount) {
            return err({ reason: 'unknown-track', track });
        }
        stopAll();
        current = track;
        if (track !== 'off') {
            play(track);
        }
        return ok(true);
    }

    function resume(): void {
        if (current !== 'off') {
            play(current);
        }
    }

    return { pause: stopAll, resume, select };
}
