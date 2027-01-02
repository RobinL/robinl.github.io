const INK = '#453c33';
export const WINGS = [
    ['#89c8e1', '#c5e7f3'],
    ['#efaa51', '#ffe991'],
    ['#d59bc7', '#f9d4d2'],
    ['#e87d59', '#ffc086']
];

// A white tail, broad bands of gold and a little basket of pollen on the
// hind leg. Break up the silhouette with short tufts of coloured hairs.
function bumblebee({ frame, pen, spot, wash }) {
    frame('bumblebee');
    pen('M-6 6L-9 14L-15 16M2 6L1 14L-3 17M9 6L12 14L17 15', null, INK, 2);
    pen('M-22 4C-19 -8 -5 -11 3 -4C10 5 3 14 -9 14C-17 14 -23 9 -22 4Z',
        wash(-14, -3, 17, '#63554d', '#292531'));
    pen('M-16 -3Q-18 8 -12 14Q-24 11 -23 3Q-23 0 -16 -3Z',
        wash(-20, 2, 11, '#fffef0', '#c7bcac'));
    pen('M-9 -7Q-14 4 -7 14Q-2 14 1 11Q-5 2 -2 -7Z', '#ffc237');
    pen('M-20 1L-24 2M-21 5L-23 6M-17 11L-19 11', null, '#fff6db', 1.5);
    spot(4, 1, 11);
    spot(4, 1, 10, wash(0, -6, 18, '#716055', '#27222d'));
    pen('M3 -10Q8 -11 13 -6Q7 0 10 10L6 12Q-1 3 3 -10Z',
        wash(6, -5, 14, '#ffdf58', '#ed941d'));
    pen('M-9 -5L-11 -7M-8 12L-9 14M4 9L3 12M6 10L5 13M7 -8L6 -11', null, '#ffca3c', 1.6);
    spot(-9, 12.5, 3.9);
    spot(-9, 12.5, 2.9, '#e98d19');
    spot(-10, 12, 1, '#ffe861');
    pen('M12 -2Q10 -11 7 -13M16 -1Q19 -12 23 -9', null, INK, 1.4);
    spot(7, -13, 1.3);
    spot(23, -9, 1.3);
    spot(15, 4, 7.9, wash(13, 0, 11, '#5b5145', '#292632'));
    spot(17.5, 2, 3.5, '#fff9da');
    spot(18, 2.4, 2.3, '#28212e');
    spot(18.8, 1.2, 0.85, '#fffceb');
    pen('M14 7Q17 10 20 7', null, '#f8bf6e', 1);

    frame('bumblebee-wing');
    pen('M0 0C-9 4 -23 -1 -22 -8Q-20 -15 -5 -7Z', '#d6edf4cf', '#657578');
    pen('M0 0C-12 -3 -27 -20 -18 -24C-7 -29 2 -10 0 0Z',
        wash(-12, -19, 24, '#ffffffed', '#c6dfe5af'), '#65616b');
    pen('M-19 -7L-4 -2M-2 -3Q-9 -7 -17 -21M-11 -13L-11 -20M-6 -9L-3 -14', null, '#91abb6', 0.85);
    pen('M-16 -22Q-12 -23 -9 -20', null, '#fffffa', 1.7);
}

function peacock({ frame, pen, spot, wash }) {
    frame('peacock');
    pen('M0 -6Q-1 -16 -7 -23M0 -6Q1 -16 7 -23', null, INK, 1.2);
    for (const side of [-1, 1]) {
        spot(side * 7, -23, 1.45);
        spot(side * 2, -6, 2);
    }
    pen('M0 -6C-6 -3 -2 14 0 16C2 14 6 -3 0 -6Z', '#41313c');
    pen('M0 -3L0 2M-1 6H1M-1 9H1', null, '#b89060', 1.3);

    frame('peacock-wing');
    pen('M1 1Q21 -3 23 7L25 12L22 15L22 18L18 18L16 22L12 21C6 24 0 13 1 1Z',
        wash(11, 5, 18, '#c85634', '#422c37'));
    pen('M4 4Q13 8 16 18M5 7L9 19M4 4L19 8', null, '#ec9053', 0.8);
    pen('M1 3C3 -12 17 -25 29 -22L27 -17L29 -14L26 -10L26 -6L21 -4Q18 5 1 3Z',
        wash(9, -5, 21, '#ed6231', '#8b2531'));
    pen('M2 0L19 -11M2 2L18 -2M7 -10L16 -13', null, '#86292e', 1);
    pen('M7 -12Q18 -25 29 -22L27 -17L29 -14L26 -10L26 -6L21 -4L23 -14L13 -14Z', '#482e36');
    pen('M10 -14L14 -11M14 -17L17 -13M6 -8L10 -8', null, '#f6b743', 1.8);
    for (const [x, y, r] of [[15, 13, 6.3], [21, -13, 6.8]]) {
        spot(x, y, r + 0.8);
        spot(x, y, r, y < 0 ? '#ffd863' : '#d48e56');
        spot(x, y + 0.7, r - 0.9, '#2d2539');
        spot(x, y + 1.3, r - 2.1, '#579fd8');
        spot(x, y - 0.5, r - 3, '#302345');
        spot(x + 1, y - 1.5, 1.45, '#fffbd8');
    }
    pen('M10 19L12 19M21 6L22 8M19 0L20 -1M25 -20L26 -20', null, '#f7dcaa', 1.4);
}

// Keep small independent wing and body paintings instead of a Phaser atlas.
export function insectArt() {
    const frames = new Map();
    let ctx;
    function frame(name) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = 128;
        frames.set(name, tile);
        ctx = tile.getContext('2d');
        ctx.setTransform(2, 0, 0, 2, 64, 64);
        ctx.lineCap = ctx.lineJoin = 'round';
    }
    function pen(path, fill, stroke = INK, width = 1.1) {
        const shape = new Path2D(path);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(shape);
    }
    function spot(x, y, radius, colour = INK) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
    function wash(x, y, r, light, dark) {
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, light);
        gradient.addColorStop(1, dark);
        return gradient;
    }

    frame('butterfly');
    pen('M0 -5Q-3 -17 -9 -19M0 -5Q4 -18 9 -19', null);
    spot(-9, -19, 1.4);
    spot(9, -19, 1.4);
    spot(0, -6, 3.1);
    pen('M0 -5C-5 -4 -2 12 0 14C2 12 5 -4 0 -5', INK);
    pen('M-1 -3L-0.6 2', null, '#948565', 0.9);

    WINGS.forEach(([edge, base], i) => {
        frame('wing' + i);
        const wash = ctx.createRadialGradient(3, 0, 0, 3, 0, 27);
        wash.addColorStop(0, base);
        wash.addColorStop(0.79, edge);
        wash.addColorStop(1, '#796251');
        pen('M1 1Q17 -5 19 6Q21 10 17 13Q16 18 11 17Q4 19 1 5Z', wash);
        pen('M1 3C2 -10 19 -21 25 -17Q29 -14 25 -8Q26 -5 22 -3Q21 5 1 3Z', wash);
        pen('M2 2Q10 -5 24 -15M10 -5L21 -7M2 2Q8 6 14 14', null, '#50433280', 0.75);
        spot(20, -12, 2.6);
        spot(20.5, -12.5, 1.1, '#ffefc5');
        spot(18, -3, 1.5);
        spot(14, -1, 1.1);
        spot(10, 12, 1.8);
        spot(14, 9, 1.3);
        spot(12, -9, 1.4, '#ffffffae');
    });
    bumblebee({ frame, pen, spot, wash });
    peacock({ frame, pen, spot, wash });
    return frames;
}
