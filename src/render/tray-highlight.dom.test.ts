import { TRAY_ACTIVE_MATERIAL, TRAY_MATERIAL, trayMaterials } from './tray-highlight';
import { describe, expect, it } from 'vite-plus/test';
import { none, some } from '../utils/result';
import { GAME_CONFIG } from '../contracts/config';

describe('trayMaterials', () => {
    it('lights exactly the two trays of the cursor pair', () => {
        // Arrange / act
        const materials = trayMaterials(some(1), GAME_CONFIG);

        // Assert: columns 1 and 2 glow, the outer trays rest
        expect(materials).toEqual([TRAY_MATERIAL, TRAY_ACTIVE_MATERIAL, TRAY_ACTIVE_MATERIAL, TRAY_MATERIAL]);
    });

    it('lights the rightmost pair at the clamped edge', () => {
        // Arrange / act
        const materials = trayMaterials(some(2), GAME_CONFIG);

        // Assert
        expect(materials).toEqual([TRAY_MATERIAL, TRAY_MATERIAL, TRAY_ACTIVE_MATERIAL, TRAY_ACTIVE_MATERIAL]);
    });

    it('rests every tray when no pair is active', () => {
        // Arrange / act
        const materials = trayMaterials(none(), GAME_CONFIG);

        // Assert
        expect(materials).toEqual([TRAY_MATERIAL, TRAY_MATERIAL, TRAY_MATERIAL, TRAY_MATERIAL]);
    });
});
