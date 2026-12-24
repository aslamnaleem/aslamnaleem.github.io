(() => {
const root = document.documentElement;
root.classList.add('js');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* letters of the name */
let n = 0;
$$('.split').forEach(el => el.innerHTML = [...el.textContent].map(c => `<i aria-hidden="true" style="--n:${n++}">${c}</i>`).join(''));

/* folder open and close */
const intro = $('#intro'), folder = $('#folder');
let busy = false;
if (!root.classList.contains('closed')) document.body.classList.add('lit');
folder.addEventListener('click', () => {
  if (busy) return; busy = true;
  scrollTo(0, 0);
  intro.classList.add('opening');
  setTimeout(() => { intro.classList.add('leaving'); document.body.classList.add('lit'); swingV = 2.6; }, still ? 0 : 1700);
  setTimeout(() => { root.classList.remove('closed'); intro.classList.remove('opening', 'leaving'); busy = false; $('.tabs a').focus({preventScroll: true}); }, still ? 50 : 2250);
});
addEventListener('pointermove', e => {
  if (!root.classList.contains('closed') || busy) return;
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
addEventListener('pointermove', e => {
  if (still) return;
  const bl = $('.blobs');
  bl.style.setProperty('--px', (e.clientX / innerWidth - .5) * -50 + 'px');
  bl.style.setProperty('--py', (e.clientY / innerHeight - .5) * -50 + 'px');
  folder.style.setProperty('--mx', (1 - e.clientX / innerWidth) * 100 + '%');
  const el = e.target.closest?.(panes);
  if (el) { const r = el.getBoundingClientRect(); el.style.setProperty('--gx', e.clientX - r.left + 'px'); el.style.setProperty('--gy', e.clientY - r.top + 'px'); }
});
addEventListener('resize', () => wire());

/* swinging badge */
const swing = $('#swing');
let angle = 0, swingV = still ? 0 : 1.2, held = false;
swing.addEventListener('pointerdown', e => { held = true; swing.setPointerCapture(e.pointerId); });
swing.addEventListener('pointermove', e => {
  if (!held) return;
  const r = $('#hang').getBoundingClientRect();
  angle = Math.max(-40, Math.min(40, -Math.atan2(e.clientX - (r.left + r.width / 2), Math.max(80, e.clientY - r.top)) * 57.3));
  swingV = 0; swing.style.rotate = angle + 'deg';
});
['pointerup', 'pointercancel'].forEach(t => swing.addEventListener(t, () => held = false));
(function physics() {
  if (!held) { swingV += -angle * .006; swingV *= .988; angle += swingV; swing.style.rotate = angle.toFixed(2) + 'deg'; }
  if (!still) requestAnimationFrame(physics);
})();

/* tilt */
$$('.tilt').forEach(el => {
  el.addEventListener('pointermove', e => {
    if (still) return;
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
  link($('.threat'), $('[data-k=win]'), 'atk', 1.3, 'style="fill:#d9414a"');
  svg.innerHTML = out;
}
wire();

/* evidence photos */
const shots = [['2', 'Four enrolled agents'], ['12', 'Failed Windows logon, geolocated to France'], ['6', 'SSH login attempt with a non-existent user'], ['7', 'Active Response rule in ossec.conf'],
  ['4', 'Registry integrity events and compliance mapping'], ['8', 'Vulnerability detection'], ['3', 'CIS Ubuntu 22.04 assessment'], ['1', 'Alert volume by severity'],
  ['11', 'Enrolling a Linux agent'], ['10', 'Enrolling a Windows agent with PowerShell'], ['9', 'Wazuh dashboard login']];
const dlg = $('#zoom');
shots.forEach(([f, cap], i) => {
  const b = document.createElement('button');
  b.className = 'pin reveal'; b.style.setProperty('--r', [-3, 2, -1.5, 3, 1][i % 5] + 'deg');
  b.innerHTML = `<img src="wazuh/${f}.png" alt="" loading="lazy">${cap}`;
  b.onclick = () => { dlg.querySelector('img').src = `wazuh/${f}.png`; dlg.querySelector('img').alt = cap; dlg.querySelector('p').textContent = cap; dlg.showModal(); };
  $('#pins').append(b);
});
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); else if (e.target.tagName === 'IMG') e.target.classList.toggle('full'); });
dlg.addEventListener('close', () => dlg.querySelector('img').classList.remove('full'));

/* things that arrive when scrolled to */
$$('h2, .holo, .degrees>div').forEach(el => el.classList.add('reveal'));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), {threshold: .15});
$$('.reveal, .fan').forEach(el => io.observe(el));

/* scroll: tabs, tapes, stacked sheets */
const links = $$('.tabs a'), sheets = $$('.sheet');
function onScroll() {
  let cur = links[0];
  links.forEach(a => { if ($(a.hash).getBoundingClientRect().top < innerHeight * .5) cur = a; });
  links.forEach(a => a.classList.toggle('on', a === cur));
  if (still) return;
  const t = $('.tapes').getBoundingClientRect().top - innerHeight;
  $('.tape.a p').style.setProperty('--shift', t * .35 + 'px');
  $('.tape.b p').style.setProperty('--shift', (-t * .35 - 900) + 'px');
  sheets.forEach((s, i) => {
    const next = sheets[i + 1];
    const k = next && innerWidth > 820 ? Math.max(0, Math.min(1, 1 - (next.getBoundingClientRect().top - s.getBoundingClientRect().top - 46) / s.offsetHeight)) : 0;
    s.style.scale = 1 - k * .05; s.style.filter = `brightness(${1 - k * .3})`;
  });
}
addEventListener('scroll', onScroll, {passive: true}); onScroll();

/* live countdown */
function tick() {
  const now = new Date(), left = new Date(now.getFullYear() + 1, 0, 1) - now;
  const parts = [['days', left / 864e5], ['hours', left / 36e5 % 24], ['minutes', left / 6e4 % 60], ['seconds', left / 1e3 % 60]];
  $('#clock').innerHTML = parts.map(([l, v]) => `<div><b>${String(v | 0).padStart(2, '0')}</b>${l}</div>`).join('');
}
tick(); setInterval(tick, 1000);
})();
