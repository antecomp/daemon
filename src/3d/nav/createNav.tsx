import { ParentProps } from "solid-js";
import { NavMap } from "../tilenav/tilenav.types";
import { SwayLimits } from "../cam/cam.types";
import createNavState, { NavState } from "./createNavState";
import createNavCamera from "./createNavCamera";
import createNavMovement from "./createNavMovement";
import { NavProvider } from "./navContext";
import { sceneLock } from "@/app/shell/locks/UILockManager";

export type Nav = {
    state: NavState;
    camera: ReturnType<typeof createNavCamera>;
    movement: ReturnType<typeof createNavMovement>;
};

export default function createNav(map: NavMap, sway: SwayLimits) {
    const state = createNavState(map);
    const camera = createNavCamera(state, sway);
    const movement = createNavMovement(state, () => camera.isOverridden() || sceneLock.isLocked());
    const nav: Nav = { state, camera, movement };

    const Provider = (props: ParentProps) => (
        <NavProvider nav={nav}>{props.children}</NavProvider>
    );

    return { ...nav, Provider };
}
