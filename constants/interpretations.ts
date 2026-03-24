// Static planet-in-sign interpretations.
// Key format: "{planet}_{sign}"
// Planets: sun, moon, rising, mercury, venus, mars, jupiter, saturn
// + generic house-based for uranus, neptune, pluto

export const PLANET_INTERPRETATIONS: Record<string, string> = {

  // ── Sun signs ──────────────────────────────────────────────────────────────

  sun_aries:
    'Your identity is forged in motion — you come alive when you\'re pioneering something new. Others see you as confident and direct, sometimes before you even realize you\'ve decided. You lead with instinct, and your greatest strength is the courage to begin.',

  sun_taurus:
    'You build your life around what\'s real and lasting — beauty, comfort, and things that endure. Others experience you as steady and dependable, someone who brings calm to chaos. Your identity deepens through what you create and what you hold.',

  sun_gemini:
    'You find yourself through ideas, conversations, and the endless play of connection. Your mind is your greatest tool — quick, associative, always reaching for the next angle. You\'re most yourself when you\'re learning, bridging worlds, or helping others think.',

  sun_cancer:
    'Your sense of self is woven into your relationships and your sense of home. You feel most alive when you\'re nurturing something — a person, a project, a sense of belonging. Emotional depth isn\'t a vulnerability for you; it\'s your superpower.',

  sun_leo:
    'You were made to create, express, and be seen. At your best, you bring joy and warmth into every room you enter — not because you demand attention, but because your presence is generous. Your identity expands when you\'re giving something of yourself to the world.',

  sun_virgo:
    'You find meaning in being useful — in the quiet satisfaction of doing something well, of making things work better. Your eye for detail isn\'t perfectionism; it\'s care. You\'re most yourself when your work actually matters to someone.',

  sun_libra:
    'You move through life as a natural diplomat, seeking beauty, balance, and connection. Your identity is shaped through relationship — you understand yourself best in dialogue with others. The tension you live with is the gap between what\'s fair and what\'s real.',

  sun_scorpio:
    'Your identity runs deep, like water over rock — you\'re shaped by what you\'ve survived and transformed. You see through surfaces instinctively and feel drawn to the places others avoid. At your core, you\'re not afraid of the dark; you\'re interested in what lives there.',

  sun_sagittarius:
    'You\'re built for exploration — of ideas, of places, of the stories that explain why we\'re here. Your identity expands through experience, and you need room to roam: mentally, physically, spiritually. You\'re most yourself when you\'re reaching toward something bigger.',

  sun_capricorn:
    'You find your identity through discipline, structure, and long-term achievement. Others see you as competent and dependable — someone who earns respect through action, not words. Your power grows quietly, year by year.',

  sun_aquarius:
    'You carry an independent vision of how things could be — and you can\'t stop yourself from working toward it. Your identity is rooted in your values, not in fitting in, even when that costs you something. You\'re most yourself when you\'re building something that outlasts you.',

  sun_pisces:
    'Your identity is fluid, imaginative, and deeply attuned to the unseen. You absorb the world through feeling rather than analysis, which gives you remarkable empathy and artistic depth. You\'re most yourself when you\'re surrendered to something larger — a creative act, a moment of connection, the quiet of your own inner world.',

  // ── Moon signs ─────────────────────────────────────────────────────────────

  moon_aries:
    'Your emotional life moves fast — you feel it, and you act on it. Processing happens in motion, not stillness. You need to feel like you\'re moving forward; being stuck is genuinely painful for you.',

  moon_taurus:
    'You feel safest when life is stable and sensual. Routine comforts you. You process emotions slowly but deeply, and you need physical comfort — good food, soft textures, nature — to feel grounded.',

  moon_gemini:
    'Your emotional world is verbal — you process by talking, writing, or finding the right words to name what you feel. Emotions can feel slippery to you until you can articulate them. You need mental stimulation to feel emotionally regulated.',

  moon_cancer:
    'You feel everything deeply and instinctively — your inner world is vivid and real. Home and close relationships are where you recharge; isolation feels like exposure. You need to feel safe before you can be vulnerable.',

  moon_leo:
    'You need warmth, recognition, and heartfelt connection to feel emotionally nourished. Appreciation isn\'t vanity for you — it\'s the language of love you speak and need back. Your emotional world is generous and expressive.',

  moon_virgo:
    'You process emotions through doing — organizing, helping, analyzing what went wrong. Uncertainty makes you anxious; having a plan calms you. You\'re kindest with yourself when you let feelings be messy without immediately fixing them.',

  moon_libra:
    'You find emotional equilibrium through connection, harmony, and beauty. Conflict feels genuinely uncomfortable to you, not because you\'re conflict-averse, but because disharmony registers as a kind of pain. You need relationships that feel fair and reciprocal.',

  moon_scorpio:
    'Your emotional life is intense, private, and fiercely perceptive. You rarely show what you\'re really feeling, but underneath, you feel everything. Trust takes time, but once given, it\'s total.',

  moon_sagittarius:
    'Your emotional world craves freedom, meaning, and adventure. You process feelings by moving through them — physically, philosophically. Being confined, emotionally or otherwise, is what makes you truly restless.',

  moon_capricorn:
    'You manage your emotional life with discipline and self-control, which can look like stoicism from the outside. You feel safer being productive than vulnerable. Giving yourself permission to just feel — without it leading anywhere — is the inner work of your lifetime.',

  moon_aquarius:
    'You process emotions at a slight remove — not coldly, but analytically. Your feelings make more sense to you when you can see the pattern behind them. You need space and independence to feel emotionally balanced.',

  moon_pisces:
    'Your emotional world is porous and empathic — you absorb the feelings of everyone around you, sometimes without realizing it. Solitude and creative expression are how you find yourself again. Your gift is compassion; the practice is learning where you end and others begin.',

  // ── Rising signs ───────────────────────────────────────────────────────────

  rising_aries:
    'The world meets you as direct, energetic, and immediate. You dive in before others have finished thinking, which reads as confidence — because it is. Your first instinct is to initiate.',

  rising_taurus:
    'You come across as calm, grounded, and reassuring — the kind of person others automatically trust. You take your time entering new situations, not from hesitation but from care. Your presence is steady in a way that makes people feel safe.',

  rising_gemini:
    'People meet you as curious, adaptable, and quick — you light up in conversation and make others feel interesting. You shift easily between registers, which can make you hard to pin down. The gift is versatility; the edge to watch is staying in your own depth.',

  rising_cancer:
    'The world sees you as nurturing and emotionally intuitive. Your first instinct in any new situation is to protect — yourself and others. You lead with empathy, even when you don\'t mean to.',

  rising_leo:
    'You enter a room and it notices. There\'s something warm and magnetic about your presence — not arrogance, but an aliveness that draws people in. You\'re at your best when you\'re generous with that energy.',

  rising_virgo:
    'You present as careful, competent, and quietly helpful. Others sense that you notice things — small details, inconsistencies, what needs fixing. You earn trust gradually and thoroughly, which makes it last.',

  rising_libra:
    'You move through the world with grace and a genuine interest in others. People experience you as fair, pleasant, and appealing — someone who makes situations feel more civilized. Your challenge is letting yourself be seen before you\'ve made everything perfect.',

  rising_scorpio:
    'You carry a quiet intensity that people feel before they understand it. You don\'t need to say much — your presence does the work. People trust you with things they\'ve never told anyone, often before they know why.',

  rising_sagittarius:
    'People experience you as open, enthusiastic, and irreverent in the best way. You move through the world like someone on their way to something interesting. Your directness can land as bluntness, but it also lands as honesty — which people value more.',

  rising_capricorn:
    'You project competence and composure, even when you feel neither. The world reads you as someone who has their act together, which creates both opportunity and the quiet pressure to hold it together. Your warmth is real; it just takes time to surface.',

  rising_aquarius:
    'You come across as original, a little detached, and genuinely interesting. People sense that you\'re not playing by the usual rules, which can be magnetic or unnerving depending on who they are. Your best relationships begin with someone finding you strange in a good way.',

  rising_pisces:
    'The world meets you as gentle, dreamy, and surprisingly deep. You\'re hard to read and easy to underestimate — both of which suit you fine. You absorb the atmosphere of every room you enter, and people feel that attentiveness as kindness.',

  // ── Mercury signs ──────────────────────────────────────────────────────────

  mercury_aries:
    'You think fast and speak before you\'ve finished forming the thought — which often turns out to be right. Your communication is direct, sometimes blunt, and refreshingly honest. Your greatest mental gift is the ability to cut through noise and find the point.',

  mercury_taurus:
    'Your mind moves deliberately and builds solid conclusions. You need time to process, but what you arrive at tends to be reliable and well-grounded. You communicate with warmth and practicality, and people find your words trustworthy.',

  mercury_gemini:
    'Your mind is one of your most defining features — quick, curious, and capable of holding multiple perspectives at once. You\'re a natural communicator, storyteller, and connector of ideas. The challenge is depth over speed.',

  mercury_cancer:
    'You think through feeling as much as logic. Your mind is deeply intuitive and retentive — you rarely forget how something felt. In communication, you\'re more interested in emotional truth than technical accuracy.',

  mercury_leo:
    'You communicate with flair and conviction. Your ideas are bold, and you have a gift for making complex things feel exciting. You\'re at your best when you\'re presenting or performing your thinking to an audience that\'s genuinely engaged.',

  mercury_virgo:
    'Your mind is analytical, precise, and relentlessly practical. You notice what others miss and think in systems — always looking for how to improve, refine, and make something work better. Your writing and speaking are clear and useful.',

  mercury_libra:
    'You\'re a natural mediator — you instinctively see both sides and communicate with tact and diplomacy. Your mind seeks balance and beauty in ideas, and you\'re skilled at making difficult conversations feel fair. The challenge is decisiveness.',

  mercury_scorpio:
    'Your mind cuts deep. You\'re not interested in surface-level conversation — you want to understand what\'s really going on, what people are really saying. You have a gift for research, investigation, and seeing through pretense.',

  mercury_sagittarius:
    'You think in big pictures, philosophies, and patterns. Your mind is expansive, optimistic, and always reaching toward the next horizon. You\'re a natural teacher and storyteller, but precision and follow-through can be a stretch.',

  mercury_capricorn:
    'You\'re a strategic, disciplined thinker. Your mind is organized and goal-oriented — you communicate in clear, authoritative terms and prefer substance over style. You take ideas seriously and expect others to do the same.',

  mercury_aquarius:
    'Your mind is ahead of its time. You think in systems, innovations, and ideals, often arriving at conclusions that others catch up to later. You\'re at your best in collaborative intellectual environments where originality is valued.',

  mercury_pisces:
    'You think in images, symbols, and feelings rather than linear logic. Your mind is deeply imaginative and absorptive — you process intuitively and communicate with empathy and nuance. The challenge is translating your inner knowing into concrete words.',

  // ── Venus signs ────────────────────────────────────────────────────────────

  venus_aries:
    'You love boldly and pursue what attracts you without hesitation. In relationships, you need excitement, passion, and a partner who can hold their own. You\'re most alive romantically when there\'s a spark of pursuit and challenge.',

  venus_taurus:
    'You love through presence, loyalty, and the slow building of something real. You crave physical affection, sensory pleasure, and stability in relationships. You\'re one of the most devoted partners in the zodiac — and one of the most stubborn when your values are threatened.',

  venus_gemini:
    'You need mental stimulation in your relationships — someone who keeps you interested, who surprises you with ideas, who can make you laugh. You love with wit and lightness, and you need variety to stay engaged.',

  venus_cancer:
    'You love by nurturing, protecting, and creating a sense of home. In relationships, you need emotional security and reciprocity. You give deeply once trust is established, and you need to know that what you offer is actually received.',

  venus_leo:
    'You love generously and with full presence — romance is a creative act for you, something to be celebrated and performed with warmth. You need to feel adored and to adore in return. You thrive in partnerships that feel special, even theatrical.',

  venus_virgo:
    'You express love through service, attention to detail, and genuine helpfulness. Your affection is practical and precise — you show up in ways that actually matter. The challenge is remembering that love doesn\'t always need to be earned through usefulness.',

  venus_libra:
    'You\'re drawn to beauty, harmony, and partnership. In love, you seek a true equal — someone with whom you can build something graceful and fair. You\'re a natural romantic who genuinely enjoys the rituals of connection.',

  venus_scorpio:
    'You love with intensity and total commitment. Half measures don\'t interest you — you want depth, transformation, and a love that changes you. Trust is everything, and once broken, it\'s very hard to rebuild.',

  venus_sagittarius:
    'You love with freedom and adventure. A partner who can grow alongside you, travel with you — physically or intellectually — is what you\'re really after. You need space to roam within any relationship, or you\'ll feel caged.',

  venus_capricorn:
    'You\'re a serious partner who takes commitment deeply. You express love through reliability, building, and long-term investment. Romance may take time to warm up, but once it does, your devotion is unwavering.',

  venus_aquarius:
    'You love in unconventional ways — friendship, shared values, and intellectual kinship matter more to you than traditional romance. You need a partner who respects your independence and shares your vision of a better world.',

  venus_pisces:
    'You love with boundless compassion and idealism. You see the best in the people you love and offer them a quality of devotion that borders on the sacred. The practice is discerning between the person they are and the person you dream they could be.',

  // ── Mars signs ─────────────────────────────────────────────────────────────

  mars_aries:
    'You act with speed, courage, and complete conviction. Your drive is direct — when you want something, you go after it without hesitation. The challenge is patience and follow-through once the initial thrill fades.',

  mars_taurus:
    'Your drive is slow to start but incredibly persistent. You don\'t sprint — you endure. Once you commit to something, you work at it steadily until it\'s done. Your willpower is one of your greatest assets.',

  mars_gemini:
    'Your energy is scattered across many interests, which means you can accomplish a surprising amount — though rarely in a straight line. You\'re energized by mental challenge, novelty, and the freedom to change direction.',

  mars_cancer:
    'You fight for what you love, not for what you want to win. Your drive is deeply connected to protection — of your home, your people, your emotional safety. You can be surprisingly fierce when something you care about is threatened.',

  mars_leo:
    'You pursue your goals with flair and a genuine desire to be seen doing so. Your drive is theatrical and generous — you want to be the best, and you\'re willing to put in the work to get there. Recognition fuels you.',

  mars_virgo:
    'Your energy is focused, precise, and deeply practical. You work best when there\'s a clear system and measurable improvement to be made. You can achieve extraordinary things through methodical effort and high standards.',

  mars_libra:
    'You channel your drive through collaboration, fairness, and social strategy. You can be surprisingly assertive when you believe something is unjust. You do your best work in partnership.',

  mars_scorpio:
    'Your drive operates like a deep current — powerful, focused, and not easily redirected. You pursue what you want with total determination and a strategy that others rarely see coming. You don\'t quit.',

  mars_sagittarius:
    'Your drive is fueled by meaning and freedom. You do your best work when you\'re pursuing something that genuinely matters to you. The challenge is channeling your enthusiasm into sustained effort.',

  mars_capricorn:
    'You\'re one of the most effective signs for getting things done over the long term. Your ambition is disciplined, your effort is consistent, and you know how to delay gratification in service of real goals. You build things that last.',

  mars_aquarius:
    'Your drive is unconventional and idealistic — you work best when you\'re advancing a cause or building something that serves more than yourself. You can be surprisingly rebellious when you\'re forced into systems that feel unnecessary.',

  mars_pisces:
    'Your energy flows best when you\'re working toward something that moves you emotionally or spiritually. Direct confrontation drains you; creative action energizes you. You\'re more effective than you look, especially when inspired.',

  // ── Jupiter signs ──────────────────────────────────────────────────────────

  jupiter_aries:
    'You grow through bold action, leadership, and the courage to start. Your greatest luck comes when you take the initiative and trust your instincts. You\'re at your best when you\'re pioneering something.',

  jupiter_taurus:
    'Your expansion comes through building, enjoying, and creating lasting value. You grow when you invest in quality — of experience, of relationship, of craft. Financial and physical abundance come through patience and sensory trust.',

  jupiter_gemini:
    'You grow through learning, communicating, and the breadth of your connections. Knowledge feels like wealth to you. Your luck expands through curiosity, networking, and embracing intellectual variety.',

  jupiter_cancer:
    'Your greatest growth comes through emotional depth, family, and nurturing others. You expand when you feel at home in yourself. Abundance often arrives through care — the care you give and the care you allow yourself to receive.',

  jupiter_leo:
    'You grow through creative expression, generosity, and genuine self-confidence. Your presence is your asset. You expand when you show up fully, take center stage when called, and let your warmth be freely given.',

  jupiter_virgo:
    'You grow through mastery, service, and methodical improvement. Your luck is earned through attention to detail and genuine usefulness to others. You thrive when your work has real-world impact.',

  jupiter_libra:
    'Your expansion comes through partnership, beauty, and fairness. You grow in relationship — both romantic and collaborative. Your luck improves when you invest in the quality of your connections.',

  jupiter_scorpio:
    'You grow through transformation, depth, and facing what others avoid. Your greatest luck comes through periods of intense change. You find abundance in places others fear to look.',

  jupiter_sagittarius:
    'This is Jupiter in its home sign — you\'re naturally expansive, philosophical, and fortune tends to find you when you follow your curiosity. Travel, study, and adventures in ideas are your highways to growth.',

  jupiter_capricorn:
    'Your growth is long, steady, and real. You expand through discipline, ambition, and long-term vision. Your luck is built rather than found, and it tends to compound over time.',

  jupiter_aquarius:
    'You grow by thinking differently and contributing to something larger than yourself. Your expansion is tied to innovation, community, and the courage to live by your own values.',

  jupiter_pisces:
    'Your growth is spiritual, imaginative, and deeply compassionate. You expand when you trust your intuition and surrender to the flow of life. Abundance comes through openness, creativity, and generosity.',

  // ── Saturn signs ───────────────────────────────────────────────────────────

  saturn_aries:
    'Saturn in Aries asks you to develop courage and independence through discipline rather than impulse. Your challenge is learning to act boldly and sustainably — not in bursts of fire, but with consistent, earned confidence.',

  saturn_taurus:
    'Your work is to build real security — not the illusion of it. Saturn here teaches patience, resourcefulness, and the value of what truly lasts. Financial and material stability come slowly but are worth more for it.',

  saturn_gemini:
    'Saturn in Gemini calls you to develop depth in your thinking and consistency in your communication. You\'re being asked to do the work of truly understanding something — not just collecting information, but earning knowledge.',

  saturn_cancer:
    'Your deepest work involves emotional security — learning to provide it for yourself before requiring it from others. Saturn here can make vulnerability feel dangerous, but it also points toward profound emotional strength.',

  saturn_leo:
    'Saturn in Leo asks you to develop genuine confidence — not performance, but the real thing. The creative and expressive gifts you work hardest for will be the ones that last. Approval from within matters more than applause.',

  saturn_virgo:
    'You\'re called to develop practical excellence, but also to release perfectionism. Saturn here brings rigorous standards and the discipline to meet them — the work is learning when done is better than perfect.',

  saturn_libra:
    'Saturn in Libra asks you to build partnerships based on genuine equality and mutual respect. The work involves learning to make decisions and stand by them, especially when harmony is at stake.',

  saturn_scorpio:
    'Your work involves facing transformation without flinching. Saturn in Scorpio asks you to build trust, handle power responsibly, and move through depth without getting lost in it.',

  saturn_sagittarius:
    'Saturn in Sagittarius asks you to build your beliefs on something real — to do the philosophical and spiritual work, not just the wandering. Your freedom is earned through focus, not avoided through perpetual movement.',

  saturn_capricorn:
    'This is Saturn in its home sign — capable, disciplined, and seriously oriented toward long-term achievement. Your work is to build something that matters, and to learn the difference between ambition and worth.',

  saturn_aquarius:
    'You\'re called to build systems that actually serve people — not just ideas, but real structures. Saturn here asks for disciplined innovation: the hard work of making change that lasts.',

  saturn_pisces:
    'Saturn in Pisces asks you to bring structure to your inner world — to give form to your dreams, boundaries to your compassion, and discipline to your spiritual life. The work is grounding without losing the magic.',
};

