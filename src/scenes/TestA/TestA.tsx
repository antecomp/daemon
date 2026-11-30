import { NavCoord } from "@/3d/tilenav/tilenav.types";
import Billboard from "@/3d/components/Billboard";
import { addLogMessage } from "@/app/shell/hud/EventLog";
import { playSoundOnce } from "@/shared/utils/playSound";
import Clouds from "@/shared/components/Clouds/Clouds";
import NavCompass from "@/features/nav/NavCompass";
import { startBattle } from "@/features/battle/startBattle";
import { OPPONENT_BNUY } from "@/data/battles/bnuy";
import AtTile from "@/3d/tilenav/AtTile";
import attachToConsole from "@/devtools/attachToConsole";
import createNav from "@/3d/tilenav/createNav";
import DGScene from "@/3d/components/DGScene";
import { createSignal } from 'solid-js';

import world from './assets/world1.glb';
import NM from './assets/NM.json?navmap';
import tada_sound from './assets/tada.mp3';
import friend_texture from '@/assets/artwork/characters/friend.png';

export default function TestA() {
    const nav = createNav(NM);

    const [rabbitTile, setRabbitTile] = createSignal<NavCoord>('-5,-5');
    attachToConsole(setRabbitTile, 'TEST_SETRT');

    return (
        <nav.Provider>
            <NavCompass />
            <DGScene
                roomEnvironment
                shadow-mode='basic'
                physically-correct-lights
            >
                <nav.camera.Body />

                <lume-gltf-model
                    align-point="0.5 0.5"
                    scale="10 10 10"
                    src={world}
                />

                <AtTile pos={rabbitTile()} onBump={() => console.log('rabbit bump')}>
                    <Billboard
                        texture={friend_texture}
                        scale={7.5}
                        //position="0 -14 -120"
                        position="0 -3 0"
                        interactions={[
                            () => { addLogMessage('You pet the rabbit.'); playSoundOnce(tada_sound) },
                            () => startBattle(OPPONENT_BNUY),
                            () => addLogMessage('You stare at the rabbit.')
                        ]}
                    />
                </AtTile>

                <Clouds
                    size="1000 1000 1"
                    position="0 -150 0"
                    initialTime={2894}
                />

            </DGScene>
        </nav.Provider>
    )
}