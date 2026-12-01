import { ParentProps } from "solid-js";
import { NavMap } from "./tilenav.types";
import { SwayLimits } from "../cam/cam.types";
import createNavState, { NavState } from "./createNavState";
import createNavCamera from "./createNavCamera";
import createNavMovement from "./createNavMovement";
import { NavProvider } from "./navContext";
import { sceneLock } from "@/app/shell/locks/UILockManager";
import playStepSound from "./stepsound";
import type AtTile from "./AtTile";

/** Navigation controller returned by {@link createNav}. */
export type Nav = {
    /** Map, player position, and tile occupancy. */
    state: NavState;
    /** Camera component and override controls. Its position follows the player's tile. */
    camera: ReturnType<typeof createNavCamera>;
    /** Subscribe to movement, turn, and blocked-step events. */
    movement: ReturnType<typeof createNavMovement>;
};

/** Sets up tile navigation for a scene. This is the entry point for navigation state, movement, and camera behavior.
 *
 * The player starts at the map's spawn tile and direction. Keyboard movement is blocked while the scene is locked
 * or the camera is overridden. Successful steps play the destination tile's step sound, if one is configured.
 *
 * Wrap the scene in `Provider` to make navigation available to components such as {@link AtTile}, and render
 * `camera.Body` inside the scene.
 *
 * @param map Navigation map. The state receives a clone, so it can be updated without changing the original.
 * @param sway Maximum camera sway in degrees. Defaults to `{ maxYaw: 20, maxPitch: 30 }`.
 * @param interactionDistance How far away objects can be hovered and clicked. Defaults to twice the tile size.
 * @returns `state` for map, position, and occupancy; `camera` for rendering and overrides (see createCamera);
 * `movement` for navigation events; and `Provider` for the navigation context.
 *
 * @example
 * const nav = createNav(map);
 * return (
 *     <nav.Provider>
 *         <DGScene>
 *             <nav.camera.Body />
 *             <AtTile pos="1,2">...</AtTile>
 *         </DGScene>
 *     </nav.Provider>
 * );
 */
export default function createNav(
    map: NavMap,
    sway: SwayLimits = {maxYaw: 20, maxPitch: 30},
    interactionDistance: number = map.config.tileSize * 2
) {
    const state = createNavState(map);
    const camera = createNavCamera(state, sway, interactionDistance);
    const movement = createNavMovement(state, () => camera.isOverridden() || sceneLock.isLocked());
    const nav: Nav = { state, camera, movement };

    movement.addNavMovementListener(event => {
        if (event.type !== 'move') return;
        const stepSfx = state.navmap.tiles[event.to]?.stepSfx;
        if (stepSfx) playStepSound(stepSfx);
    });

    const Provider = (props: ParentProps) => (
        <NavProvider nav={nav}>{props.children}</NavProvider>
    );

    return { ...nav, Provider };
}
