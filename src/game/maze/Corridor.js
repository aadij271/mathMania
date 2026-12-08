import * as Phaser from 'phaser';
import { corridorPts } from './shared.js';

/* START OF COMPILED CODE */

/**
 * A straight-sided passage along a list of plane points "u,v u,v ...". Drag it to shift the whole passage.
 */
export default class Corridor extends Phaser.GameObjects.Container {

	constructor(scene, x, y) {
		super(scene, x ?? 0, y ?? 0);

		// shape
		const shape = scene.add.rectangle(0, 0, 24, 24);
		shape.isFilled = true;
		shape.fillColor = 9401574;
		shape.fillAlpha = 0.6;
		this.add(shape);

		/* START-USER-CTR-CODE */
		/* END-USER-CTR-CODE */
	}

	/** @type {string} */
	tag = "";
	/** @type {string} */
	points = "";
	/** @type {number} */
	radius = 28;
	/** @type {boolean} */
	open = true;

	/* START-USER-CODE */

	kind = 'corridor';
	get pts () { return corridorPts(this); }

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */
