import { Input } from 'phaser';
import data from '../data/stickman.json';
import { drawCharacter, bodyHeight, capeTarget, DEFAULT_LOOK } from './body';

// Poses come from data/stickman.json: rerun animations/tools/export.py after editing the .styk files.

const { walk: WALK, run: RUN, jump: JUMP } = data.anims;
const PHASE = JUMP.phases;
const STAND = JUMP.frames[PHASE.stand];

const JUMP_VELOCITY = 620;
const COYOTE_MS = 90;
const BUFFER_MS = 110;

export class Player
{
    constructor (scene, x, y, { scale = 0.42, look = DEFAULT_LOOK } = {})
    {
        this.scene = scene;
        this.scale = scale;
        this.look = look;

        const standH = bodyHeight(STAND.y) * scale;
        this.box = scene.add.rectangle(x, y - standH / 2, 40 * scale, standH * 0.96).setVisible(false);
        scene.physics.add.existing(this.box);
        this.box.body.setCollideWorldBounds(true);

        this.g = scene.add.graphics().setDepth(5);

        this.facing = 1;
        this.state = 'idle';
        this.animTime = 0;
        this.landTime = 0;
        this.sinceGround = 0;
        this.sinceJumpPress = Infinity;
        this.cape = capeTarget(0, 0);
        this.clock = 0;

        this.draw(STAND);
    }

    get body ()
    {
        return this.box.body;
    }

    update (delta, input)
    {
        const body = this.body;
        const onGround = body.blocked.down || body.touching.down;
        const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (dir !== 0) { this.facing = dir; }

        // Move at the speed the feet travel in the animation so they don't slide
        const anim = input.walk ? WALK : RUN;
        body.setVelocityX(dir * anim.speed * this.scale);

        this.sinceGround = onGround ? 0 : this.sinceGround + delta;
        this.sinceJumpPress = input.jump ? 0 : this.sinceJumpPress + delta;
        if (this.sinceJumpPress <= BUFFER_MS && this.sinceGround <= COYOTE_MS && this.state !== 'air')
        {
            body.setVelocityY(-JUMP_VELOCITY);
            this.sinceJumpPress = Infinity;
            this.sinceGround = Infinity;
            this.state = 'air';
        }

        const prev = this.state;
        if (!onGround || body.velocity.y < 0)
        {
            this.state = 'air';
        }
        else if (prev === 'air')
        {
            this.state = 'land';
            this.landTime = 0;
        }
        else if (prev === 'land' && this.landTime < this.landDuration(dir))
        {
            this.landTime += delta;
        }
        else
        {
            this.state = dir === 0 ? 'idle' : (input.walk ? 'walk' : 'run');
        }

        if (this.state !== prev && (this.state === 'walk' || this.state === 'run'))
        {
            this.animTime = 0;
        }

        const v = body.velocity;
        this.cape += (capeTarget(v.x, v.y) - this.cape) * (1 - Math.exp(-delta / 140));
        this.clock += delta;

        this.draw(this.currentPose(delta));
    }

    landDuration (dir)
    {
        const tick = 1000 / JUMP.fps;
        return dir === 0 ? tick * 2 : tick;
    }

    currentPose (delta)
    {
        const vy = this.body.velocity.y;
        switch (this.state)
        {
            case 'walk':
            case 'run':
            {
                const anim = this.state === 'walk' ? WALK : RUN;
                this.animTime += delta;
                const i = Math.floor(this.animTime * anim.fps / 1000) % anim.frames.length;
                return anim.frames[i];
            }
            case 'air':
            {
                let key = 'fall';
                if (vy < -260) { key = 'rise'; }
                else if (vy < 140) { key = 'apex'; }
                else if (vy > 520) { key = 'reach'; }
                return { ...JUMP.frames[PHASE[key]], x: 0, y: STAND.y };
            }
            case 'land':
            {
                const tick = Math.floor(this.landTime * JUMP.fps / 1000);
                return JUMP.frames[tick === 0 ? PHASE.land : PHASE.recover];
            }
            default:
                return STAND;
        }
    }

    draw (pose)
    {
        const g = this.g;
        const body = this.body;
        g.clear();
        g.setPosition(body.center.x, body.bottom);
        g.setScale(this.facing === data.facing ? this.scale : -this.scale, this.scale);
        drawCharacter(g, pose, this.look, { cape: this.cape, t: this.clock });
    }

    destroy ()
    {
        this.g.destroy();
        this.box.destroy();
    }
}

export function readControls (scene)
{
    if (!scene.__stickKeys)
    {
        const kb = scene.input.keyboard;
        scene.__stickKeys = {
            cursors: kb.createCursorKeys(),
            a: kb.addKey('A'), d: kb.addKey('D'), w: kb.addKey('W'), s: kb.addKey('S')
        };
        // Phaser destroys a scene's keys when it shuts down, but the scene object is
        // reused on the next visit, so drop the cache and make fresh keys then.
        scene.events.once('shutdown', () => { delete scene.__stickKeys; });
    }
    const k = scene.__stickKeys;
    return {
        left: k.cursors.left.isDown || k.a.isDown,
        right: k.cursors.right.isDown || k.d.isDown,
        up: k.cursors.up.isDown || k.w.isDown,
        down: k.cursors.down.isDown || k.s.isDown,
        walk: k.cursors.shift.isDown,
        jump: Input.Keyboard.JustDown(k.cursors.space) || Input.Keyboard.JustDown(k.cursors.up) || Input.Keyboard.JustDown(k.w)
    };
}
