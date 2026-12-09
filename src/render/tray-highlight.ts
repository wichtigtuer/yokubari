import type { CursorPair } from '../contracts/types';
import type { GameConfig } from '../contracts/config';
import type { Option } from '../utils/result';

/** The material every tray rests in. */
export const TRAY_MATERIAL = 'mat-tray';

/** The material the two trays of the active swap pair glow in (spec §5). */
export const TRAY_ACTIVE_MATERIAL = 'mat-tray-active';

/** One tray's material: active when the tray is one of the cursor pair, base otherwise. */
function trayMaterial(column: number, cursor: CursorPair): string {
    if (column === cursor || column === cursor + 1) {
        return TRAY_ACTIVE_MATERIAL;
    }
    return TRAY_MATERIAL;
}

/** The material id per tray: the pair under the cursor glows, the rest stay base. */
export function trayMaterials(cursor: Option<CursorPair>, config: GameConfig): readonly string[] {
    if (cursor.type === 'none') {
        return Array.from({ length: config.columns }, () => TRAY_MATERIAL);
    }
    const materials: string[] = [];
    for (let column = 0; column < config.columns; column += 1) {
        materials.push(trayMaterial(column, cursor.value));
    }
    return materials;
}

/** Lights the two trays under the cursor pair; every other tray keeps the base material. */
export function syncTrayHighlight(root: HTMLElement, cursor: Option<CursorPair>, config: GameConfig): void {
    for (const [column, material] of trayMaterials(cursor, config).entries()) {
        const tray = root.querySelector(`pc-entity[name="tray-${column}"]`);
        const render = tray?.querySelector('pc-render');
        if (render && render.getAttribute('material') !== material) {
            render.setAttribute('material', material);
        }
    }
}
