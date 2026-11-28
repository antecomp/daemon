import { NavMap } from "../tilenav/tilenav.types";
import { SwayLimits } from "../cam/cam.types";
import createNavState from "./createNavState";
import createNavCamera from "./createNavCamera";
import createNavMovement from "./createNavMovement";

export type Nav = ReturnType<typeof createNav>;

export default function createNav(map: NavMap, sway: SwayLimits) {
    const state = createNavState(map);
    const camera = createNavCamera(state, sway);
    const movement = createNavMovement(state, camera.isOverridden);

    return { state, camera, movement };
}
