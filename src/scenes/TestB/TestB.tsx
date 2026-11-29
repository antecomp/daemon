import { useDGShader } from "@/3d/pipeline/dgRender";
import { Scene } from "lume";
import { createSignal } from 'solid-js'
import { NavCoord, NavMap } from "@/3d/tilenav/tilenav.types";

import Clouds from "@/shared/components/Clouds/Clouds";

import world from './assets/world1.glb';
import NM from './assets/NM.json';
import applyRoomEnvironment from "@/3d/pipeline/applyRoomEnvironment";
import createNav from "@/3d/nav/createNav";
import { DGDEV } from "@/devtools/dev";

import friend_texture from '@/assets/artwork/characters/friend.png';
import tada_sound from './assets/tada.mp3';

import Billboard from "@/3d/components/Billboard";
import AtTile from "@/3d/nav/AtTile";
import attachToConsole from "@/devtools/attachToConsole";
import { playSound } from "@/core/audio/audio";
import NavCompass from "@/3d/nav/NavCompass";

export default function TestB() {
    const nav = createNav(NM as NavMap, { maxYaw: 20, maxPitch: 20 });
    let sceneRef!: Scene;
    useDGShader(() => sceneRef);
    applyRoomEnvironment(() => sceneRef);

    DGDEV.attach(nav.state, 'tnav');

    const [rabbitTile, setRabbitTile] = createSignal<NavCoord>('-5,-5');
    attachToConsole(setRabbitTile, 'TEST_SETRT');

    return (
        <nav.Provider>
            <NavCompass/>
            <lume-scene
                ref={sceneRef}
                webgl
                shadow-mode="basic"
                id='SCENE'
                physically-correct-lights
                perspective="800"
            >
                <nav.camera.Camera />

                <lume-gltf-model
                    align-point="0.5 0.5"
                    scale="10 10 10"
                    src={world}
                />

                <AtTile pos={rabbitTile()} onBump={() => playSound(tada_sound)}>
                    <Billboard
                        texture={friend_texture}
                        scale={7.5}
                        position="0 -3 0"
                    />
                </AtTile>

                <Clouds
                    size="1000 1000 1"
                    position="0 -150 0"
                    initialTime={2894}
                />

            </lume-scene>
        </nav.Provider>
    )
}