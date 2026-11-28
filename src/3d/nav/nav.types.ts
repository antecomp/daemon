import { Direction, NavCoord } from "../tilenav/tilenav.types";


export type NavPlayerPosition = {
    tile: NavCoord;
    facing: number;
    /** Whether to ease or jump to tile */
    warped?: boolean;
};

export type Occupant = {
    tile: NavCoord;
    // todo: feel free to pass state into this if needed.
    onBump?: () => void;
};

export enum NavAction {
    StepForward,
    StepBack,
    StrafeLeft,
    StrafeRight,
    TurnLeft,
    TurnRight
}

export type NavEvent =
    | { type: 'move'; from: NavCoord; to: NavCoord }
    | { type: 'blocked'; from: NavCoord; to: NavCoord; reason: 'terrain' | 'occupied' }
    | { type: 'turn'; fromFacing: Direction; toFacing: Direction };
