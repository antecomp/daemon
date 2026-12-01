import { Accessor, createSignal } from "solid-js";
import { NavCoord, NavMap, NavPlayerPosition, Occupant } from "./tilenav.types";
import { createStore, type SetStoreFunction } from "solid-js/store";
import type createNav from "./createNav";

/** Map, player position, and occupancy state returned by {@link createNav}. */
export type NavState = {
    /** Mutable navigation map, cloned from the initial map. */
    navmap: NavMap,
    /** Updates the navigation map store. */
    setNm: SetStoreFunction<NavMap>,
    /** Moves to a tile or facing direction with an eased camera transition. Omitted values keep their current value. */
    moveTo: (tile?: NavCoord, facing?: number) => void;
    /** Moves to a tile or facing direction with an immediate camera cut. Omitted values keep their current value. */
    warpTo: (tile?: NavCoord, facing?: number) => void;
    /** Current player tile, facing, and whether the last change was a warp. */
    position: Accessor<NavPlayerPosition>,
    /** Occupies a tile, optionally handling bumps. Returns a function that releases the occupant. */
    occupy: (tile: Occupant['tile'], onBump?: Occupant['onBump']) => () => void;
    /** Whether a tile has any occupants. */
    isOccupied: (tile: NavCoord) => boolean,
    /** All occupants on a tile. */
    occupantsAt: (tile: NavCoord) => Occupant[]
}

/** Creates navigation state internally. Use {@link createNav} to set up navigation. */
export default function createNavState(init: NavMap): NavState {
    const [navmap, setNm] = createStore<NavMap>(structuredClone(init));

    const [occupants, setOccupants] = createSignal<Occupant[]>([]);

    const [position, setPosition] = createSignal<NavPlayerPosition>({
        tile: init.config.spawn,
        facing: init.config.spawnDirection,
        warped: true
    });

    // todo: get a feel for if you just want to combine these and have warp as a param.
    const moveTo = (tile: NavCoord = position().tile, facing = position().facing) => {
        setPosition({ tile, facing, warped: false });
    }

    const warpTo = (tile: NavCoord = position().tile, facing = position().facing) => {
        setPosition({ tile, facing, warped: true })
    }

    const occupy = (tile: Occupant['tile'], onBump?: Occupant['onBump']) => {
        const occupant: Occupant = { tile, onBump };
        setOccupants(prev => [...prev, occupant]);
        return () => {
            setOccupants(prev => {
                const idx = prev.indexOf(occupant);
                if (idx === -1) return prev;
                return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
            })
        }
    }

    const isOccupied = (tile: NavCoord) => occupants().some(o => o.tile === tile);
    const occupantsAt = (tile: NavCoord) => occupants().filter(o => o.tile === tile);

    return {
        navmap, setNm, moveTo, warpTo, position, 
        occupy, isOccupied, occupantsAt
    }
}
