// Bakes the side-on mage into ordinary Phaser textures and animations,
// so cutscenes can use cheap sprites instead of redrawing the figure every frame.
// WIZARD holds the texture keys, origin and the scale and speed helpers.

import data from '../data/stickman.json';
import { drawCharacter, capeTarget, DEFAULT_LOOK } from './body';

// Poses face left, so flipX to face right. Walking faster than WIZARD.walkSpeed(size) px/s needs
// a higher sprite.anims.timeScale or the feet slide.

const BAKE = 0.6;
const FW = 200;
const FH = 232;
const FEET = { x: FW / 2, y: FH - 10 };

const { walk: WALK, jump: JUMP } = data.anims;

export const WIZARD = {
    stand: 'wiz-stand',
    walk: 'wiz-walk',
    origin: [ FEET.x / FW, FEET.y / FH ],
    scaleFor: (size) => size / BAKE,
    walkSpeed: (size) => WALK.speed * size
};

export function makeWizardAnims (scene, look = DEFAULT_LOOK)
{
    if (scene.anims.exists(WIZARD.walk)) { return; }

    const g = scene.add.graphics();
    const bake = (key, pose, motion) =>
    {
        g.clear();
        g.save();
        g.translateCanvas(FEET.x, FEET.y);
        g.scaleCanvas(BAKE, BAKE);
        drawCharacter(g, pose, look, motion);
        g.restore();
        g.generateTexture(key, FW, FH);
    };

    const vx = WIZARD.walkSpeed(0.5);
    const tick = 1000 / WALK.fps;
    WALK.frames.forEach((pose, i) => bake(`${WIZARD.walk}-${i}`, pose, { cape: capeTarget(vx, 0), t: i * tick }));
    bake(WIZARD.stand, JUMP.frames[JUMP.phases.stand], { cape: capeTarget(0, 0), t: 0 });
    g.destroy();

    scene.anims.create({
        key: WIZARD.walk,
        frames: WALK.frames.map((p, i) => ({ key: `${WIZARD.walk}-${i}` })),
        frameRate: WALK.fps,
        repeat: -1
    });
}
