import { createEffect } from "solid-js";
import { CameraController, SwayLimits } from "../cam/cam.types";
import createCamera from "../cam/createCamera";
import { NavState } from "./createNavState";
import { NavCoord, NavMap } from "./tilenav.types";
import { XYZ } from "@/shared/types/3d.types";
import { getWSPositionOfTile } from "./tilenav.utils";
import type createNav from "./createNav";

function cameraPositionForTile(tile: NavCoord, nm: NavMap): XYZ {
    const [x, y, z] = getWSPositionOfTile(tile, nm);
    return [x, y - nm.config.playerHeight, z];
}

/** Keeps the camera aligned with navigation state internally. Use {@link createNav} to set up navigation. */
export default function createNavCamera(
    nav: NavState,
    sway: SwayLimits,
    interactionDistance?: number
): Omit<CameraController, 'goto'> {
    const cam = createCamera({sway}, interactionDistance);

    createEffect(() => {
        const { tile, facing, warped } = nav.position();
        cam.goto(
            { pos: cameraPositionForTile(tile, nav.navmap), yaw: facing * 90 },
            warped ? 'cut' : 'ease',
        );
    });

    return {
        Body: cam.Body,
        override: cam.override,
        isOverridden: cam.isOverridden,
        currentStack: cam.currentStack
    }
}