// Human-readable house labels for the chart UI
export const HOUSE_LABELS: Record<number, string> = {
  1:  'House 1 · Identity & Self',
  2:  'House 2 · Values & Resources',
  3:  'House 3 · Communication & Learning',
  4:  'House 4 · Home & Roots',
  5:  'House 5 · Creativity & Joy',
  6:  'House 6 · Daily Life & Health',
  7:  'House 7 · Partnerships',
  8:  'House 8 · Transformation & Intimacy',
  9:  'House 9 · Beliefs & Exploration',
  10: 'House 10 · Career & Legacy',
  11: 'House 11 · Community & Vision',
  12: 'House 12 · Inner World & Healing',
};

// ── Big Three helpers ─────────────────────────────────────────────────────────

type Element = 'Fire' | 'Earth' | 'Air' | 'Water';

const SIGN_ELEMENTS: Record<string, Element> = {
  aries: 'Fire', leo: 'Fire', sagittarius: 'Fire',
  taurus: 'Earth', virgo: 'Earth', capricorn: 'Earth',
  gemini: 'Air', libra: 'Air', aquarius: 'Air',
  cancer: 'Water', scorpio: 'Water', pisces: 'Water',
};

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function elementOf(sign: string): Element {
  return SIGN_ELEMENTS[sign.toLowerCase()] ?? 'Earth';
}

