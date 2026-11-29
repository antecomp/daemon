import { createMemo, For, Show } from "solid-js";
import { NavCoord, NavTileMask } from "../tilenav/tilenav.types";
import { navCoordToTuple } from "../tilenav/tilenav.utils";
import needle from '../tilenav/assets/needle.png';
import '../tilenav/nav-compass.css';
import { useNavContext } from "./navContext";
import { dialogueOngoing } from "@/core/dialogue/dialogueSession";

const EDGE_BORDER = "dashed white 1px";

const COMPASS_SPAN = 4;
const COMPASS_WIDTH = 1 + (2 * COMPASS_SPAN);

/**
 * Renders a compact navigational compass/minimap centered on the current navigation tile,
 * plus a rotating needle indicating the direction the player is facing.
 * Must be inside a nav Provider.
 */
export default function NavCompass() {

    const nav = useNavContext();

    const gridTiles = createMemo(() => {
        const [cx, cz] = navCoordToTuple(nav.state.position().tile);

        const out: {
            exists: boolean
            isCenter: boolean
            borderMask: number
            occupied: boolean
        }[] = [];

        for (let dz = -COMPASS_SPAN; dz <= COMPASS_SPAN; dz++) {
            for (let dx = -COMPASS_SPAN; dx <= COMPASS_SPAN; dx++) {
                const coord: NavCoord = `${cx + dx},${cz + dz}`;
                const tileData = nav.state.navmap.tiles[coord];
                const exists = !!tileData && tileData.active;
                out.push({
                    exists,
                    isCenter: dx === 0 && dz === 0,
                    borderMask: exists ? tileData.edges : 0,
                    occupied: nav.state.isOccupied(coord)
                });
            }
        }

        return out;
    });

    // Undefined leaves the border to the stylesheet.
    const edgeBorder = (mask: number, edge: NavTileMask) => (mask & edge) ? EDGE_BORDER : undefined;

    return (
        <Show when={!dialogueOngoing()}>
            <div class='nav-compass'>
                <div class='nav-compass-grid'
                    style={{ 'grid-template-columns': `repeat(${COMPASS_WIDTH}, 1fr)` }}
                >
                    <For each={gridTiles()}>
                        {tile =>
                            <div
                                class="nav-compass-tile"
                                classList={{
                                    "is-existing": tile.exists,
                                    "is-empty": !tile.exists,
                                    "is-center": tile.isCenter,
                                    "is-occupied": tile.occupied
                                }}
                                style={{
                                    "border-top": edgeBorder(tile.borderMask, NavTileMask.EDGE_UP),
                                    "border-right": edgeBorder(tile.borderMask, NavTileMask.EDGE_RIGHT),
                                    "border-bottom": edgeBorder(tile.borderMask, NavTileMask.EDGE_DOWN),
                                    "border-left": edgeBorder(tile.borderMask, NavTileMask.EDGE_LEFT)
                                }}
                            />
                        }
                    </For>
                </div>
                <img
                    class="nav-compass-needle"
                    src={needle}
                    width="20px"
                    style={{
                        // facing is unwrapped, so the needle turns the short way.
                        'rotate': `${-nav.state.position().facing * 90}deg`,
                        // Snap on warps, matching the camera's cut.
                        'transition': nav.state.position().warped ? 'none' : 'rotate 0.5s ease'
                    }}
                />
            </div>
        </Show>
    )
}
