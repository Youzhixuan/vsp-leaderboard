// Static schematic, separate from the published benchmark scores.
(() => {
  const xy = (a,b) => [284+(a-b)*39, 49+(a+b)*17];
  const holes = new Set(['0,1','0,3','1,1','1,4','2,2','3,0','3,4','4,5','5,2','5,4']);
  const waypoints = [[0,5],[1,5],[2,5],[2,4],[2,3],[3,3],[4,3],[4,2],[4,1],[5,1],[5,0]];
  const trail = waypoints.map(([a,b])=>xy(a,b));
  const faces = [];
  for (let r=0;r<6;r++) for(let c=0;c<6;c++){
    const [x,y]=xy(r,c);
    const path = waypoints.some(([a,b])=>r===a&&c===b);
    const pit = holes.has(r+','+c);
    faces.push(`<g transform="translate(${x},${y})">
      <path d="M-38 0v12q0 1 3 2L-4 28q4 2 8 0l31-14q3-1 3-2V0" fill="url(#edge)"/>
      <path d="M-38 0v9l38 17 38-17V0" fill="url(#side)" opacity=".6"/>
      <path d="M-35 -2L-4 -15.6Q0 -17.2 4 -15.6L35 -2Q41 0 35 2L4 15.6Q0 17.2 -4 15.6L-35 2Q-41 0 -35 -2" fill="url(#${path?'trail':'ice'})" stroke="#fff" stroke-width="1"/>
      ${pit?`<ellipse cy="1" rx="20" ry="9.5" fill="white"/><ellipse rx="19.5" ry="9" fill="url(#pool)"/><ellipse cy="2.5" rx="16.5" ry="6.2" fill="#415868"/><path d="M-11 3l6-2m-3 4 9-3" stroke="#91abba" stroke-linecap="round" stroke-width="1.3"/>`:''}</g>`);
  }
  document.querySelector('#illustration').innerHTML=`<svg viewBox="0 0 570 274" role="presentation" aria-hidden="true">
    <defs>
      <linearGradient id="ice" x2="0.25" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e3eef5"/></linearGradient>
      <linearGradient id="trail" x2="0.4" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#c3f4da"/></linearGradient>
      <linearGradient id="edge"><stop stop-color="#b0c8d9"/><stop offset=".5" stop-color="#c5dce8"/><stop offset=".501" stop-color="#8caabc"/><stop offset="1" stop-color="#adc5cf"/></linearGradient>
      <linearGradient id="side"><stop stop-color="#e5f2f9"/><stop offset=".5" stop-color="#d7e6f1"/><stop offset=".501" stop-color="#b5c9d6"/><stop offset="1" stop-color="#a1bccf"/></linearGradient>
      <linearGradient id="pool" x2="0" y2="1"><stop stop-color="#253543"/><stop offset="1" stop-color="#7496ab"/></linearGradient>
      <linearGradient id="green"><stop stop-color="#11aa55"/><stop offset=".36" stop-color="#32de78"/><stop offset=".78" stop-color="#0eaf59"/><stop offset="1" stop-color="#15c85e"/></linearGradient>
      <radialGradient id="coat" cx=".28" cy=".2" r=".77"><stop stop-color="#54606c"/><stop offset="1" stop-color="#121922"/></radialGradient>
      <filter id="shade" x="-30%" y="-70%" width="170%" height="250%"><feGaussianBlur stdDeviation="12"/></filter>
      <filter id="sm"><feGaussianBlur stdDeviation="2.5"/></filter>
    </defs>
    <path d="M46 142L285 44 526 143 285 256Z" fill="#526d80" opacity=".22" filter="url(#shade)"/>
    ${faces.join('')}
    <polyline fill="none" points="${trail.join(' ')}" stroke="#16b964" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
    ${[2,4,6,8].map(i=>`<ellipse cx="${trail[i][0]}" cy="${trail[i][1]}" rx="6.5" ry="4.6" fill="white" stroke="#14b960" stroke-width="3"/>`).join('')}
    <g transform="translate(${trail.at(-1)})">
      <ellipse rx="20" ry="6" cx="4" fill="#315848" opacity=".3" filter="url(#sm)"/>
      <ellipse rx="15" ry="7" fill="#098846"/><ellipse cy="-2" rx="15" ry="7" fill="#27cf70"/>
      <path d="M0-3v-76" stroke="#1c2a34" stroke-width="4" stroke-linecap="round"/>
      <path d="M1-75C22-88 32-63 60-76L51-58 60-45C38-30 21-56 1-43Z" fill="url(#green)"/>
      <path d="M1-73C22-86 32-61 58-74" stroke="#90edb3" fill="none"/>
      <circle cy="-81" r="4" fill="url(#coat)"/>
    </g>
    <g transform="translate(${trail[0]})">
      <ellipse rx="29" ry="9" cx="2" fill="#162934" opacity=".26" filter="url(#sm)"/>
      <g fill="#ffac29"><ellipse cx="-7" cy="-2" rx="10" ry="5"/><ellipse cx="13" cy="-4" rx="10" ry="5"/></g>
      <path d="M10-38Q38-49 34-39T15-19Z" fill="#141c24"/>
      <path d="M-24-26C-23-34-25-43-21-53C-16-70 18-70 22-50C25-39 21-35 24-26C32 5-32 8-24-26Z" fill="url(#coat)"/>
      <path d="M-10-39C-13-49 0-55 8-47Q17-56 22-46C23-42 21-38 22-35C23-30 31-9 9-5C-10-3-17-16-10-39Z" fill="url(#ice)"/>
      <circle cx="2.5" cy="-41" r="2.6"/><circle cx="18" cy="-42" r="2.4"/>
      <path d="M6-36Q11-40 22-35L13-31Z" fill="#ffa51b"/>
      <path d="M-20-37Q-35-24-27-12Q-23-8-15-23Q-10-37-20-37" fill="url(#coat)"/>
      <path d="M-2-59Q7-62 12-58" stroke="#8092a0" opacity=".5" stroke-width="2" stroke-linecap="round" fill="none"/>
    </g>
  </svg>`;
})();
