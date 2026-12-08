import * as Phaser from 'phaser';

/* START OF COMPILED CODE */

/**
 * A round chamber centred on the object (the start room).
 */
export default class Room extends Phaser.GameObjects.Container {

	constructor(scene, x, y) {
		super(scene, x ?? 0, y ?? 0);

		// shape
		const shape = scene.add.ellipse(0, 0, 120, 120);
		shape.isFilled = true;
		shape.fillColor = 3418458;
		shape.fillAlpha = 0.6;
		this.add(shape);

		/* START-USER-CTR-CODE */
		/* END-USER-CTR-CODE */
	}

	/** @type {string} */
	tag = "";
	/** @type {number} */
	radius = 60;

	/* START-USER-CODE */

	kind = 'room';
	open = true;

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */
