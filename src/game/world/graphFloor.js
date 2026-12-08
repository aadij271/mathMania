// Arcade physics only does rectangles, so the floor is a list of spans with a height function
// each, and the body is settled onto them after every physics step. Gaps between spans are pits.

const STEP = 14;
const SNAP = 18;

export class GraphFloor
{
    constructor (scene)
    {
        this.scene = scene;
        this.spans = [];
        this.bodies = [];
        this.onStep = () => this.bodies.forEach((rec) => this.settle(rec));
        scene.physics.world.on('worldstep', this.onStep);
        scene.events.once('shutdown', () => this.destroy());
    }

    add (x0, x1, y)
    {
        const span = { x0, x1, y };
        this.spans.push(span);
        this.spans.sort((a, b) => a.x0 - b.x0);
        return span;
    }

    remove (span)
    {
        this.spans = this.spans.filter((s) => s !== span);
    }

    spanAt (x)
    {
        let found = null;
        for (const s of this.spans)
        {
            if (x >= s.x0 && x <= s.x1) { found = s; }
        }
        return found;
    }

    at (x)
    {
        const s = this.spanAt(x);
        return s ? s.y(x) : null;
    }

    attach (body)
    {
        const rec = { body, last: null };
        this.bodies.push(rec);
        return rec;
    }

    reset (body)
    {
        this.bodies.forEach((rec) => { if (rec.body === body) { rec.last = null; } });
    }

    settle (rec)
    {
        const b = rec.body;
        if (!b.enable) { return; }

        const last = rec.last;
        const cx = () => b.x + b.width / 2;   // body.center can lag behind collider separation
        let x = cx();
        let span = this.spanAt(x);
        let grounded = false;

        if (span)
        {
            const fy = span.y(x);
            const bottom = b.bottom;
            const sameSpan = !!last && last.span === span;
            const fromAbove = !last || last.bottom <= fy + STEP;
            const reach = sameSpan && last.grounded ? SNAP : 0;

            if (b.velocity.y >= 0 && (fromAbove || (sameSpan && last.grounded)) && bottom >= fy - reach)
            {
                b.y = fy - b.height;
                b.velocity.y = 0;
                b.blocked.down = true;
                b.blocked.none = false;
                grounded = true;
            }
            else if (!sameSpan && !fromAbove && last)
            {
                const fromLeft = last.x < span.x0 || (last.x <= span.x1 && last.x < (span.x0 + span.x1) / 2);
                const edge = fromLeft ? span.x0 - 0.5 : span.x1 + 0.5;
                b.x = edge - b.width / 2;
                b.velocity.x = 0;
                b.blocked[fromLeft ? 'right' : 'left'] = true;
                b.blocked.none = false;

                x = cx();
                span = this.spanAt(x);
                if (span && b.velocity.y >= 0 && last.grounded && last.span === span)
                {
                    b.y = span.y(x) - b.height;
                    b.velocity.y = 0;
                    b.blocked.down = true;
                    grounded = true;
                }
            }
        }

        rec.last = { x: cx(), bottom: b.bottom, span, grounded };
    }

    destroy ()
    {
        this.scene.physics.world.off('worldstep', this.onStep);
        this.bodies = [];
        this.spans = [];
    }
}
