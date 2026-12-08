import { Scene } from 'phaser';

export class Boot extends Scene
{
    constructor ()
    {
        super('Boot');
    }

    create ()
    {
        // Wait for the hand-drawn fonts so text doesn't render in a fallback face first.
        const faces = [ '400 72px "Patrick Hand"', '400 26px "Patrick Hand"', '400 72px "Patrick Hand SC"', '400 30px "Patrick Hand SC"', '400 72px "Indie Flower"' ];
        const fontsReady = (document.fonts && document.fonts.load)
            ? Promise.all(faces.map((f) => document.fonts.load(f)))
            : Promise.resolve();
        const timeout = new Promise((resolve) => setTimeout(resolve, 3000));

        Promise.race([ fontsReady, timeout ])
            .catch(() => {})
            .then(() => this.scene.start(this.startScene()));
    }

    // Dev shortcut: ?scene=Playground (or any scene key) opens that scene directly
    startScene ()
    {
        const wanted = new URLSearchParams(window.location.search).get('scene');
        return wanted && this.scene.get(wanted) ? wanted : 'Launch';
    }
}
