import * as Phaser from 'phaser';
import { curvePts } from './shared.js';

/* START OF COMPILED CODE */

/**
 * A passage that follows the graph of the function `fn` (a key of FUNCS in world/ll1Layout.js) from x = xFrom to xTo. Leave its position alone: the curve is where the formula says.
 */
export default class CurveCorridor extends Phaser.GameObjects.Container {

	constructor(scene, x, y) {
		super(scene, x ?? 0, y ?? 0);

		// shape
		const shape = scene.add.rectangle(0, 0, 24, 24);
		shape.isFilled = true;
		shape.fillColor = 15778620;
		shape.fillAlpha = 0.6;
		this.add(shape);

		/* START-USER-CTR-CODE */
		/* END-USER-CTR-CODE */
	}

	/** @type {string} */
	tag = "";
	/** @type {string} */
	fn = "";
	/** @type {number} */
	xFrom = 0;
	/** @type {number} */
	xTo = 1;
	/** @type {string} */
	start = "";
	/** @type {number} */
	radius = 28;
	/** @type {boolean} */
	open = true;

	/* START-USER-CODE */

	kind = 'curve';
	get pts () { return curvePts(this); }

	/* END-USER-CODE */
}

/* END OF COMPILED CODE */
