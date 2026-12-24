(() => {
const root = document.documentElement;
root.classList.add('js');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hovers = matchMedia('(hover: hover)').matches;

if (!hovers) $('.hint').textContent = 'Tap the folder to open it';

/* size the folder to the screen */
const fit = () => $('.stage').style.setProperty('--k', Math.min(1, (innerWidth - 28) / 460, (innerHeight - 150) / 360).toFixed(3));
fit(); addEventListener('resize', fit);

/* letters of the name */
let n = 0;
$$('.split').forEach(el => el.innerHTML = [...el.textContent].map(c => `<i aria-hidden="true" style="--n:${n++}">${c}</i>`).join(''));

/* folder open and close */
const intro = $('#intro'), folder = $('#folder');
let busy = false;
if (!root.classList.contains('closed')) document.body.classList.add('lit');
folder.addEventListener('click', () => {
  if (busy) return; busy = true;
  scrollTo({top: 0, behavior: 'instant'});
  folder.style.removeProperty('--rx'); folder.style.removeProperty('--ry');
  intro.classList.add('opening');
  setTimeout(() => { intro.classList.add('leaving'); document.body.classList.add('lit'); swingV = 2.6; wake(); }, still ? 0 : 1700);
  setTimeout(() => { root.classList.remove('closed'); onScroll(); intro.classList.remove('opening', 'leaving'); busy = false; $('.tabs a').focus({preventScroll: true}); }, still ? 50 : 2250);
});
addEventListener('pointermove', e => {
  if (!hovers || e.pointerType !== 'mouse' || !root.classList.contains('closed') || busy) return;
  folder.style.setProperty('--ry', (e.clientX / innerWidth - .5) * 18 + 'deg');
  folder.style.setProperty('--rx', (.5 - e.clientY / innerHeight) * 12 + 'deg');
});
$('#close').addEventListener('click', () => {
  history.replaceState(null, '', location.pathname);
  root.classList.add('closed'); document.body.classList.remove('lit');
  folder.focus();
});

/* light follows the pointer: background drift and a highlight on each pane of glass */
const panes = '.badge,.sheet,.board,.readout,.pin,.clock div,.holo,.degrees div,#contact .card';
let pointer = null;
function light() {
  const e = pointer; pointer = null;
  const bl = $('.blobs');
  bl.style.setProperty('--px', (e.clientX / innerWidth - .5) * -50 + 'px');
  bl.style.setProperty('--py', (e.clientY / innerHeight - .5) * -50 + 'px');
  if (root.classList.contains('closed')) folder.style.setProperty('--mx', (1 - e.clientX / innerWidth) * 100 + '%');
  const el = e.target.closest?.(panes);
  if (el) { const r = el.getBoundingClientRect(); el.style.setProperty('--gx', e.clientX - r.left + 'px'); el.style.setProperty('--gy', e.clientY - r.top + 'px'); }
}
addEventListener('pointermove', e => {
  if (still || e.pointerType !== 'mouse') return;
  if (!pointer) requestAnimationFrame(light);
  pointer = e;
});

/* swinging badge */
const swing = $('#swing');
let angle = 0, swingV = still ? 0 : 1.2, held = false, running = false, last = 0;
function step(t) {
  const dt = Math.min(3, last ? (t - last) / 16.67 : 1); last = t;
  if (!held) { swingV += -angle * .006 * dt; swingV *= Math.pow(.988, dt); angle += swingV * dt; swing.style.rotate = angle.toFixed(2) + 'deg'; }
  if (!held && (Math.abs(angle) > .05 || Math.abs(swingV) > .05)) requestAnimationFrame(step); else running = false;
}
function wake() { if (!running && !still) { running = true; last = 0; requestAnimationFrame(step); } }
const drag = e => {
  const r = $('#hang').getBoundingClientRect();
  angle = Math.max(-40, Math.min(40, -Math.atan2(e.clientX - (r.left + r.width / 2), Math.max(80, e.clientY - r.top)) * 57.3));
  swingV = 0; swing.style.rotate = angle + 'deg';
};
swing.addEventListener('pointerdown', e => { held = true; swing.setPointerCapture(e.pointerId); });
swing.addEventListener('pointermove', e => { if (held) drag(e); });
['pointerup', 'pointercancel'].forEach(t => swing.addEventListener(t, () => { held = false; wake(); }));
wake();

/* tilt */
$$('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => {
    if (still || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ty', (x - .5) * 18 + 'deg'); el.style.setProperty('--tx', (.5 - y) * 14 + 'deg'); el.style.setProperty('--mx', x * 100 + '%');
  });
  el.addEventListener('pointerleave', () => { el.style.removeProperty('--tx'); el.style.removeProperty('--ty'); });
});

