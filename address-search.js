/* Private address search, shared by report.html and plan.html.
   The browser downloads a list of San Francisco addresses (addresses.txt, built
   by tools/build_addresses.py) and searches it locally. What a visitor types is
   never sent anywhere: keep it that way, no network calls with the query. */
const AddressSearch = (() => {
  const FULL = {   // city abbreviation -> how people may type it
    ST: 'STREET', AVE: 'AVENUE', BLVD: 'BOULEVARD', DR: 'DRIVE', PL: 'PLACE', CT: 'COURT',
    TER: 'TERRACE', LN: 'LANE', RD: 'ROAD', ALY: 'ALLEY', CIR: 'CIRCLE', PLZ: 'PLAZA', HWY: 'HIGHWAY',
    '1ST': 'FIRST', '2ND': 'SECOND', '3RD': 'THIRD', '4TH': 'FOURTH', '5TH': 'FIFTH',
    '6TH': 'SIXTH', '7TH': 'SEVENTH', '8TH': 'EIGHTH', '9TH': 'NINTH', '10TH': 'TENTH',
  };
  const LANDMARKS = [
    { name: 'Ferry Building',     lat: 37.7955, lon: -122.3937 },
    { name: 'Embarcadero BART',   lat: 37.7929, lon: -122.3969 },
    { name: 'Montgomery BART',    lat: 37.7893, lon: -122.4012 },
    { name: 'Powell BART',        lat: 37.7844, lon: -122.4079 },
    { name: 'Civic Center BART',  lat: 37.7796, lon: -122.4139 },
    { name: '16th St BART',       lat: 37.7651, lon: -122.4196 },
    { name: '24th St BART',       lat: 37.7522, lon: -122.4184 },
    { name: 'Caltrain Station',   lat: 37.7763, lon: -122.3950 },
    { name: 'Oracle Park',        lat: 37.7786, lon: -122.3893 },
    { name: 'Chase Center',       lat: 37.7680, lon: -122.3876 },
    { name: 'Union Square',       lat: 37.7879, lon: -122.4074 },
    { name: "Fisherman's Wharf",  lat: 37.8080, lon: -122.4177 },
    { name: 'Salesforce Tower',   lat: 37.7897, lon: -122.3972 },
    { name: 'Moscone Center',     lat: 37.7841, lon: -122.4007 },
    { name: 'City Hall',          lat: 37.7793, lon: -122.4193 },
    { name: 'Financial District', lat: 37.7941, lon: -122.3996 },
    { name: 'SoMa',               lat: 37.7785, lon: -122.3990 },
    { name: 'Mission District',   lat: 37.7600, lon: -122.4160 },
    { name: 'Castro',             lat: 37.7609, lon: -122.4350 },
    { name: 'Hayes Valley',       lat: 37.7758, lon: -122.4233 },
    { name: 'North Beach',        lat: 37.8060, lon: -122.4102 },
    { name: 'Chinatown',          lat: 37.7941, lon: -122.4078 },
    { name: 'Nob Hill',           lat: 37.7925, lon: -122.4156 },
    { name: 'Russian Hill',       lat: 37.8013, lon: -122.4189 },
    { name: 'Marina District',    lat: 37.8030, lon: -122.4359 },
    { name: 'Pacific Heights',    lat: 37.7927, lon: -122.4343 },
    { name: 'Potrero Hill',       lat: 37.7583, lon: -122.4002 },
    { name: 'Dogpatch',           lat: 37.7617, lon: -122.3883 },
    { name: 'Tenderloin',         lat: 37.7839, lon: -122.4148 },
    { name: 'Yerba Buena',        lat: 37.7843, lon: -122.4026 },
    { name: 'UCSF Mission Bay',   lat: 37.7627, lon: -122.3918 },
  ];
  const MAX_GAP = 60;      // furthest house number to offer when the exact one isn't listed
  let streets = null;      // [{ name, words, raw, list }]
  let loading = null;

  function load() {
    if (!loading) {
      loading = fetch('addresses.txt')
        .then(r => { if (!r.ok) throw new Error('addresses ' + r.status); return r.text(); })
        .then(text => {
          streets = text.trim().split('\n').map(line => {
            const [name, raw] = line.split('|');
            return { name, words: name.split(' '), raw, list: null };
          });
        })
        .catch(e => { loading = null; throw e; });   // allow another try
    }
    return loading;
  }

  function addresses(street) {      // unpacked only when a street is first matched
    if (!street.list) {
      let lat = 0, lon = 0;
      street.list = street.raw.split(';').map(item => {
        const [number, dLat, dLon] = item.split(',');
        lat += +dLat; lon += +dLon;
        return { number, n: parseInt(number, 10), lat: lat / 1e4, lon: lon / 1e4 };
      });
      street.raw = null;
    }
    return street.list;
  }

  function parse(query) {
    const text = query.toUpperCase()
      .replace(/,.*$/, '')                                     // ", San Francisco, CA 94114"
      .replace(/\s+(SAN FRANCISCO|SF)\b.*$/, '')
      .replace(/\s*(#|\b(APT|APARTMENT|UNIT|SUITE|STE)\b).*$/, '')
      .replace(/['’.]/g, '').replace(/[^A-Z0-9]+/g, ' ').trim();
    const words = text ? text.split(' ') : [];
    const number = words.length > 1 && /^\d+[A-Z]?$/.test(words[0]) ? words.shift() : null;
    return { number, words };
  }

  function matchStreet(street, words) {   // 0 = no match, higher = better
    for (let start = 0; start + words.length <= street.words.length; start++) {
      let exact = 0;
      const ok = words.every((w, i) => {
        const have = street.words[start + i], full = FULL[have] || '';
        if (w === have || w === full) { exact++; return true; }
        return have.startsWith(w) || full.startsWith(w);
      });
      if (ok) return 1 + exact * 2 + (start === 0 ? 1 : 0);
    }
    return 0;
  }

  function pickNumber(list, wanted) {
    const exact = list.find(a => a.number === wanted);
    if (exact) return { a: exact, exact: true };
    const n = parseInt(wanted, 10);
    let best = null, bestGap = Infinity;
    for (const a of list) {
      const gap = Math.abs(a.n - n) + ((a.n - n) % 2 ? 0.5 : 0);   // tie: same side of the street
      if (gap < bestGap) { best = a; bestGap = gap; }
    }
    return bestGap <= MAX_GAP ? { a: best, exact: bestGap === 0 } : null;
  }

  const pretty = s => s.toLowerCase()
    .replace(/(^|\s)([a-z])/g, (m, gap, c) => gap + c.toUpperCase())
    .replace(/\bMc([a-z])/g, (m, c) => 'Mc' + c.toUpperCase())
    .replace(/\bO(farrell|shaughnessy)\b/gi, (m, rest) => "O'" + rest[0].toUpperCase() + rest.slice(1));

  /* -> [{ name, detail, lat, lon }], best first. Empty until load() finishes. */
  function search(query, limit) {
    const { number, words } = parse(query);
    if (!streets || !words.length || words.join('').length < 2) return [];
    const found = [];
    for (const street of streets) {
      const score = matchStreet(street, words);
      if (!score) continue;
      const list = addresses(street);
      let a, detail, bonus = 0;
      if (number) {
        const hit = pickNumber(list, number);
        if (!hit) continue;
        a = hit.a; bonus = hit.exact ? 100 : 0;
        detail = hit.exact ? 'San Francisco, CA' : 'Closest match to ' + number;
      } else {
        a = list[Math.floor(list.length / 2)];
        detail = 'Middle of the street. Add a number to be exact';
      }
      found.push({ score: score + bonus, size: list.length, detail, lat: a.lat, lon: a.lon,
                   name: (number ? a.number + ' ' : '') + pretty(street.name) });
    }
    return found.sort((x, y) => y.score - x.score || y.size - x.size).slice(0, limit)
                .map(({ name, detail, lat, lon }) => ({ name, detail, lat, lon }));
  }

  /* Landmarks whose name contains every typed word. Works without the address list. */
  function places(query, limit) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return LANDMARKS.filter(l => words.every(w => l.name.toLowerCase().includes(w)))
      .slice(0, limit).map(l => ({ ...l, detail: 'Landmark' }));
  }

  return { LANDMARKS, load, places, search, get ready() { return streets !== null; } };
})();
