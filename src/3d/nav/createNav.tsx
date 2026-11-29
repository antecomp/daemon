import { ParentProps } from "solid-js";
import { NavMap } from "../tilenav/tilenav.types";
import { SwayLimits } from "../cam/cam.types";
import createNavState, { NavState } from "./createNavState";
import createNavCamera from "./createNavCamera";
import createNavMovement from "./createNavMovement";
import { NavProvider } from "./navContext";
import { sceneLock } from "@/app/shell/locks/UILockManager";
import playStepSound from "../tilenav/stepsound";

export type Nav = {
    state: NavState;
    camera: ReturnType<typeof createNavCamera>;
    movement: ReturnType<typeof createNavMovement>;
};

export default function createNav(
    map: NavMap,
    sway: SwayLimits = {maxYaw: 20, maxPitch: 30},
    /** How far away objects can be hovered and clicked. */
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
