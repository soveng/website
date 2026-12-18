import { stars, routes } from '../src/fips-mesh-data.js';

const route = ids => 'M' + ids.map(i => stars[i].join(' ')).join('L');

export function fipsSky() {
  // Seed the lights so they stay in place between builds.
  let seed = 9;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
  const specks = (count, point) => 'M' + repeat(count, () => {
    const [x,y,length] = point();
    return Math.round(x) + ' ' + Math.round(y) + 'h' + length + 'M';
  }).slice(0,-1);
  const shore = [[0,401],[64,439],[91,435],[131,471],[175,478],[227,515],[278,523],[337,559],[380,564],[429,588],[475,569],[521,570],[590,533],[638,525],[684,487],[714,481],[764,419],[807,410],[850,370]];
  const ridge = (offset, roughness) => {
    const points = [];
    for (let i=1; i<shore.length; i++) {
      const [x0,y0] = shore[i-1], [x1,y1] = shore[i];
      for (let x=x0; x<x1; x++) {
        const height = y0 + (y1-y0)*(x-x0)/(x1-x0);
        points.push(Math.min(594,Math.round(height + offset + roughness *
          (Math.sin(x/17+offset)*5 + Math.sin(x/5)*2 + random()*4))));
      }
    }
    return points;
  };
  const skyline = heights => 'M0 595L' + heights.map((y,x) => x+' '+y).join(' ') + 'V595Z';
  const hills = ridge(0,1);
  const windows = () => {
    const x = Math.floor(random()*850);
    const y = 593 - (590-hills[x]) * random()**1.7;
    return [x, Math.min(594, y), 1+Math.floor(random()*3)];
  };
  const sea = () => {
    const depth = random()**2;
    return [random()*850,596+depth*157,Math.round(1+random()*(5+depth*24))];
  };
  const reflection = () => {
    const depth = random();
    return [412+(random()-.5)*(62+depth*212),596+depth*150,Math.ceil(random()*19)];
  };
  return `<defs>
    <radialGradient id="sky-halo"><stop stop-color="#25666e"/><stop offset=".54" stop-color="#10333c"/><stop offset="1" stop-color="#080808" stop-opacity="0"/></radialGradient>
    <radialGradient id="star-halo"><stop stop-color="#deffff"/><stop offset=".22" stop-color="#7cf9f1" stop-opacity=".65"/><stop offset="1" stop-color="#50efff" stop-opacity="0"/></radialGradient>
    <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#215765" stop-opacity="0"/><stop offset=".72" stop-color="#5397a0" stop-opacity=".55"/><stop offset="1" stop-color="#f6af75"/></linearGradient>
    <linearGradient id="ocean" x2="0" y2="1"><stop stop-color="#18404a"/><stop offset="1" stop-color="#080808"/></linearGradient>
    <linearGradient id="sides"><stop stop-color="#080808"/><stop offset=".24" stop-color="#080808" stop-opacity="0"/><stop offset=".78" stop-color="#080808" stop-opacity="0"/><stop offset="1" stop-color="#080808"/></linearGradient>
    <linearGradient id="bottom" x2="0" y2="1"><stop stop-color="#080808" stop-opacity="0"/><stop offset="1" stop-color="#080808"/></linearGradient>
  </defs>
  <ellipse cx="425" cy="359" rx="434" ry="376" fill="url(#sky-halo)"/>
  <rect y="330" width="850" height="265" fill="url(#dusk)"/>
  <g stroke="#c7ffff" stroke-linecap="round" fill="none">
    ${[.22,.45,.75].map((opacity,i)=>`<path opacity="${opacity}" stroke-width="${1+i*.5}" d="${specks(360-i*150,()=>[random()*850,random()*550,1])}"/>`).join('')}
    <g transform="translate(425 300)" opacity=".34">
      <circle r="228" stroke-dasharray="1 9"/><circle r="259" stroke-width=".6"/>
      <circle r="267" stroke-width="5" stroke-dasharray=".6 13.38"/>
      <path d="M0 -277v28M0 249v28M-277 0h28M249 0h28"/>
    </g>
  </g>
  <g class="fips-mesh" transform="translate(174 90) scale(.49)">
    <g class="fips-links" stroke="#98eceb" stroke-width="1.85" opacity=".8" fill="none">
      ${routes.map(ids => `<path pathLength="1" d="${route(ids)}"/>`).join('')}
    </g>
    <g class="fips-packets" opacity="0" fill="none" stroke="#fff9cd" stroke-width="4" stroke-linecap="round">
      ${[[72,67,57,34,43,15,8,6,3,1,0],[62,49,33,44,39,46,64,58,53,55],[7,14,19,42,34,56,65,70,77,78]].map(ids=>`<path d="${route(ids)}" pathLength="100"/>`).join('')}
    </g>
    ${stars.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%7?21:40}" fill="url(#star-halo)" opacity=".65"/><circle cx="${x}" cy="${y}" r="${i%7?5:7}" fill="#f3ffff"/>`).join('')}
  </g>
  <path d="${skyline(ridge(-41,1.7))}" fill="#193742" opacity=".68"/>
  <path d="${skyline(ridge(-19,1.3))}" fill="#142932"/>
  <path d="${skyline(hills)}" fill="#0b181e"/>
  <g stroke-linecap="round">
    <path d="${specks(840,windows)}" stroke="#e89857" opacity=".55"/>
    <path d="${specks(240,windows)}" stroke="#ffe0a2" stroke-width="1.7"/>
    <path d="${skyline(ridge(49,1.3))}" fill="#080d10"/>
    <path d="${specks(120,windows)}" stroke="#ffd28c" stroke-width="2"/>
    <rect y="595" width="850" height="165" fill="url(#ocean)"/>
    <path d="${specks(850,sea)}" stroke="#6ebfc8" opacity=".27"/>
    <path d="${specks(190,reflection)}" stroke="#acf5f5" opacity=".52"/>
    <path d="${specks(160,()=>[random()*850,596+random()**3*40,Math.ceil(random()*5)])}" stroke="#ffc384" opacity=".68"/>
  </g>
  <rect width="850" height="760" fill="url(#sides)"/>
  <rect y="614" width="850" height="146" fill="url(#bottom)"/>`;
}