function getElementBlend(el1: Element, el2: Element): string {
  if (el1 === el2) {
    const descriptions: Record<Element, string> = {
      Fire:  'intensely dynamic',
      Earth: 'deeply grounded',
      Air:   'highly intellectual',
      Water: 'profoundly emotional',
    };
    return descriptions[el1];
  }
  const combo = [el1, el2].sort().join('-');
  const blends: Record<string, string> = {
    'Air-Fire':   'enthusiastic and expressive',
    'Earth-Fire': 'driven yet practical',
    'Fire-Water': 'passionate yet sensitive',
    'Air-Earth':  'thoughtful and methodical',
    'Air-Water':  'imaginative and empathic',
    'Earth-Water':'nurturing and resilient',
  };
  return blends[combo] ?? 'richly layered';
}

const RISING_IMPRESSIONS: Record<string, string> = {
  aries:       'bold and immediate',
  taurus:      'calm, grounded, and reliable',
  gemini:      'curious, quick, and sociable',
  cancer:      'warm, nurturing, and intuitive',
  leo:         'radiant, generous, and magnetically alive',
  virgo:       'careful, competent, and quietly helpful',
  libra:       'graceful, fair-minded, and socially elegant',
  scorpio:     'quietly intense and deeply perceptive',
  sagittarius: 'open, enthusiastic, and refreshingly direct',
  capricorn:   'composed, capable, and quietly authoritative',
  aquarius:    'original, a little unexpected, and genuinely interesting',
  pisces:      'gentle, dreamy, and surprisingly perceptive',
};

const SUN_MOON_BLEND: Record<string, string> = {
  'Fire-Fire':   'Your inner world and outer identity share the same combustible energy — you live fully and expressively, though rest and reflection are worth cultivating.',
  'Earth-Earth': 'You have a deeply consistent nature — what you feel and what you show tend to align, creating a reliable and grounded presence.',
  'Air-Air':     'Your mind is both your compass and your comfort — you process and communicate with ease, and your life works best when there\'s room for intellectual freedom.',
  'Water-Water': 'You experience life through deep feeling — your emotional sensitivity is both your gift and your growing edge, and creative expression helps you translate the interior world.',
  'Fire-Earth':  'Your passionate drive is grounded by a need for tangible results — you have the vision and the follow-through, though impatience can surface when progress feels slow.',
  'Earth-Fire':  'A practical exterior meets an emotionally intense interior — you often feel more than you show, and your most important work involves trusting that instinct.',
  'Air-Water':   'You bridge intellect and emotion in ways that others rarely manage. You can name what others only feel, which makes you a gifted communicator and listener.',
  'Water-Air':   'Emotionally fluent and intellectually alive, you need both connection and space. You\'re at your best when you can think through what you feel and feel through what you know.',
  'Fire-Water':  'Outwardly bold, inwardly sensitive — you often surprise people with the depth underneath your confidence. Your greatest work lives at the intersection of courage and vulnerability.',
  'Water-Fire':  'A deep emotional core powers an energetic and expressive life. You feel everything, and you\'re learning to channel that intensity into something that lasts.',
  'Earth-Air':   'You\'re a natural builder of ideas — methodical enough to finish what you start, and curious enough to keep exploring. Your thinking is both original and practical.',
  'Air-Earth':   'You bring structure to ideas and clarity to complexity. Your challenge is honoring the emotional undercurrent that runs beneath your pragmatic surface.',
};

