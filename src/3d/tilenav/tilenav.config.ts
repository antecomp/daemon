import { SparseRecord } from "@/shared/types/misc.types";
import { NavAction } from "./tilenav.types";

/** Timing values, in milliseconds, used when repeating a navigation action. */
type ActionTiming = {
    initialDelay: number;
    repeatInterval: number;
};

/** Maps keyboard keys to the navigation actions they trigger. */
export const KEY_TO_ACTIONS: SparseRecord<string, NavAction[]> = {
    w: [NavAction.StepForward],
    s: [NavAction.StepBack],
    a: [NavAction.StrafeLeft],
    d: [NavAction.StrafeRight],
    q: [NavAction.TurnLeft],
    e: [NavAction.TurnRight]
} as const;

/** Sets the initial repeat delay and repeat interval for each navigation action. */
export const ACTION_TIMING = {
    [NavAction.StepForward]: { initialDelay: 400, repeatInterval: 330 },
    [NavAction.StepBack]: { initialDelay: 400, repeatInterval: 310 },
    [NavAction.StrafeLeft]: { initialDelay: 400, repeatInterval: 310 },
    [NavAction.StrafeRight]: { initialDelay: 400, repeatInterval: 310 },
    [NavAction.TurnLeft]: { initialDelay: 500, repeatInterval: 500 },
    [NavAction.TurnRight]: { initialDelay: 500, repeatInterval: 500 }
} as const satisfies Record<NavAction, ActionTiming>;
