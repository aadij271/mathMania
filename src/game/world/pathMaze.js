// Arcade physics can't do this shape, so the body is pulled back inside the corridors after every step.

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

    add (pts, r = 28, open = true)
    {
        const segs = [];
        for (let i = 0; i < pts.length - 1; i++) { segs.push([ pts[i], pts[i + 1] ]); }
        if (segs.length === 0) { segs.push([ pts[0], pts[0] ]); }
        this.pieces.push({ segs, r, open });
        return this.pieces.length - 1;
    }

    addNode (x, y, r = 60, open = true)
    {
        return this.add([ { x, y } ], r, open);
    }

    open (id) { this.pieces[id].open = true; }
    close (id) { this.pieces[id].open = false; }

    addBarrier (x, y, reach = 70)
    {
        this.barriers = this.barriers || [];
        this.barriers.push({ x, y, reach, on: true });
        return this.barriers.length - 1;
    }

    removeBarrier (id) { this.barriers[id].on = false; }

    static nearest (a, b, x, y)
    {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len2));
        return { x: a.x + t * dx, y: a.y + t * dy };
    }

    clamp (x, y, inset = 0)
    {
        let best = null;
        let bestD = Infinity;
        for (const piece of this.pieces)
        {
            if (!piece.open) { continue; }
            for (const [ a, b ] of piece.segs)
            {
                const n = PathMaze.nearest(a, b, x, y);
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

    inside (x, y)
    {
        return this.clamp(x, y).inside;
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
