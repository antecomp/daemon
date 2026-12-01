import { XYZ } from "@/shared/types/3d.types"
import type { Component } from "solid-js";

export type SwayLimits = { maxYaw: number, maxPitch: number };
export type Sway = { yaw: number, pitch: number };
export type SwaySetting = SwayLimits | 'center' | 'hold';

/** Camera Position & Orientation */
export type Pose = {
    pos: XYZ;
    yaw: number;
    pitch: number;
}

/** Additional Settings for Camera State.
 * - `sway`: maximum sway amounts, 'center' for no sway (center), or 'hold' for no sway (maintain).
 * - `disablePointer`: If the pointer (interaction) should be disabled.
 */
export type LayerOpts = {
    /** Mouse tracking limits, 'center' to recenter, or 'hold' to preserve the current offset. */
    sway: SwaySetting;
    disablePointer?: boolean;
}

export type TransitionMode = 'ease' | 'cut';

/** Which direction the camera will turn between two angles. */
export type Winding = 'short' | 'long';

/** Stacked settings for camera state.
 * - `pose`: Camera pose (position + orientation)
 * - `trans`: Transition, whether this layers pose should be eased/cut into
 * - `sway`: maximum sway amounts, 'center' for no sway (center), or 'hold' for no sway (maintain).
 * - `disablePointer` whether the pointer (interaction) should be disabled while this layer is active.
 */
export type Layer = {
    pose: Pose;
    trans: TransitionMode;
} & LayerOpts;

/** What callers pass to goto/override. */
export type CamUpdate = Partial<Pose & LayerOpts>;

/** Promise resolution of a camera goto/override. */
export type Outcome = 'arrived' | 'diverted' | 'unchanged' | 'killed';

/** Configured camera override.
 * - `commit`: Initiates the override with a transition (ease, cut -- default ease) and winding ('short', 'long' -- default short).
 * - `release`: Releases the camera override, transitioning to whatever state exists underneath it (another override or the base position).
 *              Also can take in a transition and winding setting.
 * 
 * Both `commit` and `release` return a `Promise<Outcome>`, indicating the result of the override when the transition completes.
 */
export type CameraOverride = {
    /** Initiates the override with a transition (ease, cut -- default ease) and winding ('short', 'long' -- default short). */
    commit(transition?: TransitionMode, winding?: Winding): Promise<Outcome>;
    /** Releases the camera override, transitioning to whatever state exists underneath it (another override or the base position).
     *  Also can take in a transition and winding setting. */
    release(transition?: TransitionMode, winding?: Winding): Promise<Outcome>;
};

/** API Return of `createCamera`. */
export type CameraController = {
    /** Change camera base pose.
     * @param update Partial pose & camera settings. What to update, nonspecified properties inherit their existing settings. 
     * @param transition Whether the camera should `ease` or `cut` to the new position. Default ease.
     * @param winding Whether the camera's yaw should go the `long` way or `short` way in a transition. Default short.
     * @returns a `Promise<Outcome>` resolved when the camera transition completes.
     */
    goto(update: CamUpdate, transition?: TransitionMode, winding?: Winding): Promise<Outcome>;
    /**
     * Configure a temporary override camera position. Override actually activates when `.commit` is run on the return of this function.
     * @param update Partial pose & camera settings. What to override, nonspecified properties inherit their existing settings. 
     * @returns a {@link CameraOverride} API. `commit` to activate the override, `release` to return to the underlying override / base position.
     */
    override(update: CamUpdate): CameraOverride;
    /** Does the camera have any active overrides? */
    isOverridden: () => boolean,
    /** Lists the camera settings layers (base + override). */
    currentStack: () => Layer[],
    /** Camera component to be placed inside the scene. */
    Body: Component;
};
