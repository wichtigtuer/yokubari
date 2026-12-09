import type { BoardState, FallingObject, StackItem } from '../contracts/types';
import { columnX, fallingPlacements, fallingY, rowY, stackPlacements, syncBoardView } from './board-view';
import { describe, expect, it } from 'vite-plus/test';
import { GAME_CONFIG } from '../contracts/config';
import { toObjectId } from '../contracts/types';

const boardWith = (columns: readonly (readonly StackItem[])[], falling: readonly FallingObject[]): BoardState => ({
    columns,
    fallAccumulator: 0,
    falling,
    nextObjectId: 0,
    pending: []
});

describe('columnX', () => {
    it('centers the four columns symmetrically around zero', () => {
        // Arrange / act
        const positions = [0, 1, 2, 3].map((column) => columnX(column, GAME_CONFIG));

        // Assert: ascending, and the outer pair mirrors around the middle
        expect(positions[0]).toBeLessThan(positions[1]);
        expect(positions[1]).toBeLessThan(positions[2]);
        expect(positions[2]).toBeLessThan(positions[3]);
        expect(positions[0]).toBeCloseTo(-positions[3]);
        expect(positions[1]).toBeCloseTo(-positions[2]);
    });
});

describe('rowY and fallingY', () => {
    it('stack the rows upward with the bottom row resting on the tray', () => {
        // Arrange / act / assert
        expect(rowY(0)).toBeGreaterThan(0);
        expect(rowY(1) - rowY(0)).toBeCloseTo(rowY(2) - rowY(1));
        expect(fallingY(7.25)).toBeGreaterThan(rowY(7));
    });
});

describe('stackPlacements', () => {
    it('maps every resting item bottom-up with its column and row', () => {
        // Arrange
        const board = boardWith([['base', 'm0'], [], ['m2'], []], []);

        // Act
        const placements = stackPlacements(board, GAME_CONFIG);

        // Assert
        expect(placements.map(({ column, kind, row }) => ({ column, kind, row }))).toEqual([
            { column: 0, kind: 'base', row: 0 },
            { column: 0, kind: 'm0', row: 1 },
            { column: 2, kind: 'm2', row: 0 }
        ]);
        expect(placements[0].position).toEqual([columnX(0, GAME_CONFIG), rowY(0), 0]);
    });
});

describe('fallingPlacements', () => {
    it('maps falling objects to their fractional altitude, keeping ids stable', () => {
        // Arrange
        const falling: FallingObject[] = [
            { column: 1, id: toObjectId(9), kind: 'cap', y: 8 },
            { column: 3, id: toObjectId(10), kind: 'm3', y: 5.5 }
        ];
        const board = boardWith([[], [], [], []], falling);

        // Act
        const placements = fallingPlacements(board, GAME_CONFIG);

        // Assert
        expect(placements).toEqual([
            { id: toObjectId(9), kind: 'cap', position: [columnX(1, GAME_CONFIG), fallingY(8), 0] },
            { id: toObjectId(10), kind: 'm3', position: [columnX(3, GAME_CONFIG), fallingY(5.5), 0] }
        ]);
    });
});

const reuseBoard = (): BoardState =>
    boardWith([['m0'], [], [], []], [{ column: 1, id: toObjectId(9), kind: 'cap', y: 8 }]);

const descendedBoard = (): BoardState =>
    boardWith([['base'], [], [], []], [{ column: 1, id: toObjectId(9), kind: 'cap', y: 6 }]);

describe('syncBoardView', () => {
    it('reuses named elements across syncs instead of rebuilding them (no flicker)', () => {
        // Arrange: a board with one resting item and one falling object
        const root = document.createElement('div');
        syncBoardView(root, reuseBoard(), GAME_CONFIG);
        const fallingElement = root.querySelector('pc-entity[name="falling-9"]');
        const stackElement = root.querySelector('pc-entity[name="stack-0-0"]');

        // Act: sync a second state where the object descended and the stack kind changed
        syncBoardView(root, descendedBoard(), GAME_CONFIG);

        // Assert: same element instances, position and material updated in place
        expect(root.querySelector('pc-entity[name="falling-9"]')).toBe(fallingElement);
        expect(fallingElement?.getAttribute('position')).toBe(`${columnX(1, GAME_CONFIG)} ${fallingY(6)} 0`);
        expect(root.querySelector('pc-entity[name="stack-0-0"]')).toBe(stackElement);
        expect(stackElement?.querySelector('pc-render')?.getAttribute('material')).toBe('mat-base');
    });

    it('removes stale placements and appends new ones', () => {
        // Arrange
        const first = boardWith([['m0'], ['m1'], [], []], []);
        const root = document.createElement('div');
        syncBoardView(root, first, GAME_CONFIG);

        // Act: one column emptied, a new falling object arrives
        const second = boardWith([['m0'], [], [], []], [{ column: 2, id: toObjectId(3), kind: 'm2', y: 8 }]);
        syncBoardView(root, second, GAME_CONFIG);

        // Assert
        expect(root.querySelector('pc-entity[name="stack-1-0"]')).toBeNull();
        expect(root.querySelector('pc-entity[name="falling-3"]')).not.toBeNull();
        expect(root.querySelector('pc-entity[name="stack-0-0"]')).not.toBeNull();
    });
});
