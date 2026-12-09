import { actionForKey, attachInput } from './input';
import { describe, expect, it } from 'vite-plus/test';

import type { InputAction } from './input';

describe('actionForKey', () => {
    it('maps the literal space key to swap (KeyboardEvent.key, not event.code)', () => {
        // Arrange / act
        const action = actionForKey(' ');

        // Assert
        expect(action).toEqual({ type: 'some', value: 'swap' });
    });

    it('maps the arrows and Enter, and rejects unknown keys', () => {
        // Arrange / act / assert
        expect(actionForKey('ArrowLeft')).toEqual({ type: 'some', value: 'cursor-left' });
        expect(actionForKey('ArrowRight')).toEqual({ type: 'some', value: 'cursor-right' });
        expect(actionForKey('ArrowUp')).toEqual({ type: 'some', value: 'menu-field' });
        expect(actionForKey('ArrowDown')).toEqual({ type: 'some', value: 'soft-drop' });
        expect(actionForKey('Enter')).toEqual({ type: 'some', value: 'start' });
        expect(actionForKey('q')).toEqual({ type: 'none' });
    });
});

describe('attachInput', () => {
    it('fires one action per press and ignores OS key repeat for discrete keys', () => {
        // Arrange
        const actions: InputAction[] = [];
        const detach = attachInput(globalThis.window, {
            onAction: (action) => {
                actions.push(action);
            },
            onSoftDrop: () => {
                // Ignored in this test
            }
        });

        // Act: one real press, two auto-repeat presses, one release-ish press again
        globalThis.window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
        globalThis.window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true }));
        globalThis.window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true }));

        // Assert
        expect(actions).toEqual(['swap']);
        detach();
    });

    it('reports soft drop as held state on keydown and keyup', () => {
        // Arrange
        const states: boolean[] = [];
        const detach = attachInput(globalThis.window, {
            onAction: () => {
                // Ignored in this test
            },
            onSoftDrop: (active) => {
                states.push(active);
            }
        });

        // Act
        globalThis.window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', repeat: true }));
        globalThis.window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowDown' }));

        // Assert: repeat still reports held (soft drop tracks state, not presses)
        expect(states).toEqual([true, false]);
        detach();
    });
});
