// PathMaze keeps a physics body inside a maze of round-ended corridors seen from above.
// Arcade physics only knows rectangles, so after every physics step the body is pulled
// back inside the corridors. Barriers act as invisible seals across a corridor.

import { nearestOnSeg } from './plane.js';

export class PathMaze
{
    constructor (scene)
    {
        this.scene = scene;
        this.pieces = [];
        this.bodies = [];
        this.onStep = () => this.bodies.forEach((b) => this.constrain(b));
        scene.physics.world.on('worldstep', this.onStep);
        scene.events.once('shutdown', () => this.destroy());
    }

    add (pts, r = 28)
    {
        const segs = [];
        for (let i = 0; i < pts.length - 1; i++) { segs.push([ pts[i], pts[i + 1] ]); }
        if (segs.length === 0) { segs.push([ pts[0], pts[0] ]); }
        this.pieces.push({ segs, r });
        return this.pieces.length - 1;
    }

    addBarrier (x, y, reach = 70)
    {
        this.barriers = this.barriers || [];
        this.barriers.push({ x, y, reach, on: true });
        return this.barriers.length - 1;
    }

    removeBarrier (id) { this.barriers[id].on = false; }

    clamp (x, y, inset = 0)
    {
        let best = null;
        let bestD = Infinity;
        for (const piece of this.pieces)
        {
            for (const [ a, b ] of piece.segs)
            {
                const n = nearestOnSeg(a, b, x, y);
                const d = Math.hypot(x - n.x, y - n.y);
                const r = Math.max(2, piece.r - inset);
                if (d <= r) { return { x, y, inside: true }; }
                const over = d - r;
                if (over < bestD)
                {
                    bestD = over;
                    best = { x: n.x + (x - n.x) * r / d, y: n.y + (y - n.y) * r / d };
                }
            }
        }
        return best ? { ...best, inside: false } : { x, y, inside: true };
    }

    attach (body)
    {
        this.bodies.push(body);
    }

    constrain (b)
    {
        if (!b.enable) { return; }
        let cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        const half = b.width / 2;
        (this.barriers || []).forEach((w) =>
        {
            if (!w.on || Math.abs(cy - w.y) > w.reach || cx <= w.x - half || cx > w.x + 40) { return; }
            cx = w.x - half;
            b.x = cx - half;
            if (b.velocity.x > 0) { b.velocity.x = 0; }
        });
        const p = this.clamp(cx, cy, half);
        if (p.inside) { return; }
        const nx = cx - p.x;
        const ny = cy - p.y;
        const nl = Math.hypot(nx, ny) || 1;
        const into = (b.velocity.x * nx + b.velocity.y * ny) / nl;
        if (into > 0) { b.velocity.x -= (nx / nl) * into; b.velocity.y -= (ny / nl) * into; }
        b.x = p.x - b.width / 2;
        b.y = p.y - b.height / 2;
    }

    destroy ()
    {
        // On scene shutdown Phaser may already have torn the physics world down
        const world = this.scene.physics && this.scene.physics.world;
        if (world) { world.off('worldstep', this.onStep); }
        this.bodies = [];
        this.pieces = [];
    }
}
