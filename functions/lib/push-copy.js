"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COPY = void 0;
exports.hash = hash;
exports.pickVariant = pickVariant;
exports.renderCopy = renderCopy;
const MOON_LINES = {
    'New Moon': ['A blank page in the sky. What do you want to begin?', 'The dark moon favours quiet intentions.'],
    'Waxing Crescent': ['The Moon is growing. Small first steps count today.', 'Momentum is building. Feed one idea.'],
    'First Quarter': ['Half lit, half open. A good day to decide.', 'Friction today is a sign you are moving.'],
    'Waxing Gibbous': ['Almost full. Refine, don’t restart.', 'Polish what you started this month.'],
    'Full Moon': ['Everything is lit up today, feelings included.', 'A day to see clearly what has grown.'],
    'Waning Gibbous': ['The light turns inward. Share what you learned.', 'A good day to say thank you.'],
    'Last Quarter': ['Time to let one thing go.', 'Clear space for the next cycle.'],
    'Waning Crescent': ['Rest is productive today.', 'The cycle is closing. Go gently.'],
};
function moonLine(phase, i) {
    const l = MOON_LINES[phase] ?? MOON_LINES['Waxing Crescent'];
    return l[i % l.length];
}
exports.COPY = {
    morning: [
        v => ({ title: `Your sky for ${v.weekday} ✦`, body: v.headline ?? moonLine(v.moonPhase, 0) }),
        v => ({ title: `Good morning, ${v.sign}`, body: v.headline ?? moonLine(v.moonPhase, 1) }),
        v => ({ title: `${v.moonPhase} today ☽`, body: v.headline ? `${v.headline}` : moonLine(v.moonPhase, 0) }),
        v => ({ title: 'Today’s reading is ready', body: v.headline ? `“${v.headline}”` : moonLine(v.moonPhase, 1) }),
        v => ({ title: `A word for your ${v.weekday}`, body: v.headline ?? moonLine(v.moonPhase, 0) }),
    ],
    streak_risk: [
        v => ({ title: `Day ${v.streak + 1} is waiting`, body: 'One check-in keeps your rhythm. It takes ten seconds.' }),
        v => ({ title: 'How was today?', body: `Tap a mood to keep your ${v.streak}-day rhythm going.` }),
        v => ({ title: `${v.streak} days in a row ☽`, body: 'A quick check-in before the day ends?' }),
    ],
    challenge: [
        v => ({ title: `Day ${v.streak + 1} of 3 is waiting ✦`, body: v.streak === 2 ? 'One check-in today unlocks 24 hours of Premium.' : 'Check in today. Day 3 unlocks 24 hours of Premium.' }),
        v => ({ title: `${v.streak} of 3 done`, body: v.streak === 2 ? 'Tonight is the last step to your free Premium day.' : 'Keep your challenge going with a quick check-in.' }),
    ],
    new_moon: [
        () => ({ title: 'New Moon today ☽', body: 'A fresh cycle starts. Set one intention in your journal.' }),
        v => ({ title: `New Moon for ${v.sign}`, body: 'What would you like to grow over the next four weeks?' }),
    ],
    full_moon: [
        () => ({ title: 'Full Moon tonight ☽', body: 'Feelings run high. See how your mood moves with it.' }),
        v => ({ title: `Full Moon, ${v.sign}`, body: 'A day to notice what has come to light. Write it down.' }),
    ],
    major_transit: [
        v => ({ title: `${v.when}: ${v.transit}`, body: 'A strong moment in your chart. See what it means for you.' }),
        v => ({ title: `${v.transit}`, body: `${v.when} this one is personal. Your reading explains it.` }),
    ],
    transit_teaser: [
        v => ({ title: `${v.when}: a strong transit for you`, body: 'One of the bigger moments in your chart this month. Open to see which.' }),
        () => ({ title: 'Something is moving in your chart', body: 'A major transit is close. Find out what it touches.' }),
    ],
    weekly_ready: [
        () => ({ title: 'Your week ahead is ready ✦', body: 'The themes, the best days and what to watch out for.' }),
        v => ({ title: `${v.sign}, your week`, body: 'Your weekly deep dive just arrived.' }),
    ],
    soul_season: [
        v => ({ title: `You entered ${v.season}`, body: 'A new chapter in your Soul Season. See what it asks of you.' }),
    ],
    pass_ending: [
        () => ({ title: 'Your Premium day ends tonight', body: 'Have a last look at your patterns and transits. Keep it if it helps.' }),
    ],
    guest_save: [
        () => ({ title: 'Your chart lives only on this phone', body: 'Save it with a free account. It takes 30 seconds.' }),
    ],
    guest_pass: [
        () => ({ title: 'You earned a free Premium day ✦', body: 'Three days in a row. Create your free account to unlock it.' }),
    ],
    return_3: [
        v => ({ title: 'The sky kept moving', body: `It’s ${v.moonPhase.toLowerCase()} now. Here is what that means for you.` }),
        v => ({ title: `Hi ${v.sign}`, body: v.headline ? `Today: ${v.headline}` : moonLine(v.moonPhase, 0) }),
    ],
    return_7: [
        () => ({ title: 'Your journal misses you', body: 'One line about this week? No streak needed.' }),
    ],
};
function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
/** Deterministic variant for (user, day, kind), never the same index as last time. */
function pickVariant(uid, day, kind, lastIndex) {
    const n = exports.COPY[kind].length;
    let i = hash(`${uid}|${day}|${kind}`) % n;
    if (n > 1 && i === lastIndex)
        i = (i + 1) % n;
    return i;
}
function renderCopy(kind, index, v) {
    const t = exports.COPY[kind][index % exports.COPY[kind].length](v);
    return { title: t.title.slice(0, 80), body: t.body.slice(0, 180) };
}
//# sourceMappingURL=push-copy.js.map