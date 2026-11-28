import { Accessor, createSignal } from "solid-js";
import { NavCoord, NavMap } from "../tilenav/tilenav.types";
import { createStore, type SetStoreFunction } from "solid-js/store";

export type NavState = {
    navmap: NavMap,
    setNm: SetStoreFunction<NavMap>,
    //occupy stuff todo
    moveTo: (tile?: NavCoord, facing?: number) => void;
    warpTo: (tile?: NavCoord, facing?: number) => void;
    position: Accessor<NavPlayerPosition>,
    // returns release function
    occupy: (tile: Occupant['tile'], onBump?: Occupant['onBump']) => () => void;
    isOccupied: (tile: NavCoord) => boolean,
    occupantsAt: (tile: NavCoord) => Occupant[]
}

export type NavPlayerPosition = {
    tile: NavCoord,
    facing: number,
    /** Whether to ease or jump to tile */
    warped?: boolean
}

export type Occupant = {
    tile: NavCoord,
    // todo: feel free to pass state into this if needed.
    onBump?: () => void
}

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