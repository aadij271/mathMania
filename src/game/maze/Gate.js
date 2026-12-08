import * as Phaser from 'phaser';

/* START OF COMPILED CODE */

/**
 * The way out.
 */
export default class Gate extends Phaser.GameObjects.Container {

	constructor(scene, x, y) {
		super(scene, x ?? 0, y ?? 0);

		// shape
		const shape = scene.add.ellipse(0, 0, 92, 92);
		shape.isFilled = true;
		shape.fillColor = 15778620;
		shape.fillAlpha = 0.6;
		this.add(shape);

		/* START-USER-CTR-CODE */
		/* END-USER-CTR-CODE */
	}

	/** @type {string} */
	tag = "";

	/* START-USER-CODE */

	kind = 'gate';

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */
