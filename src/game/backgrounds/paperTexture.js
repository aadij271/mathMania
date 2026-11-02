// Textured "real sheet of paper" graph background.
// Saved for use in a specific level. Usage inside a scene's create():
//   import { addPaperBackground } from '../backgrounds/paperTexture';
//   addPaperBackground(this);

export function addPaperBackground (scene)
{
    const width = scene.scale.width;
    const height = scene.scale.height;

    if (!scene.textures.exists('paper'))
    {
        createPaperTexture(scene, width, height);
    }
    return scene.add.image(0, 0, 'paper').setOrigin(0, 0);
}

function createPaperTexture (scene, width, height)
{
    const texture = scene.textures.createCanvas('paper', width, height);
    const ctx = texture.getContext();

    // Solid paper base color
    ctx.fillStyle = '#f4efe1';
    ctx.fillRect(0, 0, width, height);

    // Fine grain speckle
    const img = ctx.getImageData(0, 0, width, height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4)
    {
        const n = (Math.random() - 0.5) * 26;
        d[i] += n;
        d[i + 1] += n;
        d[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);

    // Paper fibers
    ctx.lineWidth = 0.9;
    for (let i = 0; i < 900; i++)
    {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const len = 4 + Math.random() * 14;
        const a = Math.random() * Math.PI * 2;
        ctx.strokeStyle = `rgba(130,105,70,${0.10 + Math.random() * 0.15})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(
            x + Math.cos(a) * len * 0.5 + (Math.random() - 0.5) * 3,
            y + Math.sin(a) * len * 0.5 + (Math.random() - 0.5) * 3,
            x + Math.cos(a) * len,
            y + Math.sin(a) * len
        );
        ctx.stroke();
    }

    // Printed grid: faded ink, slightly uneven strength and a tiny wobble
    const drawLine = (x1, y1, x2, y2, baseAlpha, lineWidth) =>
    {
        const segments = 24;
        ctx.lineWidth = lineWidth;
        for (let s = 0; s < segments; s++)
        {
            const t0 = s / segments;
            const t1 = (s + 1) / segments;
            const alpha = baseAlpha * (0.7 + Math.random() * 0.45);
            ctx.strokeStyle = `rgba(95,140,150,${alpha})`;
            ctx.beginPath();
            ctx.moveTo(x1 + (x2 - x1) * t0 + (Math.random() - 0.5) * 0.4,
                       y1 + (y2 - y1) * t0 + (Math.random() - 0.5) * 0.4);
            ctx.lineTo(x1 + (x2 - x1) * t1 + (Math.random() - 0.5) * 0.4,
                       y1 + (y2 - y1) * t1 + (Math.random() - 0.5) * 0.4);
            ctx.stroke();
        }
    };

    for (let x = 0; x <= width; x += 20)
    {
        const major = x % 100 === 0;
        drawLine(x + 0.5, 0, x + 0.5, height, major ? 0.38 : 0.18, major ? 1.3 : 0.7);
    }
    for (let y = 0; y <= height; y += 20)
    {
        const major = y % 100 === 0;
        drawLine(0, y + 0.5, width, y + 0.5, major ? 0.38 : 0.18, major ? 1.3 : 0.7);
    }

    texture.refresh();

}
