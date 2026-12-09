import type { MenuField } from './game/menu';
import type { Phase } from './contracts/types';
import type { Shell } from './shell/session';
import { bonusScreen } from './render/bonus-view';

function overlay(lines: readonly string[]): HTMLElement {
    const element = document.createElement('div');
    element.className = 'screen-overlay';
    const rows = lines.map((line) => {
        const row = document.createElement('p');
        row.textContent = line;
        return row;
    });
    element.replaceChildren(...rows);
    return element;
}

const PLAYER_LABELS: Readonly<Record<number, string>> = { 1: '1P', 2: '2P' };

function titleScreen(shell: Shell): HTMLElement {
    return overlay(['STACK ROUTING', `← ${PLAYER_LABELS[shell.playerChoice]} →`, 'Enter: start']);
}

/** One menu row: the active field carries a marker. */
function fieldLine(field: MenuField, label: string, active: MenuField): string {
    if (field === active) {
        return `▸ ${label}`;
    }
    return `  ${label}`;
}

function menuScreen(shell: Shell): HTMLElement {
    const { menu, menuField } = shell;
    const rows: readonly (readonly [MenuField, string])[] = [
        ['level', `Level ${menu.level}`],
        ['mode', `Mode ${menu.mode}`],
        ['speed', `Speed ${menu.speed}`],
        ['music', `Music ${String(menu.music)}`]
    ];
    const lines = rows.map(([field, label]) => fieldLine(field, label, menuField));
    return overlay([...lines, '↑: field · ← →: adjust', 'Enter: confirm']);
}

function readyScreen(shell: Shell): HTMLElement {
    return overlay([`Stage ${shell.stage}`, 'Enter: play']);
}

function stageClearScreen(shell: Shell): HTMLElement {
    return overlay([`Stage ${shell.stage} clear!`, `Score ${shell.score.score}`, 'Enter: next stage']);
}

function gameOverScreen(shell: Shell): HTMLElement {
    return overlay(['Game Over', `Score ${shell.score.score}`]);
}

function matchResultScreen(shell: Shell): HTMLElement {
    if (shell.versus.type === 'some') {
        const { tokens } = shell.versus.value;
        return overlay(['Match Over', `Tokens ${tokens.left} : ${tokens.right}`]);
    }
    return overlay(['Match Over']);
}

/** The bonus-round overlay, or a placeholder when no round is running. */
function bonusRoundScreen(shell: Shell): HTMLElement {
    if (shell.bonus.type === 'some') {
        return bonusScreen(shell.bonus.value);
    }
    return overlay(['Bonus Round']);
}

const SCREENS: Readonly<Record<Phase, (shell: Shell) => HTMLElement>> = {
    'bonus-round': bonusRoundScreen,
    'game-over': gameOverScreen,
    'match-result': matchResultScreen,
    menu: menuScreen,
    paused: () => overlay(['Paused']),
    playing: () => overlay([]),
    ready: readyScreen,
    'round-result': () => overlay(['Round Over', 'Enter: next round']),
    'stage-clear': stageClearScreen,
    title: titleScreen
};

/** The overlay a phase shows, or none while playing (spec §13). */
export function screenFor(shell: Shell, phase: Phase): HTMLElement {
    return SCREENS[phase](shell);
}

/** The last key rendered into each root, so unchanged screens are not rebuilt every frame. */
const rendered = new WeakMap<HTMLElement, string>();

/** The versus token score for the key, or a marker when no match is running. */
function tokensKey(shell: Shell): string {
    if (shell.versus.type === 'none') {
        return 'none';
    }
    const { tokens } = shell.versus.value;
    return `${tokens.left}:${tokens.right}`;
}

/** The bonus round's bar position for the key, or a marker when no round is running. */
function bonusKey(shell: Shell): string {
    if (shell.bonus.type === 'none') {
        return 'none';
    }
    const { state, ticksLeft } = shell.bonus.value;
    return `${state.eggIndex}:${state.rewards.length}:${ticksLeft}`;
}

/** Everything the overlay shows; a change in any part means the screen needs a rebuild. */
function screenKey(shell: Shell): string {
    return [
        shell.app.phase,
        shell.stage,
        shell.score.score,
        shell.playerChoice,
        shell.menu.level,
        shell.menu.mode,
        shell.menu.speed,
        shell.menu.music,
        shell.menuField,
        tokensKey(shell),
        bonusKey(shell)
    ].join('|');
}

/** Renders the phase overlay into the screens root; empty while playing (render-only). */
export function renderScreens(root: HTMLElement, shell: Shell): void {
    const key = screenKey(shell);
    if (rendered.get(root) === key) {
        return;
    }
    rendered.set(root, key);
    if (shell.app.phase === 'playing') {
        root.replaceChildren();
        return;
    }
    root.replaceChildren(screenFor(shell, shell.app.phase));
}
