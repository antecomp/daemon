import { SparseRecord } from "@/shared/types/misc.types";
import { Direction, NavAction, NavActionEvent, NavCoord, NavTileMask } from "../tilenav/tilenav.types";
import { navCoordToTuple } from "../tilenav/tilenav.utils";
import { NavState } from "./createNavState";
import { onCleanup, onMount } from "solid-js";

const KEY_TO_ACTIONS: SparseRecord<string, NavAction[]> = {
    w: [NavAction.StepForward],
    s: [NavAction.StepBack],
    a: [NavAction.StrafeLeft],
    d: [NavAction.StrafeRight],
    q: [NavAction.TurnLeft],
    e: [NavAction.TurnRight]
} as const;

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

type ActionTiming = {
    initialDelay: number
    repeatInterval: number
}

const ACTION_TIMING = {
    [NavAction.StepForward]: { initialDelay: 400, repeatInterval: 330 },
    [NavAction.StepBack]: { initialDelay: 400, repeatInterval: 310 },
    [NavAction.StrafeLeft]: { initialDelay: 400, repeatInterval: 310 },
    [NavAction.StrafeRight]: { initialDelay: 400, repeatInterval: 310 },
    [NavAction.TurnLeft]: { initialDelay: 500, repeatInterval: 500 },
    [NavAction.TurnRight]: { initialDelay: 500, repeatInterval: 500 }
} as const satisfies Record<NavAction, ActionTiming>;

const normalizeDirection = (dir: number) => ((dir % 4) + 4) % 4 as Direction;

// TODO: Rename this, I don't like this name.
export default function createNavMovement(nav: NavState, blocked: () => boolean) {

    const heldActions = new Set<NavAction>();
    const nextAllowedTime = new Map<NavAction, number>();

    const listeners = new Set<(event: NavActionEvent) => void>();
    const addNavMovementListener = (listener: (event: NavActionEvent) => void) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    }

    const emit = (event: NavActionEvent) => {
        listeners.forEach(listener => listener(event));
    }


    function canTraverse(from: NavCoord, dir: Direction, to: NavCoord) {
        const current = nav.navmap.tiles[from];
        if (!current || (current.edges & dirEdge[dir])) return false;
        const target = nav.navmap.tiles[to];
        return !!target && target.active;
    }

    function tryMove(originDirection: Direction, towards: number) {
        const from = nav.position().tile;
        const targetDirection = normalizeDirection(originDirection + towards);
        const to = targetForDir(from, targetDirection);

        const traversable = canTraverse(from, targetDirection, to);
        const occupants = traversable ? nav.occupantsAt(to) : [];
        occupants.forEach(occ => occ.onBump?.());

        const success = traversable && occupants.length === 0;
        if (success) nav.moveTo(to);

        return { type: 'move' as const, origin: from, originDirection, target: to, success };
    }

    function performNavAction(action: NavAction) {
        if (blocked()) return;

        const { tile: origin, facing } = nav.position();
        const originDirection = normalizeDirection(facing);

        let event: Omit<Extract<NavActionEvent, {type: 'move'}>, 'action'> | undefined;

        switch (action) {
            case NavAction.TurnLeft:
                nav.moveTo(undefined, facing + 1);
                emit({ type: 'turn', action, origin, originDirection, targetDirection: normalizeDirection(facing + 1) });
                break;
            case NavAction.TurnRight:
                nav.moveTo(undefined, facing - 1);
                emit({ type: 'turn', action, origin, originDirection, targetDirection: normalizeDirection(facing - 1) });
                break;
            case NavAction.StepForward:
                event = tryMove(originDirection, 0);
                break;
            case NavAction.StrafeLeft:
                event = tryMove(originDirection, 1);
                break;
            case NavAction.StepBack:
                event = tryMove(originDirection, 2);
                break;
            case NavAction.StrafeRight:
                event = tryMove(originDirection, 3);
                break;
        }

        if (event) emit({ ...event, action });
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

    let raf: number | null = null;

    const loop = (now: number) => {
        for (const action of heldActions) {
            const allowedAt = nextAllowedTime.get(action);
            if (allowedAt === undefined) continue;

            if (now >= allowedAt) {
                performNavAction(action);
                const timing = ACTION_TIMING[action];
                nextAllowedTime.set(action, now + timing.repeatInterval);
            }
        }

        raf = requestAnimationFrame(loop);
    }

    onMount(() => {
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('keyup', handleKeyUp);
        raf = requestAnimationFrame(loop);
    });

    onCleanup(() => {
        document.removeEventListener('keydown', handleKeyDown);
        document.removeEventListener('keyup', handleKeyUp);
        if (raf !== null) {
            cancelAnimationFrame(raf);
            raf = null;
        }
        heldActions.clear();
        nextAllowedTime.clear();
    });

    return { addNavMovementListener }
}