/* lab map */
const info = {
  mgr: ['Wazuh manager', 'One node collecting logs from four agents and raising alerts.', 'Active Response is configured to run firewall-drop on the affected host when rule 5710 fires, blocking the source for 120 seconds.'],
  win: ['Windows Server 2019', 'A failed NTLM logon to the Administrator account, from a source IP geolocated to France.', 'File Integrity Monitoring recorded registry changes, mapped to PCI DSS controls and MITRE ATT&CK tactics.'],
  lin: ['Ubuntu 22.04 agent', 'CIS benchmark score of 42%: 76 checks passed and 104 failed, including unrestricted SSH access. This is the baseline to remediate against.', 'Vulnerability detection reported 3 critical and 149 high severity findings.'],
  snort: ['Snort 3 sensor', 'An Ubuntu host running as a Snort 3 sensor, enrolled as a Wazuh agent.', 'Rule 5710 flagged an SSH login attempt for a non-existent user on this host.'],
  lin2: ['Ubuntu 24.04 agent', 'The first Linux agent enrolled, installed from the command line and pointed at the manager.']
};
const nodes = $$('.node');
function show(k) {
  const [t, ...ps] = info[k];
  $('#readout').innerHTML = `<h3>${t}</h3>` + ps.map((p, i) => `<p style="animation-delay:${i * 90}ms">${p}</p>`).join('');
  nodes.forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
}
nodes.forEach(b => b.addEventListener('click', () => show(b.dataset.k)));
show('win');
function wire() {
  const svg = $('#wires'), mgr = $('.mgr');
  const at = el => `${el.style.getPropertyValue('--x')}%`, ay = el => `${el.style.getPropertyValue('--y')}%`;
  let out = '';
  const link = (a, b, cls, dur, color) => {
    out += `<line class="${cls}" x1="${at(a)}" y1="${ay(a)}" x2="${at(b)}" y2="${ay(b)}"/>`;
    if (!still) out += `<circle r="4" ${color}><animate attributeName="cx" values="${at(a)};${at(b)}" dur="${dur}s" repeatCount="indefinite"/><animate attributeName="cy" values="${ay(a)};${ay(b)}" dur="${dur}s" repeatCount="indefinite"/></circle>`;
  };
  nodes.filter(b => b !== mgr).forEach((b, i) => link(b, mgr, '', 2 + i * .45, ''));
  link($('.threat'), $('[data-k=win]'), 'atk', 1.3, 'style="fill:#ff2e93"');
  svg.innerHTML = out;
}
wire();
new IntersectionObserver(([e]) => e.isIntersecting ? $('#wires').unpauseAnimations() : $('#wires').pauseAnimations()).observe($('#board'));

/* evidence photos */
const shots = [['2', 'Four enrolled agents'], ['12', 'Failed Windows logon, geolocated to France'], ['6', 'SSH login attempt with a non-existent user'], ['7', 'Active Response rule in ossec.conf'],
  ['4', 'Registry integrity events and compliance mapping'], ['8', 'Vulnerability detection'], ['3', 'CIS Ubuntu 22.04 assessment'], ['1', 'Alert volume by severity'],
  ['11', 'Enrolling a Linux agent'], ['10', 'Enrolling a Windows agent with PowerShell'], ['9', 'Wazuh dashboard login']];
const dlg = $('#zoom');
shots.forEach(([f, cap], i) => {
  const b = document.createElement('button');
  b.className = 'pin'; b.type = 'button'; b.style.setProperty('--r', [-3, 2, -1.5, 3, 1][i % 5] + 'deg');
  b.innerHTML = `<img src="wazuh/${f}.png" alt="" loading="lazy">${cap}`;
  b.onclick = () => { dlg.querySelector('img').src = `wazuh/${f}.png`; dlg.querySelector('img').alt = cap; dlg.querySelector('p').textContent = cap; dlg.showModal(); };
  $('#pins').append(b);
});
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); else if (e.target.tagName === 'IMG') e.target.classList.toggle('full'); });
dlg.addEventListener('close', () => dlg.querySelector('img').classList.remove('full'));

