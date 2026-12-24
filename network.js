/* Replays the lab's traceroutes, either as captured or with cities near the visitor */
(() => {
const map = document.getElementById('route');
if (!map) return;
const nodes = [...map.querySelectorAll('.hop')], pkt = map.querySelector('.pkt'), term = document.getElementById('term'),
  note = document.getElementById('hopnote'), dirs = [...document.querySelectorAll('[data-dir]')],
  still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* node order on screen: 0 Kandy firewall, 1 Kandy router, 2 provider core, 3 Colombo router, 4 Colombo firewall */
/* what the lab captured: address, label stack and the three round-trip times */
const captured = {
  kc: {path: [0, 1, 2, 3, 4], from: 'branch', to: 'hq', labels: [17, 19], cmd: 'CISCO_ASA_KANDY#trace 192.168.10.4', hops: [
    ['192.168.11.2', '40 ms 32 ms 28 ms'], ['150.100.10.2', '152 ms 140 ms 132 ms'], ['192.168.10.3', '84 ms 172 ms 164 ms'], ['192.168.10.4', '276 ms 248 ms 280 ms']]},
  ck: {path: [4, 3, 2, 1, 0], from: 'hq', to: 'branch', labels: [16, 20], cmd: 'CISCO_ASA_COLOMBO#trace 192.168.11.1', hops: [
    ['192.168.10.3', '60 ms 76 ms 52 ms'], ['150.100.13.2', '220 ms 184 ms 196 ms'], ['192.168.11.2', '188 ms 232 ms 156 ms'], ['192.168.11.1', '180 ms 216 ms 208 ms']]}
};
/* head office and branch for the visitor's country */
const places = {NZ: ['Auckland', 'Wellington'], AU: ['Sydney', 'Melbourne'], AE: ['Dubai', 'Abu Dhabi'], GB: ['London', 'Manchester'], IE: ['Dublin', 'Cork'],
  US: ['New York', 'Chicago'], CA: ['Toronto', 'Vancouver'], IN: ['Mumbai', 'Bengaluru'], SG: ['Raffles Place', 'Jurong'], MY: ['Kuala Lumpur', 'Penang'],
  PH: ['Manila', 'Cebu'], DE: ['Berlin', 'Munich'], FR: ['Paris', 'Lyon'], NL: ['Amsterdam', 'Rotterdam'], SA: ['Riyadh', 'Jeddah'], QA: ['Doha', 'Al Wakrah'],
  JP: ['Tokyo', 'Osaka'], ZA: ['Johannesburg', 'Cape Town']};
const original = ['Colombo', 'Kandy'];
let dir = 'kc', view = 'local', country = null, token = 0;
const cities = () => view === 'lab' ? original : places[country] || places.NZ;
const city = k => cities()[k === 'hq' ? 0 : 1];
function script() {
  const r = captured[dir], [outer, vpn] = r.labels, from = city(r.from), to = city(r.to);
  const why = [
    `The ${from} router receives a plain IP packet on an interface that belongs to VRF FIRM.`,
    `Two labels in the provider core: ${outer} carries the packet across the backbone, ${vpn} identifies the customer VPN.`,
    `The outer label is popped one hop early, so the ${to} router only has the VPN label left to read.`,
    `Delivered to the ${to} firewall as plain IP again.`];
  const stacks = [[], [outer, vpn], [vpn], []];
  const mpls = l => l.length ? ` [MPLS: Label${l.length > 1 ? 's' : ''} ${l.join('/')} Exp 0]` : '';
  return {path: r.path, cmd: view === 'lab' ? r.cmd : `Illustrative trace: ${from} to ${to}`,
    hops: r.hops.map(([ip, ms], i) => [`${i + 1} ${ip}${mpls(stacks[i])}${view === 'lab' ? '  ' + ms : ''}`, stacks[i], why[i]])};
}
function labelSites() {
  map.querySelectorAll('[data-site]').forEach(e => e.textContent = city(e.dataset.site));
  const [hq, branch] = cities();
  document.getElementById('viewnote').textContent = view === 'lab'
    ? 'The lab as I built it, with the captured trace output and timings.'
    : `An illustration using ${hq} and ${branch}, ${country && places[country] ? 'picked from your network location' : 'shown by default'}. The lab itself used Colombo and Kandy.`;
  document.getElementById('srcnote').textContent = view === 'lab'
    ? 'Addresses, labels and timings are from the lab captures. Galle and Jaffna routers were also in the topology; the VPN was configured and tested between Colombo and Kandy.'
    : 'Addresses and labels are from my lab captures. Timings are left out here because they were not measured between these cities.';
}
const centre = n => { const a = nodes[n].querySelector('b').getBoundingClientRect(), m = map.getBoundingClientRect();
  const tall = innerWidth <= 760;
  return `translate(${tall ? m.width - 56 : a.left - m.left + a.width / 2}px,${a.top - m.top + a.height / 2}px)`; };
const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
const stack = l => pkt.innerHTML = l.length ? l.map((v, i) => `<i class="${l.length === 2 && !i ? 'outer' : 'vpn'}">${v}</i>`).join('') + '<i>IP</i>' : '<i>IP</i>';
async function run() {
  const me = ++token, r = script();
  labelSites();
  term.textContent = r.cmd;
  note.textContent = '';
  nodes.forEach(n => n.classList.remove('lit'));
  pkt.style.transition = 'none';
  pkt.style.transform = centre(r.path[0]);
  stack([]);
  nodes[r.path[0]].classList.add('lit');
  pkt.classList.add('on');
  await wait(500);
  for (let i = 0; i < r.hops.length; i++) {
    if (me !== token) return;
    const [line, labels, why] = r.hops[i], n = r.path[i + 1];
    stack(labels);
    pkt.style.transition = still ? 'none' : 'transform .9s cubic-bezier(.45,0,.2,1)';
    pkt.style.transform = centre(n);
    await wait(950);
    if (me !== token) return;
    nodes[n].classList.add('lit');
    term.textContent += '\n ' + line;
    note.textContent = why;
    await wait(1900);
  }
}
const views = [...document.querySelectorAll('[data-view]')];
const press = (set, b) => set.forEach(x => x.setAttribute('aria-pressed', x === b));
dirs.forEach(b => b.addEventListener('click', () => { dir = b.dataset.dir; press(dirs, b); run(); }));
views.forEach(b => b.addEventListener('click', () => { view = b.dataset.view; press(views, b); run(); }));
let seen = false;
/* country only, from the visitor's IP; nothing is shown or stored, and failure leaves the default */
fetch('https://api.country.is/', {signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined, referrerPolicy: 'no-referrer'})
  .then(r => r.ok ? r.json() : null).then(d => {
    country = d && d.country;
    if (country === 'LK') { view = 'lab'; views[0].hidden = true; press(views, views[1]); }
    if (seen) run(); else labelSites();
  }).catch(() => {});
labelSites();
let w = innerWidth;
addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; if (seen) run(); } });
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); seen = true; document.fonts.ready.then(run); } }, {threshold: .6}).observe(map);
})();
