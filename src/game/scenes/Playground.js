import { Scene } from 'phaser';
import { addPaperBackground } from '../backgrounds/paperTexture';
import { Player, readControls } from '../characters/Player';
import { drawCharacter } from '../characters/body';
import data from '../data/stickman.json';
import { HAND, PAPYRUS } from '../ui/sketch';
import { papyrusLayer, handButton } from '../ui/papyrus/papyrus';

// Test area: ?scene=Playground. Add &poses (or &poses=1.2 for bigger) to lay out every animation pose.
export class Playground extends Scene
{
    constructor ()
    {
        super('Playground');
    }

    create (data = {})
    {
        const width = this.scale.width;
        const height = this.scale.height;
        this.player = null;
        this.leaving = false;
        this.mapIndex = data.at || 0;
        this.cameras.main.fadeIn(300, 0, 0, 0);

        addPaperBackground(this);

        if (new URLSearchParams(window.location.search).has('poses'))
        {
            this.showPoses();
            return;
        }

        const ground = this.add.rectangle(width / 2, height - 20, width, 40, 0x555555);
        this.physics.add.existing(ground, true);

        const ledges = this.physics.add.staticGroup();
        [[ 420, 540, 220 ], [ 820, 430, 220 ]].forEach(([ x, y, w ]) =>
        {
            ledges.add(this.add.rectangle(x, y, w, 16, 0x555555));
        });

        this.player = new Player(this, 120, height - 40);
        this.physics.add.collider(this.player.box, ground);
        this.physics.add.collider(this.player.box, ledges);

        this.makeBackButton();
        this.input.keyboard.on('keydown-ESC', () => this.back());

        this.add.text(130, 30, '← → move    Shift walk    Space jump    Esc map', {
            fontFamily: HAND, fontSize: '26px', color: PAPYRUS.pencil
        });
    }

    makeBackButton ()
    {
        const ui = papyrusLayer(this);
        handButton(ui, '←', { x: 24, y: 18, onClick: () => this.back() });
    }

    back ()
    {
        if (this.leaving) { return; }
        this.leaving = true;
        this.cameras.main.fadeOut(250, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('StoryMap', { at: this.mapIndex }));
    }

    update (time, delta)
    {
        if (this.player) { this.player.update(delta, readControls(this)); }
    }

    showPoses ()
    {
        const zoom = parseFloat(new URLSearchParams(window.location.search).get('poses')) || 1;
        const scale = 0.36 * zoom;
        const rows = [ 'walk', 'run', 'jump' ];
        rows.forEach((name, r) =>
        {
            const frames = data.anims[name].frames;
            const anim = data.anims[name];
            const floor = (215 + r * 232) * zoom;
            this.add.text(16, floor - 150 * zoom, name, { fontFamily: HAND, fontSize: '24px', color: PAPYRUS.pencil });
            this.add.rectangle(640, floor, 1280, 2, 0x8a8a84);
            frames.forEach((pose, i) =>
            {
                const g = this.add.graphics();
                g.setPosition((110 + i * 83) * zoom, floor);
                g.setScale(data.facing === 1 ? scale : -scale, scale);
                const prev = frames[Math.max(0, i - 1)], next = frames[Math.min(frames.length - 1, i + 1)];
                const vy = name === 'jump' ? (next.y - prev.y) / 2 * anim.fps * 0.5 : 0;
                const vx = (anim.speed || 0) * 0.5;
                drawCharacter(g, pose, undefined, { vx, vy, t: i * 300 });
            });
        });
    }
}