/* evidence stays on one row until asked for, so the next project is not far below */
const strip = $('#pins'), all = $('#evall'), prev = $('#evprev'), next = $('#evnext');
all.textContent = `Show all ${shots.length}`;
const ends = () => { prev.disabled = strip.scrollLeft < 8; next.disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8; };
[[prev, -1], [next, 1]].forEach(([b, d]) => b.onclick = () => strip.scrollBy({left: d * strip.clientWidth * .85, behavior: still ? 'auto' : 'smooth'}));
strip.addEventListener('scroll', ends, {passive: true});
addEventListener('resize', ends);
all.onclick = () => {
  const open = strip.classList.toggle('strip') === false;
  all.textContent = open ? 'Show fewer' : `Show all ${shots.length}`;
  all.setAttribute('aria-expanded', open);
  prev.hidden = next.hidden = open;
  if (!open) { strip.scrollLeft = 0; $('.evhead').scrollIntoView({block: 'center', behavior: 'instant'}); ends(); }
  onScroll();
};
new ResizeObserver(ends).observe(strip);

/* things that arrive when scrolled to */
$$('h2, .holo, .degrees>div').forEach(el => el.classList.add('reveal'));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), {threshold: .15});
$$('.reveal, .fan').forEach(el => io.observe(el));

/* in-page links scroll without changing the address, so a reload starts at the folder again */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $(a.hash).scrollIntoView({behavior: still ? 'auto' : 'smooth'}); }));

/* scroll: tabs, tapes, stacked sheets */
const links = $$('.tabs a'), sheets = $$('.sheet'), stack = $('.stack');
$$('.tape p').forEach(p => p.innerHTML += p.innerHTML + p.innerHTML);
function layout() {
  // sheets only stack when the tallest one fits on screen, otherwise its end could never be read
  const fits = !still && sheets.every((s, i) => s.offsetHeight < innerHeight - 36 - i * 46 - 70);
  stack.classList.toggle('sticky', fits);
  sheets.forEach(s => { s.style.scale = ''; if (!fits && !still && !s.classList.contains('seen')) { s.classList.add('reveal'); io.observe(s); } if (fits) s.classList.remove('reveal'); });
  onScroll();
}
let queued = false;
function onScroll() {
  queued = false;
  let cur = links[0];
  links.forEach(a => { if ($(a.hash).getBoundingClientRect().top < innerHeight * .5) cur = a; });
  links.forEach(a => a.classList.toggle('on', a === cur));
  if (still) return;
  const t = $('.tapes').getBoundingClientRect().top - innerHeight;
  if (t < 0 && t > -innerHeight * 2) {
    $('.tape.a p').style.transform = `translate3d(${t * .35}px,0,0)`;
    $('.tape.b p').style.transform = `translate3d(${-t * .35 - 900}px,0,0)`;
  }
  if (!stack.classList.contains('sticky')) return;
  const tops = sheets.map(s => s.getBoundingClientRect().top);
  sheets.forEach((s, i) => {
    const k = i < sheets.length - 1 ? Math.max(0, Math.min(1, 1 - (tops[i + 1] - tops[i] - 46) / s.offsetHeight)) : 0;
    s.style.scale = (1 - k * .05).toFixed(4);
  });
}
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, {passive: true});
let wide = innerWidth, tall = innerHeight;
addEventListener('resize', () => { if (innerWidth !== wide || Math.abs(innerHeight - tall) > 160) { wide = innerWidth; tall = innerHeight; layout(); } });
document.fonts.ready.then(layout); layout();

/* live countdown */
$('#clock').innerHTML = ['days', 'hours', 'minutes', 'seconds'].map(l => `<div><b></b>${l}</div>`).join('');
const digits = $$('#clock b');
function tick() {
  const now = new Date(), left = new Date(now.getFullYear() + 1, 0, 1) - now;
  [left / 864e5, left / 36e5 % 24, left / 6e4 % 60, left / 1e3 % 60].forEach((v, i) => digits[i].textContent = String(v | 0).padStart(2, '0'));
}
tick(); setInterval(tick, 1000);
})();
