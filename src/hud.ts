import { none, some } from './utils/result';
import type { Option } from './utils/result';
import type { Shell } from './shell/session';

/** What the HUD shows: the solo counters, plus the match score in a versus session. */
export type HudModel = Readonly<{
    hatched: number;
    level: number;
    round: Option<number>;
    score: number;
    stage: number;
    tokens: Option<Readonly<{ left: number; right: number }>>;
}>;

/** Reads the HUD model out of the shell state (render-only). */
export function hudModel(shell: Shell): HudModel {
    if (shell.versus.type === 'some') {
        const versus = shell.versus.value;
        return {
            hatched: versus.left.score.hatched + versus.right.score.hatched,
            level: versus.left.progression.level,
            round: some(versus.round),
            score: versus.left.score.score,
            stage: shell.stage,
            tokens: some(versus.tokens)
        };
    }
    return {
        hatched: shell.score.hatched,
        level: shell.progression.level,
        round: none(),
        score: shell.score.score,
        stage: shell.stage,
        tokens: none()
    };
}

/** The last model rendered into each HUD root, so unchanged HUDs are not rebuilt every frame. */
const rendered = new WeakMap<HTMLElement, string>();

function stat(label: string, value: number): HTMLElement {
    const element = document.createElement('div');
    element.className = 'hud-stat';
    element.textContent = `${label} ${value}`;
    return element;
}

/** The round number for the key, or a marker outside versus. */
function roundKey(model: HudModel): string {
    if (model.round.type === 'some') {
        return String(model.round.value);
    }
    return 'none';
}

/** The token score for the key, or a marker outside versus. */
function tokensKey(model: HudModel): string {
    if (model.tokens.type === 'some') {
        return `${model.tokens.value.left}:${model.tokens.value.right}`;
    }
    return 'none';
}

/** Everything the HUD shows; a change in any part means the HUD needs a rebuild. */
function hudKey(model: HudModel): string {
    return [model.score, model.level, model.hatched, roundKey(model), tokensKey(model)].join('|');
}

function tokensStat(tokens: Readonly<{ left: number; right: number }>): HTMLElement {
    const element = document.createElement('div');
    element.className = 'hud-stat hud-tokens';
    element.textContent = `Tokens ${tokens.left} : ${tokens.right}`;
    return element;
}

/** The versus-only stats: round number and token score. */
function versusStats(model: HudModel): HTMLElement[] {
    const stats: HTMLElement[] = [];
    if (model.round.type === 'some') {
        stats.push(stat('Round', model.round.value));
    }
    if (model.tokens.type === 'some') {
        stats.push(tokensStat(model.tokens.value));
    }
    return stats;
}

/** Renders the score/level/hatched/tokens overlay (render-only; no game rules). */
export function renderHud(hud: HTMLElement, model: HudModel): void {
    const key = hudKey(model);
    if (rendered.get(hud) === key) {
        return;
    }
    rendered.set(hud, key);
    hud.replaceChildren(
        stat('Score', model.score),
        stat('Level', model.level),
        stat('Hatched', model.hatched),
        ...versusStats(model)
    );
}