function getSunMoonBlend(sunSign: string, moonSign: string): string {
  const sunEl = elementOf(sunSign);
  const moonEl = elementOf(moonSign);
  const key = `${sunEl}-${moonEl}`;
  return SUN_MOON_BLEND[key] ?? 'Your Sun and Moon create a nuanced inner landscape worth exploring in depth.';
}

export function getBigThreeInterpretation(
  sunSign: string,
  moonSign: string,
  risingSign: string,
): string {
  const sun    = capitalize(sunSign);
  const moon   = capitalize(moonSign);
  const rising = capitalize(risingSign);
  const sunEl  = elementOf(sunSign);
  const moonEl = elementOf(moonSign);
  const blend  = getElementBlend(sunEl, moonEl);
  const risingImpression = RISING_IMPRESSIONS[risingSign.toLowerCase()] ?? 'distinctive and memorable';
  const sunMoonText = getSunMoonBlend(sunSign, moonSign);

  return `Your ${sun} Sun and ${moon} Moon create a ${blend} foundation. ${sunMoonText} With ${rising} Rising, others first experience you as ${risingImpression} — a first impression that may or may not tell the whole story of who you actually are.`;
}

// ── Aspect descriptions ───────────────────────────────────────────────────────

export interface AspectDescription {
  label: string;
  type: 'harmony' | 'challenge' | 'union';
  short: string;
}

