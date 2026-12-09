import { BONUS_EGG_COUNT, BONUS_EGG_TICKS } from '../game/bonus';
import type { BonusRound } from '../game/bonus';

/** The current egg's remaining bar as a whole percentage of its full length. */
export function bonusBarPercent(round: BonusRound): number {
    return Math.floor((round.ticksLeft / BONUS_EGG_TICKS) * 100);
}

/** One glyph per egg state: banked eggs full, the current egg marked, the rest empty. */
function eggGlyph(banked: boolean, current: boolean): string {
    if (banked) {
        return '●';
    }
    if (current) {
        return '◉';
    }
    return '○';
}

/** One glyph per egg of the round. */
function eggGlyphs(round: BonusRound): string {
    const glyphs: string[] = [];
    for (let egg = 0; egg < BONUS_EGG_COUNT; egg += 1) {
        const banked = egg < round.state.rewards.length;
        glyphs.push(eggGlyph(banked, egg === round.state.eggIndex));
    }
    return glyphs.join(' ');
}

function bankedTotal(round: BonusRound): number {
    let sum = 0;
    for (const reward of round.state.rewards) {
        sum += reward;
    }
    return sum;
}

/** A single overlay text row. */
function paragraph(text: string): HTMLElement {
    const row = document.createElement('p');
    row.textContent = text;
    return row;
}

/** The bonus-round overlay: egg sequence, shrinking timing bar, banked rewards and hints. */
export function bonusScreen(round: BonusRound): HTMLElement {
    const element = document.createElement('div');
    element.className = 'screen-overlay';
    const bar = document.createElement('div');
    bar.className = 'bonus-bar';
    bar.style.width = `${bonusBarPercent(round)}%`;
    const rows = ['Bonus Round!', eggGlyphs(round), `Banked ${bankedTotal(round)}`].map((text) => paragraph(text));
    element.replaceChildren(...rows, bar, paragraph('Space: hatch! Enter: skip'));
    return element;
}
