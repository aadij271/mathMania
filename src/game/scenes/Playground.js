import { Scene, Input } from 'phaser';
import { addPaperBackground } from '../backgrounds/paperTexture';

export class Playground extends Scene
{
    constructor ()
    {
        super('Playground');
    }

    create ()
    {
        const width = this.scale.width;
        const height = this.scale.height;

        // Textured graph paper background
        addPaperBackground(this);

        // Ground
        const ground = this.add.rectangle(width / 2, height - 20, width, 40, 0x555555);
        this.physics.add.existing(ground, true);

        // Player: a box labeled P
        this.player = this.add.rectangle(100, height - 100, 40, 40, 0xffffff);
        this.player.setStrokeStyle(2, 0x000000);
        this.physics.add.existing(this.player);
        this.player.body.setCollideWorldBounds(true);

        this.label = this.add.text(this.player.x, this.player.y, '[text here]', {
            fontFamily: 'monospace',
            fontSize: '28px',
            color: '#000000'
        }).setOrigin(0.5);

        this.physics.add.collider(this.player, ground);

        // Controls: arrow keys + spacebar
        this.cursors = this.input.keyboard.createCursorKeys();
    }

    update ()
    {
        const body = this.player.body;
        const speed = 250;
        const jumpVelocity = -500;

        if (this.cursors.left.isDown)
        {
            body.setVelocityX(-speed);
        }
        else if (this.cursors.right.isDown)
        {
            body.setVelocityX(speed);
        }
        else
        {
            body.setVelocityX(0);
        }

        const onGround = body.blocked.down || body.touching.down;
        if (Input.Keyboard.JustDown(this.cursors.space) && onGround)
        {
            body.setVelocityY(jumpVelocity);
        }

        // Keep the P label on the box
        this.label.setPosition(this.player.x, this.player.y);
    }
}
