// Only while a tree grows, keep one cropped layer of the work already
// finished. Match the destination pixel grid, including a fractional
// trunk position, so the branches don't move as they settle.
export function treeLayer(left, top, width, height) {
    let layer;
    function release() {
        if (!layer) return;
        // Return the backing store promptly, including on mobile Safari.
        const image = layer.surface.canvas;
        image.width = image.height = 1;
        layer = null;
    }
    return (ctx, t) => {
        // Thumbnails and reduced motion skip growth entirely.
        if (t >= 1 && !layer) return null;
        const { a, b, c, d, e, f } = ctx.getTransform();
        if (b || c || a <= 0 || d <= 0 || a > 1 || d > 1) {
            release();
            return null;
        }
        if (layer && (t < layer.t || a !== layer.a || d !== layer.d || e !== layer.e || f !== layer.f)) release();
        if (!layer) {
            if (t >= 1) return null;
            const image = document.createElement('canvas');
            image.width = Math.ceil(width * a) + 2;
            image.height = Math.ceil(height * d) + 2;
            const x = Math.floor(e + left * a), y = Math.floor(f + top * d);
            const surface = image.getContext('2d');
            surface.setTransform(a, 0, 0, d, e - x, f - y);
            // Render each part in final quality as soon as it settles.
            // Avoid redrawing a thousand blossoms on the very last frame.
            surface.imageSmoothingQuality = 'high';
            layer = {
                a, d, e, f, surface, count: 0,
                draw(target) {
                    target.save();
                    target.resetTransform();
                    target.drawImage(image, x, y);
                    target.restore();
                    if (this.t >= 1) release();
                }
            };
        }
        layer.t = t;
        return layer;
    };
}
