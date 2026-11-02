import { Scene } from 'phaser';

export class Boot extends Scene
{
    constructor ()
    {
        super('Boot');
    }

    preload ()
    {
        //  The Boot Scene is typically used to load in any assets you require for your Preloader, such as a game logo or background.
        //  The smaller the file size of the assets, the better, as the Boot Scene itself has no preloader.

        this.load.image('background', 'assets/bg.png');
    }

    create ()
    {
        // Wait for the hand-drawn fonts so text doesn't render in a fallback face first.
        const faces = [ '400 72px "Patrick Hand"', '400 26px "Patrick Hand"' ];
        const fontsReady = (document.fonts && document.fonts.load)
            ? Promise.all(faces.map((f) => document.fonts.load(f)))
            : Promise.resolve();
        const timeout = new Promise((resolve) => setTimeout(resolve, 3000));

        Promise.race([ fontsReady, timeout ])
            .catch(() => {})
            .then(() => this.scene.start('Launch'));
    }
}