export function getAspectDescription(
  planet1: string,
  planet2: string,
  aspectType: string,
): AspectDescription {
  const p1 = planet1.toLowerCase();
  const p2 = planet2.toLowerCase();
  const key = [p1, p2].sort().join('_');

  const ASPECT_SHORTS: Record<string, Record<string, string>> = {
    sun_moon: {
      conjunction: 'Inner feeling and outer identity are fused — a powerful sense of self.',
      trine:       'Your emotional needs and life purpose flow together with natural ease.',
      sextile:     'Your heart and your drive support each other with gentle, productive friction.',
      square:      'Tension between who you are and what you need — a lifelong creative challenge.',
      opposition:  'Sun and Moon in opposition asks for integration of opposite drives.',
    },
    sun_venus: {
      conjunction: 'Your identity and values are deeply aligned — you attract what you love.',
      trine:       'Creativity and affection come naturally to you.',
      sextile:     'You express charm and warmth with a light touch.',
      square:      'Creative tension between your will and your desires.',
      opposition:  'You seek yourself through others, and others through yourself.',
    },
    moon_venus: {
      conjunction: 'Emotional warmth and love flow from the same source in you.',
      trine:       'You give and receive affection with ease and grace.',
      sextile:     'Your emotional instincts and aesthetic sense reinforce each other.',
      square:      'There can be conflict between what you feel and what you want.',
      opposition:  'Balancing nurturing and romance is a central theme.',
    },
    mars_venus: {
      conjunction: 'Desire and action are fused — passion drives you forward.',
      trine:       'You move toward what you want with grace and momentum.',
      sextile:     'Attraction and assertion balance well in you.',
      square:      'Tension between love and aggression creates dynamic energy.',
      opposition:  'You\'re learning to integrate wanting and attracting.',
    },
    moon_saturn: {
      conjunction: 'Emotional depth earned through time and discipline.',
      trine:       'Your emotional structure is a strength, not a limitation.',
      sextile:     'Stability and feeling support each other productively.',
      square:      'Vulnerability and self-protection are in active dialogue.',
      opposition:  'Freedom and security pull in opposite directions emotionally.',
    },
    mercury_sun: {
      conjunction: 'Your mind and identity are tightly woven — thinking is how you know yourself.',
      trine:       'Communication and self-expression flow together naturally.',
      sextile:     'Your intellect supports your sense of purpose in practical ways.',
      square:      'You sometimes think yourself out of simply being — clarity costs effort.',
      opposition:  'Your ideas and your identity occasionally pull in different directions.',
    },
    mars_sun: {
      conjunction: 'Will and drive are united — when you act, you act with your whole self.',
      trine:       'Energy, confidence, and momentum come easily to you.',
      sextile:     'Your drive and direction align — initiative feels natural.',
      square:      'Inner friction between desire and direction fuels growth through challenge.',
      opposition:  'You encounter your own ambition reflected in others — and learn from it.',
    },
    jupiter_sun: {
      conjunction: 'Optimism and identity are fused — you believe in yourself and in possibility.',
      trine:       'Confidence, opportunity, and growth flow toward you when you show up fully.',
      sextile:     'A quiet luck accompanies your efforts — you know how to make the most of openings.',
      square:      'Expansion meets overreach — the invitation is to grow without losing groundedness.',
      opposition:  'You encounter abundance through relationship, and learn to balance giving with receiving.',
    },
    saturn_sun: {
      conjunction: 'Discipline and identity are forged together — you take yourself and your work seriously.',
      trine:       'Your ambition is matched by patience — you build slowly and lastingly.',
      sextile:     'Structure supports your goals; consistency is one of your quiet powers.',
      square:      'You know the weight of responsibility deeply — the challenge is letting yourself be enough.',
      opposition:  'External pressure reveals the places where you need to strengthen your foundation.',
    },
    neptune_sun: {
      conjunction: 'Imagination and identity are intertwined — you see the world as it could be.',
      trine:       'Creativity and spiritual sensitivity flow through your sense of self effortlessly.',
      sextile:     'Your intuition and idealism enhance who you are without overtaking your clarity.',
      square:      'The line between vision and illusion is one you\'re always working to clarify.',
      opposition:  'You learn to see yourself more clearly by encountering the ideals you project onto others.',
    },
    pluto_sun: {
      conjunction: 'Transformation and identity are inseparable — you are someone who rebuilds from within.',
      trine:       'Your depth and intensity work for you; power flows through your authenticity.',
      sextile:     'You access personal power quietly and effectively.',
      square:      'Power, will, and control are lifelong themes — the work is learning what you truly own.',
      opposition:  'Power dynamics in relationships push you toward an honest reckoning with your own.',
    },
    uranus_sun: {
      conjunction: 'Originality and identity are fused — you were never meant to fit the mold.',
      trine:       'Innovation and independence flow naturally from who you are.',
      sextile:     'Your individuality opens doors that conformity would keep closed.',
      square:      'The tension between belonging and being yourself is a defining creative pressure.',
      opposition:  'Freedom comes into focus through the mirror of your relationships.',
    },
    mercury_moon: {
      conjunction: 'Thought and feeling are intertwined — you process emotions through language and ideas.',
      trine:       'Your mind and heart speak the same language, which makes you a natural communicator.',
      sextile:     'Emotional intelligence and verbal clarity reinforce each other.',
      square:      'There\'s sometimes a gap between what you feel and what you can articulate.',
      opposition:  'Your head and heart give different readings — learning to hear both is the work.',
    },
    mars_moon: {
      conjunction: 'Feeling and drive are fused — your emotions are immediate and physical.',
      trine:       'Your instincts and initiative work together; you act on what you feel.',
      sextile:     'Emotional energy moves productively into action.',
      square:      'Emotional reactivity and drive create friction — a powerful but demanding combination.',
      opposition:  'The tension between vulnerability and assertion is a central relationship theme.',
    },
    jupiter_moon: {
      conjunction: 'Emotional generosity and optimism are your natural defaults.',
      trine:       'You feel most at home when you\'re growing, learning, or helping others expand.',
      sextile:     'Emotional wellbeing and opportunity for growth reinforce each other.',
      square:      'Emotional excess — too much feeling, too much expectation — is something you\'re learning to calibrate.',
      opposition:  'You find emotional meaning through others, and sometimes project your own needs outward.',
    },
    moon_neptune: {
      conjunction: 'Your emotional world is boundless — sensitivity, imagination, and empathy run deep.',
      trine:       'Intuition and feeling flow together beautifully; you pick up on what others miss.',
      sextile:     'Your spiritual sensitivity is a quiet gift that enhances your emotional life.',
      square:      'The line between your feelings and others\' is worth tending — boundaries protect your energy.',
      opposition:  'Idealized feelings and real ones come into contrast — discernment is a learned skill.',
    },
    moon_uranus: {
      conjunction: 'You need emotional freedom as much as connection — unpredictability is part of your inner landscape.',
      trine:       'Emotional originality and independence feel liberating rather than isolating.',
      sextile:     'You can be emotionally present and free at once — an unusual and valuable combination.',
      square:      'The need for closeness and the need for space are in active tension.',
      opposition:  'Relationships ask you to balance intimacy with independence.',
    },
    moon_pluto: {
      conjunction: 'Your emotional life is intense, private, and transformative — you feel things to their core.',
      trine:       'Emotional depth works in your favor; you heal and empower through intimacy.',
      sextile:     'You can access the deep layers of your emotional life without being overwhelmed by them.',
      square:      'Power and vulnerability in relationships are lifelong teaching grounds.',
      opposition:  'You encounter your own emotional intensity through the people you love most.',
    },
    mercury_venus: {
      conjunction: 'Beauty, wit, and social grace come naturally — you think and speak with elegance.',
      trine:       'Your ideas and your values align, making communication feel effortless and attractive.',
      sextile:     'A light charm colors your thinking and expression.',
      square:      'There\'s sometimes friction between what you think is right and what feels good.',
      opposition:  'Intellect and aesthetics pull in different directions — the tension makes you more interesting.',
    },
    mars_mercury: {
      conjunction: 'Sharp, direct, and mentally driven — you think fast and say what you mean.',
      trine:       'Mental clarity and decisive action flow together; you get things done.',
      sextile:     'Communication and initiative support each other efficiently.',
      square:      'Sharp thinking meets sharp words — learning to pause before speaking pays off.',
      opposition:  'Ideas and actions sometimes conflict — you do better when you plan before you act.',
    },
    jupiter_mercury: {
      conjunction: 'An expansive, philosophical mind that sees the big picture naturally.',
      trine:       'Your thinking is broad, optimistic, and flows toward meaningful insight.',
      sextile:     'A love of learning and communication that opens doors.',
      square:      'Big ideas can outpace careful thinking — the work is grounding vision in detail.',
      opposition:  'You learn by encountering perspectives that challenge your worldview.',
    },
    mercury_saturn: {
      conjunction: 'Your mind is disciplined, precise, and serious — you think before you speak.',
      trine:       'Structure and clarity work in harmony; your thinking produces lasting work.',
      sextile:     'Mental discipline and patience reinforce each other productively.',
      square:      'Self-doubt and precision are in dialogue — trusting your own intelligence is the practice.',
      opposition:  'External structures challenge and clarify your thinking.',
    },
    jupiter_venus: {
      conjunction: 'Abundance and love come naturally — you attract beauty, warmth, and generosity.',
      trine:       'Ease, pleasure, and a generous spirit flow through your relationships.',
      sextile:     'Good fortune accompanies your creative and social efforts.',
      square:      'Indulgence and overreach in love or finances are worth watching.',
      opposition:  'You encounter abundance through others — and learn the art of reciprocity.',
    },
    saturn_venus: {
      conjunction: 'Love is serious and lasting — you don\'t give your heart lightly, but fully.',
      trine:       'Commitment and affection work well together; you build relationships that last.',
      sextile:     'Discipline and loyalty are quiet strengths in your relationships.',
      square:      'Fear of loss or unworthiness is the shadow of this aspect — the work is learning to receive.',
      opposition:  'You learn the nature of real love by encountering its limits and its depth.',
    },
    jupiter_mars: {
      conjunction: 'Boundless energy and optimism — you aim high and act big.',
      trine:       'Drive and opportunity flow in the same direction; action produces results.',
      sextile:     'Initiative and luck are on your side when you move toward your goals.',
      square:      'Ambition outpaces patience — slowing down once in a while leads to better outcomes.',
      opposition:  'You find your drive reflected in competitive or inspiring others.',
    },
    mars_saturn: {
      conjunction: 'Drive meets discipline — tremendous productive power when focused, and frustration when blocked.',
      trine:       'Your effort and your structure are in sync; you build with both force and patience.',
      sextile:     'Sustained effort and strategic thinking work well together for you.',
      square:      'Desire and restraint are in chronic tension — one of the most instructive aspects in a chart.',
      opposition:  'External limitations push you to refine what you really want and how you go after it.',
    },
    jupiter_saturn: {
      conjunction: 'Expansion and contraction balanced — a builder who also knows when to let go.',
      trine:       'Growth and structure support each other; you expand sustainably.',
      sextile:     'Optimism and realism cooperate — you know when to push and when to wait.',
      square:      'Vision and caution pull against each other; the friction produces wisdom over time.',
      opposition:  'You experience the cycles of growth and consolidation as defining life rhythms.',
    },
  };

  const typeDescriptions: Record<string, string> = {
    conjunction: `${capitalize(planet1)} and ${capitalize(planet2)} are fused — their energies are inseparable in your chart.`,
    trine:       `${capitalize(planet1)} and ${capitalize(planet2)} work in natural harmony — this is an area of ease and flow.`,
    sextile:     `${capitalize(planet1)} and ${capitalize(planet2)} support each other with gentle, productive energy.`,
    square:      `${capitalize(planet1)} and ${capitalize(planet2)} create tension — the friction that drives growth.`,
    opposition:  `${capitalize(planet1)} and ${capitalize(planet2)} sit opposite each other, asking you to hold both truths.`,
  };

  const isHarmony = aspectType === 'trine' || aspectType === 'sextile';
  const isChallenge = aspectType === 'square' || aspectType === 'opposition';

  const short = ASPECT_SHORTS[key]?.[aspectType] ?? typeDescriptions[aspectType] ?? 'A significant planetary relationship in your chart.';

  return {
    label: `${capitalize(planet1)} ${aspectSymbol(aspectType)} ${capitalize(planet2)}`,
    type: isHarmony ? 'harmony' : isChallenge ? 'challenge' : 'union',
    short,
  };
}

function aspectSymbol(type: string): string {
  const symbols: Record<string, string> = {
    conjunction: '☌',
    sextile:     '⚹',
    square:      '□',
    trine:       '△',
    opposition:  '☍',
  };
  return symbols[type] ?? '·';
}
