import world from './assets/world.glb';
import NM from './assets/NEONM.json?navmap';
import girl_sprite from './assets/yeah.png';
import Billboard from '@/3d/components/Billboard';
import { addLogMessage } from '@/app/shell/hud/EventLog';
import { playSoundOnce } from '@/shared/utils/playSound';

import yeah_sound from './assets/yeah.ogg'
import bonk_sound from '@/assets/sfx/misc/bonk.mp3';
import NavCompass from "@/features/nav/NavCompass";

import viya_texture from "@/assets/artwork/characters/viya.png"
import viya_dialogue from './data/viya.bny';
import neko_dialogue from './data/strange.bny';

import { DGDEV } from '@/devtools/dev';
import DGScene from '@/3d/components/DGScene';
import createNav from '@/3d/tilenav/createNav';
import createDialogueWithCamOverride from '@/3d/cam/dialogueCam';

export default function Test() {
    const nav = createNav(NM);

    const necoDia = createDialogueWithCamOverride(nav.camera, neko_dialogue, {
        pos: [-497, -50, -39],
        yaw: 216,
        pitch: 0
    });

    const viyaDialogue = createDialogueWithCamOverride(nav.camera, viya_dialogue, {
        pos: [470, -56, -8],
        yaw: 90, pitch: 0,
    });

    nav.movement.addNavMovementListener((e => DGDEV.log(e)));

    nav.movement.addNavMovementListener(e => (e.type == 'blocked' && e.reason == 'terrain') && playSoundOnce(bonk_sound))

    return (
        <nav.Provider>
            <NavCompass />
            <DGScene shaderMode='normal'>

                <nav.camera.Body />

                <lume-ambient-light intensity={4} />

                <lume-gltf-model
                    align-point="0.5 0.5"
                    scale="100 100 100"
                    src={world}
                />

                <Billboard
                    texture={girl_sprite}
                    position='-450 -20 -2'
                    scale={90}
                    interactions={
                        [
                            () => playSoundOnce(yeah_sound),
                            () => {
                                // todo: what's a clean way to change override position 
                                // based on where we're looking at her from?
                                necoDia.start();
                            },
                            () => addLogMessage('You don\'t know why, but her presence fills you with rage', 'red')
                        ]
                    }
                />

                <Billboard
                    texture={viya_texture}
                    position="433 -20 1"
                    scale={100}
                    interactions={[
                        () => addLogMessage(`She doesn't take too kindly to your prodding.`, 'red'),
                        () => {
                            viyaDialogue.start('fade');
                        },
                        () => addLogMessage(`She is smoking a cigarette.`)
                    ]}
                />

            </DGScene>
        </nav.Provider>
    )
}
