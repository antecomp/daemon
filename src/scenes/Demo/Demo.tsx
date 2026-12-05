import world from './assets/dgdemo.glb';
import devon from './assets/devon.glb';
import relic from './assets/relic.glb';
import NM from './assets/NO_ACCESS_NM.json?navmap';
import FULL_NM from './assets/NM.json?navmap';
import dithon_dialogue from './data/dithon.bny';
import door_l from '@/scenes/Doors/assets/door_l.png';
import door_r from '@/scenes/Doors/assets/door_r.png';
import controls_dia from '@/assets/misc/controls dia.png';

import { Motor, Plane } from 'lume';
import { createEffect, createReaction, createSignal, JSX, onMount, Show, untrack } from 'solid-js';

import NavCompass from "@/features/nav/NavCompass";
import AtTile from '@/3d/tilenav/AtTile';
import Interactable from '@/3d/components/Interactable';
import DGScene from '@/3d/components/DGScene';
import { navCoordToTuple } from '@/3d/tilenav/tilenav.utils';

import createPopup from '@/app/shell/popup/Popup';
import { useSceneMenu } from '@/app/shell/scene-menu/SceneMenuContext';
import { addLogMessage } from '@/app/shell/hud/EventLog';

import Inventory from '@/core/inventory/inventory';
import { InteractionCB } from '@/core/interaction/interactable.types';

import { listenForRelicDecrypt } from '@/data/items/ITEM_RELIC';
import { OPPONENT_CROW } from '@/data/battles/crow';

import { DGDEV } from '@/devtools/dev';

import { createBattleYieldHandler } from '@/features/battle/createBattleYieldHandler';
import showBattleTutorial from '@/features/battle/tutorial/BattleTutorial';

import lerp from '@/shared/utils/lerp';
import sleep from '@/shared/utils/sleep';
import createNav from '@/3d/tilenav/createNav';
import createDialogueWithCamOverride from '@/3d/cam/dialogueCam';

const DEMO_POPUP_STYLE: JSX.HTMLAttributes<HTMLParagraphElement>['style'] = {
    padding: '10px',
    'padding-top': '20px',
    gap: '10px',
    transform: 'perspective(0px)',
    'text-align': 'center',
    'max-width': '600px'
}

const tutPopup = (content: JSX.Element) => {
    return (
        <p style={DEMO_POPUP_STYLE}>
            {content}
        </p>
    )
}

export default function Demo() {


    const nav = createNav(NM, undefined, 30);
    const { spawnMenu } = useSceneMenu();

    const [areDoorsOpen, setDoorsOpen] = createSignal(false);
    const doorClickHandler: InteractionCB = (_uv, mouse) => {
        if (areDoorsOpen()) {
            addLogMessage('The doors are stuck open. I cannot get them to move again.')
            return;
        };
        spawnMenu(
            "Open the doors?",
            [
                {
                    label: "Yes",
                    onSelect() {
                        setDoorsOpen(true);
                        addLogMessage("The doors creak loudly as they open.")
                    }
                },
                { label: "No" }
            ],
            mouse
        )
    }

    onMount(async () => {
        await new Promise<void>((resolve) => createPopup(
            tutPopup(<p><img src='./logo.png' /> <br />Welcome to daemon.garden! <br /> This is a game I have been developing over the past year. <br /> It runs entirely in your web browser!</p>),
            [{ prompt: 'OK', action: resolve }]
        ))
        await new Promise<void>((resolve) => createPopup(
            tutPopup(<p>Let's start by learning some controls. You can click around the scene to interact with objects. Try opening the door ahead of you.</p>),
            [{ prompt: 'OK', action: resolve }]
        ))
    });

    createEffect(() => {
        areDoorsOpen() && untrack(() => sleep(500).then(_ => createPopup((
            <div
                style={{
                    'padding': '20px',
                    'display': 'flex',
                    'gap': '10px',
                    'width': '450px',
                    'justify-content': 'center',
                    'align-items': 'center',
                }}
            >
                <img src={controls_dia} />
                <p style={{ transform: 'perspective(0px)' }}>Nice! Now you can walk through the scene using WASD and QE.</p>
            </div>
        ), undefined, "TUTORIAL")))
    })

    const [isFightRevealed, setRevealFight] = createSignal(false);
    // Reaction will only run once.
    createReaction(() => {
        nav.state.setNm(FULL_NM);
    })(() => isFightRevealed())

    DGDEV.attach(setRevealFight, "SRF");

    /* currently lume has a bug where deltaTime is not attached for the property animator on opacity.
    See: https://github.com/lume/lume/blob/6336e365f1c02af6316017bcd6d7f79bd2efe13b/src/core/PropertyAnimator.ts#L75
    vs: https://github.com/lume/lume/blob/6336e365f1c02af6316017bcd6d7f79bd2efe13b/src/core/PropertyAnimator.ts#L100

    Since I don't want to deal with patching the package, or using any other hacks. Im just going to shove the opacity change anim in a motor.
    */
    let obfuscationPlane!: Plane;
    onMount(() => {
        Motor.addRenderTask((_t, dt) => {
            if (!obfuscationPlane) {
                return;
            }

            if (isFightRevealed()) {
                const currentOpacity = obfuscationPlane.opacity;
                obfuscationPlane.opacity = lerp(currentOpacity, 0, dt / 2000);
            }
        })
    });

    // gross.
    listenForRelicDecrypt(() => setRevealFight(true));

    const [hasPickedUpRelic, setHasPickedUpRelic] = createSignal(false);

    let hasCrossedItemTrigger = false;
    nav.movement.addNavMovementListener(e => {
        if (e.type !== 'move') return;
        if (hasCrossedItemTrigger) return;

        const [x, z] = navCoordToTuple(e.to);
        if (x == 2 && 24 < z && z < 29) {
            hasCrossedItemTrigger = true;
            createPopup(tutPopup("There is a strange relic on the table there. You can pick it up by interacting with it."))
        }
    })

    function pickUpRelic() {
        Inventory.addItem('relic');
        setHasPickedUpRelic(true);
        createPopup(tutPopup('Sweet! You can access the item in your "file browser" (inventory), which is opened by clicking the folder icon on the side.'))
    }

    function dithonChatSequence() {
        createDialogueWithCamOverride(nav.camera, dithon_dialogue, {
            pos: [69, -51, 420],
            yaw: 157, pitch: 4
        }, {
            yieldHandlers: {
                battle: createBattleYieldHandler(OPPONENT_CROW, {
                    onStart: value => value === 'with_tutorial' ? showBattleTutorial : undefined,
                    advance: true
                })
            }
        }).start('fade');
    }

    DGDEV.attach(() => {
        setRevealFight(true)
        dithonChatSequence();
    }, "INSANITY")

    return (
        <nav.Provider>
            <NavCompass />
            <DGScene roomEnvironment>

                <nav.camera.Body />

                <lume-gltf-model
                    align-point="0.5 0.5"
                    scale="10 10 10"
                    src={world}
                />

                <AtTile pos='6,43'>
                    <Interactable
                        interactions={[
                            () => addLogMessage('Try talking to him by selecting the chat bubble in the bottom right.'),
                            dithonChatSequence,
                            () => addLogMessage('Try talking to him by selecting the chat bubble in the bottom right.')
                        ]}
                    >
                        <lume-gltf-model
                            id="DEVON"
                            align-point="0.5 0.5"
                            scale="0.6 0.6 0.6"
                            src={devon}
                            position='-3 0 0'
                            rotation="0 300 0"
                        />
                    </Interactable>
                </AtTile>

                <AtTile pos="1,1" occupying={false}>
                    <lume-box
                        size="9.99 30 10"
                        color="black"
                        align-point="0.5 0.5"
                        mount-point="0.5 1 0.5"
                        //@ts-ignore
                        has="basic-material"
                    >
                    </lume-box>
                </AtTile>

                <AtTile pos="-2,1" occupying={false}>
                    <lume-box
                        size="9.99 30 10"
                        color="black"
                        align-point="0.5 0.5"
                        mount-point="0.5 1 0.5"
                        //@ts-ignore
                        has="basic-material"
                    >
                    </lume-box>
                </AtTile>

                <AtTile pos='0,1' occupying={!areDoorsOpen()}>
                    <Interactable interactions={[
                        doorClickHandler
                        // Add other interactions here later.
                    ]}>
                        <lume-plane
                            align-point="0.5 0.5"
                            mount-point="0.5 0.5"
                            origin="1 1"
                            size="10 25 10"
                            position="0 -12 0"
                            has="basic-material"
                            cast-shadow="false"
                            sidedness="double"
                            texture={door_r}
                            id="DRR"
                            //@ts-expect-error
                            rotation={(x, y, z, _t, dt) => [
                                x, areDoorsOpen() ? lerp(y, 90, 5 * (dt / 1000)) : lerp(y, 0, 5 * (dt / 1000)), z
                            ]}
                        />
                    </Interactable>
                </AtTile>

                <AtTile pos='-1,1' occupying={!areDoorsOpen()}>
                    <Interactable interactions={[
                        doorClickHandler
                        // Add other interactions here later.
                    ]}>
                        <lume-plane
                            align-point="0.5 0.5"
                            mount-point="0.5 0.5"
                            origin="0 0"
                            size="10 25 10"
                            position="0 -12 0"
                            has="basic-material"
                            cast-shadow="false"
                            sidedness="double"
                            texture={door_l}

                            //@ts-expect-error
                            rotation={(x, y, z, _t, dt) => [
                                x, areDoorsOpen() ? lerp(y, -90, 5 * (dt / 1000)) : lerp(y, 0, 5 * (dt / 1000)), z
                            ]}
                        />
                    </Interactable>
                </AtTile>

                <Show when={!hasPickedUpRelic()} >
                    <AtTile pos="5,31" occupying={false}>
                        <Interactable interactions={[
                            pickUpRelic,
                            () => addLogMessage("Best not to talk to this thing."),
                            () => addLogMessage("A strange relic lies on the table"),
                        ]}>
                            <lume-gltf-model
                                id="pain"
                                position="5 -30 -5"
                                rotation="0 0 0"
                                src={relic}
                                scale="10 10 10"
                                // mount-point="0.5 0.5"
                                align-point="0.5 0.5"
                            />
                        </Interactable>
                    </AtTile>
                </Show>

                <lume-plane
                    ref={obfuscationPlane}
                    align-point="0.5 0.5"
                    mount-point="0.5 1"
                    position='60 -20 365'
                    size="220 70 1"
                    sidedness='double'
                    color="black"
                    id="egg"
                    //@ts-expect-error
                    has="basic-material"
                />

            </DGScene>
        </nav.Provider>
    )
}
