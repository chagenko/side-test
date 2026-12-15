const swe = require('../functions/node_modules/swisseph');
const https = require('https');
const fs = require('fs');

const birthTimeUtc = 16.0; // 17:00 CET = 16:00 UTC
const lat = 51.3966, lon = 7.1853; // Hattingen, Germany
const jd = swe.swe_julday(1987, 1, 9, birthTimeUtc, swe.SE_GREG_CAL);
swe.swe_set_ephe_path(__dirname + '/../functions/node_modules/swisseph/ephe');

const planets = [
  { id: swe.SE_SUN,     name: 'sun'     },
  { id: swe.SE_MOON,    name: 'moon'    },
  { id: swe.SE_MERCURY, name: 'mercury' },
  { id: swe.SE_VENUS,   name: 'venus'   },
  { id: swe.SE_MARS,    name: 'mars'    },
  { id: swe.SE_JUPITER, name: 'jupiter' },
  { id: swe.SE_SATURN,  name: 'saturn'  },
  { id: swe.SE_URANUS,  name: 'uranus'  },
  { id: swe.SE_NEPTUNE, name: 'neptune' },
  { id: swe.SE_PLUTO,   name: 'pluto'   },
];

const SIGNS = ['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces'];

function degToSign(deg) {
  const n = ((deg % 360) + 360) % 360;
  return { sign: SIGNS[Math.floor(n / 30)], degree: Math.round((n % 30) * 100) / 100 };
}

function getHouse(pLon, cusps) {
  const l = ((pLon % 360) + 360) % 360;
  for (let i = 0; i < 12; i++) {
    const s = ((cusps[i] % 360) + 360) % 360;
    const e = ((cusps[(i + 1) % 12] % 360) + 360) % 360;
    if (s <= e) { if (l >= s && l < e) return i + 1; }
    else { if (l >= s || l < e) return i + 1; }
  }
  return 1;
}

const rawLons = planets.map(p => {
  const r = swe.swe_calc_ut(jd, p.id, swe.SEFLG_SWIEPH);
  return ((r.longitude % 360) + 360) % 360;
});

const houses = swe.swe_houses(jd, lat, lon, 'P');
const cusps = houses.house;

const positions = planets.map((p, i) => {
  const r = swe.swe_calc_ut(jd, p.id, swe.SEFLG_SWIEPH | swe.SEFLG_SPEED);
  const { sign, degree } = degToSign(r.longitude);
  return {
    planet: p.name,
    sign,
    degree,
    retrograde: (r.longitudeSpeed || 0) < 0,
    house: getHouse(rawLons[i], cusps),
  };
});

const AORBS  = { conjunction: 8, sextile: 6, square: 8, trine: 8, opposition: 8 };
const AANGLES = { conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180 };
const aspects = [];
for (let i = 0; i < rawLons.length; i++) {
  for (let j = i + 1; j < rawLons.length; j++) {
    let d = Math.abs(rawLons[i] - rawLons[j]);
    if (d > 180) d = 360 - d;
    for (const [type, angle] of Object.entries(AANGLES)) {
      const orb = Math.abs(d - angle);
      if (orb <= AORBS[type]) {
        aspects.push({ planet1: positions[i].planet, planet2: positions[j].planet, type, orb: Math.round(orb * 100) / 100, applying: false });
      }
    }
  }
}

const { sign: ascSign, degree: ascDegIn } = degToSign(houses.ascendant);
const { sign: mcSign,  degree: mcDegIn  } = degToSign(houses.mc);
const houseCusps = cusps.slice(0, 12).map((deg, i) => {
  const { sign, degree } = degToSign(deg);
  return { house: i + 1, sign, degree };
});

console.log('Ascendant:', ascSign, ascDegIn);
console.log('Midheaven:', mcSign, mcDegIn);
positions.forEach(p => console.log(`  ${p.planet}: ${p.sign} ${p.degree}° H${p.house}${p.retrograde ? ' R' : ''}`));

// Convert JS value to Firestore REST wire format
function toFS(val) {
  if (typeof val === 'string')  return { stringValue: val };
  if (typeof val === 'number')  return { doubleValue: val };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (Array.isArray(val))       return { arrayValue: { values: val.map(toFS) } };
  if (val !== null && typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) fields[k] = toFS(v);
    return { mapValue: { fields } };
  }
  return { nullValue: null };
}

const UID     = 'rzxN9znL4oNSxyA1nmhzBMm5Y0j1';
const PROJECT = 'side-test-2d4c4';
const cfg   = JSON.parse(fs.readFileSync(process.env.HOME + '/.config/configstore/firebase-tools.json', 'utf8'));
const token = cfg.tokens.access_token;

// Build chart document
const chartFields = {};
chartFields.userId          = toFS(UID);
chartFields.generatedAt     = toFS(new Date().toISOString());
chartFields.ascendant       = toFS(ascSign);
chartFields.ascendantDegree = toFS(ascDegIn);
chartFields.midheaven       = toFS(mcSign);
chartFields.midheavenDegree = toFS(mcDegIn);
chartFields.positions       = { arrayValue: { values: positions.map(p => toFS(p)) } };
chartFields.aspects         = { arrayValue: { values: aspects.map(a => toFS(a)) } };
chartFields.houses          = { arrayValue: { values: houseCusps.map(h => toFS(h)) } };

const profileFields = {};
profileFields.uid             = toFS(UID);
profileFields.email           = toFS('chagenko@gmail.com');
profileFields.sunSign         = toFS('capricorn');
profileFields.moonSign        = toFS('taurus');
profileFields.risingSign      = toFS('cancer');
profileFields.birthDate       = toFS('1987-01-09');
profileFields.birthTime       = toFS('17:00');
profileFields.birthCity       = toFS('Hattingen');
profileFields.birthCountry    = toFS('Germany');
profileFields.birthLat        = toFS(51.3966);
profileFields.birthLon        = toFS(7.1853);
profileFields.birthTimezone   = toFS('Europe/Berlin');
profileFields.chartReady      = toFS(true);
profileFields.onboardingComplete = toFS(true);
profileFields.isPremium       = toFS(false);
profileFields.createdAt       = toFS(new Date().toISOString());

function patch(urlPath, doc, label) {
  const body = JSON.stringify(doc);
  const req = https.request(
    {
      hostname: 'firestore.googleapis.com',
      path: urlPath,
      method: 'PATCH',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    },
    res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        if (res.statusCode === 200) console.log(label + ': OK');
        else console.log(label + ' ERROR ' + res.statusCode + ':', data.slice(0, 300));
      });
    }
  );
  req.write(body);
  req.end();
}

const base = '/v1/projects/' + PROJECT + '/databases/(default)/documents/users/' + UID;
patch(base + '/chart/natal', { fields: chartFields }, 'Chart');
patch(base, { fields: profileFields }, 'Profile');
