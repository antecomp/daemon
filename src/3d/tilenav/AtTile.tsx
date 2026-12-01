import { createEffect, createMemo, onCleanup, ParentProps } from "solid-js";
import { NavCoord } from "./tilenav.types";
import { getWSPositionOfTile, navCoordToTuple, tupleToNavCoord } from "./tilenav.utils";
import { useNavContext } from "./navContext";
import type createNav from "./createNav";

/** Placement and interaction settings for {@link AtTile}. */
export interface AtTileProps extends ParentProps {
    /** Grid coordinate for the children. Fractional coordinates allow placement between tile centers. */
    pos: NavCoord,
    /** Whether this tile blocks player movement. Defaults to `true`. */
    occupying?: boolean,
    /** Called when the player attempts to move into this occupied tile. */
    onBump?: () => void,
    /** Called when keyboard navigation moves the player onto this tile. Use `occupying={false}` for an entry trigger. */
    onEnter?: () => void
}

/** Positions children at a navigation coordinate and optionally occupies the nearest tile.
 * Must be rendered inside the `Provider` returned by {@link createNav}. Children can offset their position as needed. 
 * Occupancy and entry checks round fractional `pos` coordinates to the nearest tile 
 * (i.e you can use fractions to position towards the edge of tiles).
 */
export default function AtTile(props: AtTileProps) {

    const nav = useNavContext();

    const tile = createMemo(() => tupleToNavCoord(
        navCoordToTuple(props.pos).map(Math.round) as [number, number]
    ));

    createEffect(() => {
        if (!(props.occupying ?? true)) return;
        const release = nav.state.occupy(tile(), () => props.onBump?.());
        onCleanup(release); // runs before each re-run and on unmount
    });

    onCleanup(nav.movement.addNavMovementListener(event => {
        if (event.type === 'move' && event.to === tile()) props.onEnter?.();
    }));

    return <lume-element3d
        align-point="0.5 0.5"
        position={getWSPositionOfTile(props.pos, nav.state.navmap).join(' ')}
    >
        {props.children}
    </lume-element3d>
}
