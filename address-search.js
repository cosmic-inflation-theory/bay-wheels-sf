/* Private address search, shared by both city pages.
   The browser downloads a list of the city's addresses (built by
   tools/build_addresses.py) and searches it locally. What a visitor types is
   never sent anywhere: keep it that way, no network calls with the query. */
function makeAddressSearch(city) {
  const FULL = {   // city abbreviation -> how people may type it
    ST: 'STREET', AVE: 'AVENUE', BLVD: 'BOULEVARD', DR: 'DRIVE', PL: 'PLACE', CT: 'COURT',
    TER: 'TERRACE', LN: 'LANE', RD: 'ROAD', ALY: 'ALLEY', CIR: 'CIRCLE', PLZ: 'PLAZA', HWY: 'HIGHWAY',
    1: 'FIRST', 2: 'SECOND', 3: 'THIRD', 4: 'FOURTH', 5: 'FIFTH', 6: 'SIXTH', 7: 'SEVENTH', 8: 'EIGHTH',
    9: 'NINTH', 10: 'TENTH', 11: 'ELEVENTH', 12: 'TWELFTH',
    E: 'EAST', W: 'WEST', N: 'NORTH', S: 'SOUTH', SQ: 'SQUARE', PKWY: 'PARKWAY',
  };
  const LANDMARKS = {
    sf: [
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
    ],
    nyc: [
      { name: 'Grand Central', lat: 40.7527, lon: -73.9772 },
      { name: 'Penn Station', lat: 40.7506, lon: -73.9935 },
      { name: 'Times Square', lat: 40.7580, lon: -73.9855 },
      { name: 'Port Authority', lat: 40.7570, lon: -73.9903 },
      { name: 'Union Square', lat: 40.7359, lon: -73.9911 },
      { name: 'Bryant Park', lat: 40.7536, lon: -73.9832 },
      { name: 'Empire State Building', lat: 40.7484, lon: -73.9857 },
      { name: 'Rockefeller Center', lat: 40.7587, lon: -73.9787 },
      { name: 'Columbus Circle', lat: 40.7681, lon: -73.9819 },
      { name: 'Lincoln Center', lat: 40.7725, lon: -73.9835 },
      { name: 'The Met', lat: 40.7794, lon: -73.9632 },
      { name: 'Natural History Museum', lat: 40.7813, lon: -73.9740 },
      { name: 'Columbia University', lat: 40.8075, lon: -73.9626 },
      { name: 'Apollo Theater', lat: 40.8100, lon: -73.9500 },
      { name: 'Yankee Stadium', lat: 40.8296, lon: -73.9262 },
      { name: 'Washington Square Park', lat: 40.7308, lon: -73.9973 },
      { name: 'Chelsea Market', lat: 40.7424, lon: -74.0061 },
      { name: 'Hudson Yards', lat: 40.7540, lon: -74.0022 },
      { name: 'World Trade Center', lat: 40.7118, lon: -74.0132 },
      { name: 'Wall Street', lat: 40.7069, lon: -74.0090 },
      { name: 'City Hall', lat: 40.7128, lon: -74.0060 },
      { name: 'The Battery', lat: 40.7033, lon: -74.0170 },
      { name: 'South Street Seaport', lat: 40.7063, lon: -74.0036 },
      { name: 'SoHo', lat: 40.7233, lon: -74.0030 },
      { name: 'East Village', lat: 40.7265, lon: -73.9815 },
      { name: 'Chinatown', lat: 40.7158, lon: -73.9970 },
      { name: 'Barclays Center', lat: 40.6826, lon: -73.9754 },
      { name: 'Atlantic Terminal', lat: 40.6845, lon: -73.9777 },
      { name: 'DUMBO', lat: 40.7033, lon: -73.9881 },
      { name: 'Brooklyn Bridge Park', lat: 40.7003, lon: -73.9967 },
      { name: 'Grand Army Plaza', lat: 40.6743, lon: -73.9702 },
      { name: 'Williamsburg', lat: 40.7170, lon: -73.9568 },
      { name: 'Greenpoint', lat: 40.7305, lon: -73.9515 },
      { name: 'Long Island City', lat: 40.7470, lon: -73.9453 },
      { name: 'Astoria', lat: 40.7720, lon: -73.9301 },
      { name: 'Hoboken Terminal', lat: 40.7349, lon: -74.0291 },
      { name: 'Journal Square', lat: 40.7326, lon: -74.0627 },
      { name: 'Grove Street PATH', lat: 40.7196, lon: -74.0431 },
      { name: 'Exchange Place', lat: 40.7163, lon: -74.0329 },
      { name: 'Newport', lat: 40.7270, lon: -74.0337 },
    ],
  }[city];
  const FILE = { sf: 'addresses.txt', nyc: 'addresses-nyc.txt' }[city];
  // Names people use that the city's own list doesn't.
  const ALSO = { 'AVE OF THE AMERICAS|Manhattan': '6 AVE' };
  // 5TH and 5 are the same street; San Francisco writes one, New York the other.
  const plain = w => w.replace(/^(\d+)(ST|ND|RD|TH)$/, '$1');
  const MAX_GAP = 60;      // furthest house number to offer when the exact one isn't listed
  let streets = null;      // [{ name, words, raw, list }]
  let loading = null;

  function load() {
    if (!loading) {
      loading = fetch(FILE)
        .then(r => { if (!r.ok) throw new Error('addresses ' + r.status); return r.text(); })
        .then(text => {
          streets = text.trim().split('\n').flatMap(line => {
            const [name, raw, borough] = line.split('|');
            const also = ALSO[name + '|' + borough];
            return (also ? [name, also] : [name]).map(n =>
              ({ name: n, borough, words: n.split(' ').map(plain), raw, list: null }));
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
        return { number, n: parseInt(number.replace('-', ''), 10), lat: lat / 1e4, lon: lon / 1e4 };
      });
      street.raw = null;
    }
    return street.list;
  }

  function parse(query) {
    let text = query.toUpperCase(), borough = null;
    // "... Brooklyn, NY 11215": keep the borough, drop the rest. Needs a street
    // name before it, so "100 Queens" can still become "100 Queens Blvd".
    const end = text.match(/^(\s*[\d-]*[A-Z]?\s+\S*[A-Z].*?|\s*\D.*?)(?:,\s*|\s+)(MANHATTAN|BROOKLYN|QUEENS|BRONX|STATEN ISLAND)(?=\s*(?:,|$|NY\b))/);
    if (city === 'nyc' && end) { borough = end[2]; text = end[1]; }
    text = text.replace(/,.*$/, '')                            // ", San Francisco, CA 94114"
      .replace(city === 'sf' ? /\s+(SAN FRANCISCO|SF)\b.*$/ : /(\S\s+\S*[A-Z]\S*)\s+(NEW YORK|NYC|NY)(\s+(NY|\d{5}).*)?$/, city === 'sf' ? '' : '$1')
      .replace(/\s*(#|\b(APT|APARTMENT|UNIT|SUITE|STE)\b).*$/, '');
    const m = text.match(/^\s*(\d+(?:-\d+)?[A-Z]?)\s+(?=\S)/);
    const number = m ? m[1] : null;
    const words = (m ? text.slice(m[0].length) : text)
      .replace(/['’.]/g, '').replace(/[^A-Z0-9]+/g, ' ').trim().split(' ').filter(Boolean).map(plain);
    return { number, words, borough };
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
    const exact = list.find(a => a.number === wanted || a.number.replace('-', '') === wanted.replace('-', ''));
    if (exact) return { a: exact, exact: true };
    const n = parseInt(wanted.replace('-', ''), 10);           // Queens: 31-42 sorts as 3142
    let best = null, bestGap = Infinity;
    for (const a of list) {
      const gap = Math.abs(a.n - n) + ((a.n - n) % 2 ? 0.5 : 0);   // tie: same side of the street
      if (gap < bestGap) { best = a; bestGap = gap; }
    }
    return bestGap <= MAX_GAP ? { a: best, exact: bestGap === 0 } : null;
  }

  const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const pretty = s => s.toLowerCase()
    .replace(/(^|\s)(\d+)(?=\s)/g, (m, gap, n) => gap + ordinal(+n))   // 5 ave -> 5th ave
    .replace(/(^|\s)([a-z])/g, (m, gap, c) => gap + c.toUpperCase())
    .replace(/\bMc([a-z])/g, (m, c) => 'Mc' + c.toUpperCase())
    .replace(/\bO(farrell|shaughnessy)\b/gi, (m, rest) => "O'" + rest[0].toUpperCase() + rest.slice(1));

  const where = street => street.borough ? street.borough + ', NY' : 'San Francisco, CA';

  function find(number, words, borough, exactly) {
    const found = [];
    for (const street of streets) {
      if (borough && street.borough.toUpperCase() !== borough) continue;
      const score = matchStreet(street, words);
      if (!score || (exactly && score < 2 + 2 * words.length)) continue;
      const list = addresses(street);
      let a, detail, bonus = 0;
      if (number) {
        const hit = pickNumber(list, number);
        if (!hit) continue;
        a = hit.a; bonus = hit.exact ? 100 : 0;
        detail = where(street) + (hit.exact ? '' : ' · closest to ' + number);
      } else {
        a = list[Math.floor(list.length / 2)];
        detail = (street.borough ? where(street) + ' · ' : '') + 'Middle of the street. Add a number to be exact';
      }
      // Same address in two boroughs: "New York, NY" on an envelope means Manhattan.
      if (street.borough === 'Manhattan') bonus += 0.5;
      found.push({ score: score + bonus, size: list.length, detail, lat: a.lat, lon: a.lon,
                   name: (number ? a.number + ' ' : '') + pretty(street.name) });
    }
    return found.sort((x, y) => y.score - x.score || y.size - x.size);
  }

  /* -> [{ name, detail, lat, lon }], best first. Empty until load() finishes. */
  function search(query, limit) {
    const { number, words, borough } = parse(query);
    if (!streets || missing(query) || !words.length || (!number && words.join('').length < 2)) return [];
    let found = find(number, words, borough, false);
    // "31-42 35 St Astoria": leave off words after the street until one fits exactly.
    for (let n = words.length - 1; number && !found.length && n > 0; n--) found = find(number, words.slice(0, n), borough, true);
    return found.slice(0, limit).map(({ name, detail, lat, lon }) => ({ name, detail, lat, lon }));
  }

  /* What to say when the place asked for isn't in the city's address list. */
  function missing(query) {
    return city === 'nyc' && /\d.*\b(HOBOKEN|JERSEY CITY|NEW JERSEY|NJ)\b/i.test(query)
      ? 'New Jersey addresses are not listed. Try a station name.' : undefined;
  }

  return { LANDMARKS, load, search, missing, get ready() { return streets !== null; } };
}

// Pages saved in a browser before December 22, 2026 expect this name. Safe to remove later.
window.AddressSearch = makeAddressSearch('sf');
