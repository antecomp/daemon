import { Direction, NavAction, NavCoord, NavEvent, NavTileMask } from "./tilenav.types";
import { navCoordToTuple } from "./tilenav.utils";
import { NavState } from "./createNavState";
import { onCleanup, onMount } from "solid-js";
import { ACTION_TIMING, KEY_TO_ACTIONS } from "./tilenav.config";
import type createNav from "./createNav";

// Directions -> Tile Deltas
const dirDX = [0, -1, 0, 1];
const dirDZ = [-1, 0, 1, 0];

// Index corresponds to Direction Enum.
const dirEdge = [
    NavTileMask.EDGE_UP,
    NavTileMask.EDGE_LEFT,
    NavTileMask.EDGE_DOWN,
    NavTileMask.EDGE_RIGHT
];

const targetForDir = (tile: NavCoord, dir: Direction): NavCoord => {
    const [tx, tz] = navCoordToTuple(tile);
    const nx = tx + dirDX[dir];
    const nz = tz + dirDZ[dir];
    return `${nx},${nz}` as NavCoord;
};

const normalizeDirection = (dir: number) => ((dir % 4) + 4) % 4 as Direction;

/** Handles keyboard navigation and movement events internally. Use {@link createNav} to set up navigation. */
export default function createNavMovement(nav: NavState, blocked: () => boolean) {

    const heldActions = new Set<NavAction>();
    const nextAllowedTime = new Map<NavAction, number>();

    const listeners = new Set<(event: NavEvent) => void>();
    /** Subscribes to navigation events. Returns a function to remove the listener. */
    const addNavMovementListener = (listener: (event: NavEvent) => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    }

    const emit = (event: NavEvent) => {
        // Copy, so listeners added during this event don't also receive it.
        [...listeners].forEach(listener => listener(event));
    }


    function canTraverse(from: NavCoord, dir: Direction, to: NavCoord) {
        const current = nav.navmap.tiles[from];
        if (!current || (current.edges & dirEdge[dir])) return false;
        const target = nav.navmap.tiles[to];
        return !!target && target.active;
    }

    function step(offset: number): NavEvent {
        const { tile: from, facing } = nav.position();
        const dir = normalizeDirection(facing + offset);
        const to = targetForDir(from, dir);

        if (!canTraverse(from, dir, to)) {
            return { type: 'blocked', from, to, reason: 'terrain' };
        }

        const occupants = nav.occupantsAt(to);
        if (occupants.length > 0) {
            occupants.forEach(occ => occ.onBump?.());
            return { type: 'blocked', from, to, reason: 'occupied' };
        }

        nav.moveTo(to);
        return { type: 'move', from, to };
    }

    function turn(delta: 1 | -1): NavEvent {
        const { facing } = nav.position();
        const next = facing + delta; // stays unwrapped so the camera yaw eases the short way
        nav.moveTo(undefined, next);
        return { type: 'turn', fromFacing: normalizeDirection(facing), toFacing: normalizeDirection(next) };
    }

    function resolveAction(action: NavAction): NavEvent {
        switch (action) {
            case NavAction.StepForward: return step(0);
            case NavAction.StrafeLeft: return step(1);
            case NavAction.StepBack: return step(2);
            case NavAction.StrafeRight: return step(3);
            case NavAction.TurnLeft: return turn(1);
            case NavAction.TurnRight: return turn(-1);
        }
    }

    function performNavAction(action: NavAction) {
        if (!blocked()) emit(resolveAction(action));
    }

    function handleKeyDown(e: KeyboardEvent) {
        const key = e.key.toLocaleLowerCase();

        if (e.repeat) return; // Ignore OS's repeat.

        const actions = KEY_TO_ACTIONS[key];
        if (!actions) return;

        const now = performance.now();

        for (const action of actions) {
            heldActions.add(action);
            // always run irregardless of timing on keydown
            performNavAction(action);
            // schedule first repeat after initialDelay
            const timing = ACTION_TIMING[action];
            nextAllowedTime.set(action, now + timing.initialDelay);
        }
    };

    function handleKeyUp(e: KeyboardEvent) {
        const key = e.key.toLocaleLowerCase();
        const actions = KEY_TO_ACTIONS[key];
        if (!actions) return;

        for (const action of actions) {
            heldActions.delete(action);
            nextAllowedTime.delete(action);
        }
    };

    function onBlur() {
        heldActions.clear();
        nextAllowedTime.clear();
    }

    let raf: number | null = null;

    const loop = (now: number) => {
        // Schedule first, so a throwing listener or onBump can't kill the loop.
        raf = requestAnimationFrame(loop);

        for (const action of heldActions) {
            const allowedAt = nextAllowedTime.get(action);
            if (allowedAt === undefined) continue;

            if (now >= allowedAt) {
                performNavAction(action);
                const timing = ACTION_TIMING[action];
                nextAllowedTime.set(action, now + timing.repeatInterval);
            }
        }
    }

    onMount(() => {
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('keyup', handleKeyUp);
        window.addEventListener('blur', onBlur)
        raf = requestAnimationFrame(loop);
    });

    onCleanup(() => {
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('keyup', handleKeyUp);
        window.removeEventListener('blur', onBlur);
        if (raf !== null) {
            cancelAnimationFrame(raf);
            raf = null;
        }
        heldActions.clear();
        nextAllowedTime.clear();
    });

    return { addNavMovementListener }
}
