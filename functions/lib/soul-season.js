"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.soulAnchor = soulAnchor;
const YEAR = 365.2422;
function phaseAngle(l) {
    return (((l.moon - l.sun) % 360) + 360) % 360;
}
function soulAnchor(lonAt, birthJd, nowMs, hasBirthTime) {
    const nowJd = nowMs / 86_400_000 + 2_440_587.5;
    const progressedJd = birthJd + (nowJd - birthJd) / YEAR; // 1 day per year
    const a = phaseAngle(lonAt(progressedJd));
    const b = phaseAngle(lonAt(progressedJd + 1)); // one progressed day = one real year
    const rate = (((b - a) % 360) + 360) % 360;
    return {
        angle: Math.round(a * 10) / 10,
        ratePerYear: Math.round(rate * 100) / 100,
        computedAt: new Date(nowMs).toISOString(),
        approximate: !hasBirthTime,
        version: 1,
    };
}
//# sourceMappingURL=soul-season.js.map