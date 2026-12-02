export function getInteractiveFillGeometry(width, height, x, y) {
    const safeWidth = Number.isFinite(width) ? Math.max(0, width) : 0;
    const safeHeight = Number.isFinite(height) ? Math.max(0, height) : 0;

    if (safeWidth === 0 || safeHeight === 0) {
        return { x: 0, y: 0, size: 0 };
    }

    const safeX = Number.isFinite(x) ? Math.min(safeWidth, Math.max(0, x)) : safeWidth / 2;
    const safeY = Number.isFinite(y) ? Math.min(safeHeight, Math.max(0, y)) : safeHeight / 2;
    const farthestCorner = Math.max(
        Math.hypot(safeX, safeY),
        Math.hypot(safeWidth - safeX, safeY),
        Math.hypot(safeX, safeHeight - safeY),
        Math.hypot(safeWidth - safeX, safeHeight - safeY),
    );

    return {
        x: safeX,
        y: safeY,
        size: Math.ceil(farthestCorner * 2),
    };
}
