import { BnyProgram } from "@bunnarray/vm";
import { CamUpdate, CameraController } from "./cam.types";
import { dialogueOngoing, startDialogue, StartDialogueOptions } from "@/core/dialogue/dialogueSession";
import { SceneFadeManager } from "@/app/shell/scene-fade-overlay/SceneFade";

/** Configure a camera override for a dialogue. The override activates when `start` is called and releases when the dialogue ends.
 * @param cam Camera controller used to create the override.
 * @param program Bny Dialogue to play.
 * @param ovr Partial camera pose & settings to use during the dialogue.
 * @param dialogueOptions Optional settings passed to {@link startDialogue}.
 * @returns `start` to play the dialogue and `ovrMgr` to control the override directly.
 */
export default function createDialogueWithCamOverride(
    cam: Pick<CameraController, 'override'>,
    program: BnyProgram,
    ovr: CamUpdate,
    dialogueOptions?: StartDialogueOptions
) {
    const ovrMgr = cam.override(ovr);

    return {
        /** Starts the dialogue with the camera override. Does nothing if a dialogue is already open.
         * @param mode Camera transition: `ease` starts the dialogue immediately while easing to ovr (default), 
         * `ease_then` waits for the ease transition to end before opening the dialogue,
         * `cut` switches immediately, and `fade` fades to ovr before showing dialogue. The same transition is used on release.
         * @returns a Promise that resolves when the dialogue ends (and after the release fade, if applicable).
         */
        start: async (mode: 'fade' | 'cut' | 'ease' | 'ease_then' = 'ease') => {
            if (dialogueOngoing()) return; // dialogue already active. Prevent double commit.
            const transition = mode === 'cut' ? 'cut' : 'ease';
            if (mode == 'fade')
                await SceneFadeManager.fadeTransition(() => ovrMgr.commit('cut'));
            else {
                const arrival = ovrMgr.commit(transition);
                if (mode === 'ease_then') await arrival;
            }

            try {
                return await startDialogue(program, dialogueOptions);
            } finally {
                if (mode == 'fade')
                    await SceneFadeManager.fadeTransition(() => ovrMgr.release('cut'));
                else ovrMgr.release(transition)
            }
        },
        /** Camera override manager. Can be committed or released independently of `start`. */
        ovrMgr
    }
}
