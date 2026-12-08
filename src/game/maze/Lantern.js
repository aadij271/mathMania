import * as Phaser from 'phaser';

/* START OF COMPILED CODE */

/**
 * A lantern that is a checkpoint once lit. The object is where the mage stands to light it.
 */
export default class Lantern extends Phaser.GameObjects.Container {

	constructor(scene, x, y) {
		super(scene, x ?? 0, y ?? 0);

		// shape
		const shape = scene.add.rectangle(0, 0, 16, 22);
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

	kind = 'lantern';

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */
