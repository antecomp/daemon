import { createEffect, createMemo, onCleanup, ParentProps } from "solid-js";
import { NavCoord } from "../tilenav/tilenav.types";
import { getWSPositionOfTile, navCoordToTuple, tupleToNavCoord } from "../tilenav/tilenav.utils";
import { useNavContext } from "./navContext";

// Hey! Just make the children offset their y to get the height right. Don't make it the responsibility here.
// Also note that you can totally do half tiles (i.e 0.5,0.5) to move within the tile dimensions here!
interface AtTileProps extends ParentProps {
    pos: NavCoord,
    occupying?: boolean,
    onBump?: () => void,
    onEnter?: () => void
}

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
