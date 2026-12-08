import { drawTopDownMage } from './topDownMage';
import { DEFAULT_LOOK } from './body';

const WALK = 150;
const RUN = 250;
const SIZE = 22;
const SCALE = 1.2;
const TURN = 14;

export class MazePlayer
{
    constructor (scene, x, y, { look = DEFAULT_LOOK } = {})
    {
        this.scene = scene;
        this.look = look;
        this.box = scene.add.rectangle(x, y, SIZE, SIZE).setVisible(false);
        scene.physics.add.existing(this.box);
        this.body.setAllowGravity(false);
        this.body.setCollideWorldBounds(true);

        this.g = scene.add.graphics().setDepth(5);
        this.angle = 0;
        this.phase = 0;
        this.speed = 0;
        this.clock = 0;
        this.draw();
    }

    get body ()
    {
        return this.box.body;
    }

    update (delta, input)
    {
        const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
        const len = Math.hypot(dx, dy) || 1;
        const speed = input.walk ? WALK : RUN;
        this.body.setVelocity(dx / len * speed, dy / len * speed);

        const moving = dx !== 0 || dy !== 0;
        if (moving)
        {
            const want = Math.atan2(dy, dx);
            const diff = Math.atan2(Math.sin(want - this.angle), Math.cos(want - this.angle));
            this.angle += diff * (1 - Math.exp(-delta * TURN / 1000));
        }

        const v = Math.hypot(this.body.velocity.x, this.body.velocity.y);
        this.speed += ((moving ? v / RUN : 0) - this.speed) * (1 - Math.exp(-delta / 90));
        this.phase += delta / 1000 * (v / 24);
        this.clock += delta;
        this.draw();
    }

    draw ()
    {
        this.g.setPosition(this.body.center.x, this.body.center.y).setScale(SCALE);
        drawTopDownMage(this.g, { angle: this.angle, phase: this.phase, speed: this.speed, t: this.clock }, this.look);
    }

    destroy ()
    {
        this.g.destroy();
        this.box.destroy();
    }
}
