import { NavCoord } from "../tilenav/tilenav.types";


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
