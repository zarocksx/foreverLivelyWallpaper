const party = document.querySelector('#party');
const solo = party.dataset.solo;
const root = new URL('.', document.currentScript.src);
const toggle = document.querySelector('#toggle');
const colors = { Chaman: '#0070DE', Chamane: '#0070DE', Démoniste: '#8788EE', Paladin: '#F48CBA',
  Guerrier:'#C79C6E', Druide:'#FF7D0A', Mage:'#69CCF0', Prêtre:'#FFFFFF',
  Voleur:'#FFF569', Chasseur:'#ABD473' };
const views = new Map();
const params = new URLSearchParams(location.search);
const normalize = value => value.trim().normalize('NFC').toLowerCase().replace(/[-\s]+/g, ' ');

function formation(characters) {
  if (solo) return characters.filter(c => c.id === solo);
  const available = new Set(characters);
  const requested = new Set();
  const slots = ['p1', 'p2', 'p3'].map(key => {
    const name = normalize(params.get(key) || '');
    if (!name) return;
    const match = characters.find(c => [normalize(c.name), normalize(c.id)].includes(name));
    if (match && available.delete(match)) return match;
    if (!match && name.includes(' ') && !requested.has(name)) {
      requested.add(name);
      return {id:'eu:'+name, lookup:name, name};
    }
  });
  const remaining = available.values();
  return slots.map(c => c ?? remaining.next().value);
}

// Blizzard keeps the same PNG URL when equipment changes. Revalidate it
// hourly and compare the content before replacing a visible character.
async function resolveProfile(c) {
  const {slugFor} = await import(new URL('armory.mjs', root));
  const slug = slugFor(c.lookup);
  const endpoint = new URL('/character', location.origin === 'http://127.0.0.1:8221'
    ? location.origin : 'https://forever-eu-armory.zarocksx.workers.dev');
  endpoint.searchParams.set('name', slug);
  const res = await fetch(endpoint, {credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(22000)});
  if (!res.ok) throw Error('Profil indisponible');
  const profile = await res.json();
  if (slugFor(profile.name) !== slug ||
      !/^https:\/\/render\.worldofwarcraft\.com\/forever-eu\/character\/(?:\d+\/)+\d+-main(?:-sd)?-raw\.png$/.test(profile.image)) {
    throw Error('Profil inattendu');
  }
  const r = await fetch(profile.image, {cache:'no-cache', redirect:'error', credentials:'omit',
    signal:AbortSignal.timeout(20000)});
  if (!r.ok || !r.headers.get('content-type')?.startsWith('image/png')) throw Error('Image non disponible');
  const blob = await r.blob();
  if (blob.size > 20000000) throw Error('Image trop grande');
  const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return {...profile, image:Array.from(new Uint8Array(hash)).join('-'), blob};
}

// Scan once per new asset. Keep the original pixels, including translucent weapon effects.
function cutout(img) {
  const source = document.createElement('canvas');
  const w = source.width = img.naturalWidth;
  const h = source.height = img.naturalHeight;
  const ctx = source.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  let left = w, right = -1, top = h, bottom = -1;
  let sum = 0, count = 0;
  for (let y = h - 1; y >= 0; y--) {
    for (let x = 0; x < w; x++) {
      const alpha = pixels[(y * w + x) * 4 + 3];
      if (!alpha) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = y;
      if (alpha < 100) continue;
      if (bottom < 0) bottom = y;
      if (y >= bottom - h * .06) {
        sum += x;
        count++;
      }
    }
  }
  if (!count || (left === 0 && right === w - 1 && top === 0 && bottom === h - 1)) {
    throw Error('Rendu transparent en pied indisponible');
  }
  const canvas = document.createElement('canvas');
  canvas.width = right - left + 1;
  canvas.height = bottom - top + 1;
  canvas.getContext('2d').drawImage(source, -left, -top);
  const center = sum / count;
  const scale = Math.min(74 / h, 36 / (bottom - top + 1), 11 / Math.max(center - left, right - center));
  canvas.style.width = canvas.width * scale + 'cqw';
  canvas.style.left = (left - center) * scale + 'cqw';

  return canvas;
}

function createView(id) {
  const el = document.createElement('article');
  el.innerHTML = '<div class="info"><h2></h2><div class="meta"></div></div>';
  party.append(el);
  const view = { el, name: el.querySelector('h2'), meta: el.querySelector('.meta') };
  views.set(id, view);
  return view;
}

async function update(c, index) {
  const view = views.get(c.id) ?? createView(c.id);
  view.el.dataset.slot = index + 1;
  if (c.lookup) {
    if (view.retryAt > Date.now()) return;
    view.retryAt = Date.now() + 300000;
    try {
      c = await resolveProfile(c);
    } catch (error) {
      if (!view.image) {
        view.name.textContent = c.name;
        view.meta.textContent = 'Profil EU indisponible';
      }
      console.warn(error.message);
      return;
    }
  }
  view.name.textContent = c.name;
  const label = document.createElement('span');
  label.textContent = c.class;
  label.style.setProperty('--class', colors[c.class] ?? '#dfbb84');
  view.meta.replaceChildren(c.level == null ? '' : 'Niv. ' + c.level);
  if (c.class) view.meta.append(label);
  if (c.blob && c.image === view.image) view.retryAt = Date.now() + 3600000;
  if (!c.image || c.image === view.image || ['avatar', 'inset'].includes(c.imageKind)) return;

  try {
    const img = new Image();
    if (!c.blob && new URL(c.image, root).origin !== location.origin) img.crossOrigin = 'anonymous';
    const source = c.blob ? URL.createObjectURL(c.blob) : new URL(c.image, root);
    const timeout = setTimeout(() => img.removeAttribute('src'), 30000);
    try {
      img.src = source;
      await img.decode();
    } finally {
      clearTimeout(timeout);
      if (c.blob) URL.revokeObjectURL(source);
    }
    const next = cutout(img);
    const previous = view.el.querySelector('canvas');
    view.el.append(next);
    view.image = c.image;
    if (c.blob) view.retryAt = Date.now() + 3600000;
    if (previous) {
      const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 800,
        fill: 'forwards'
      });
      fade.onfinish = () => previous.remove();
    }
  } catch {
    console.warn('Rendu indisponible', c.name);
  }
}

async function equipment() {
  const response = await fetch(new URL('data/zarocks-gear.json?t=' + Date.now(), root),
    {cache: 'no-store', signal: AbortSignal.timeout(15000)});
  if (!response.ok) throw Error('HTTP ' + response.status);
  const {gear, checked} = await response.json();
  const rows = Object.values(gear).map(item => {
    const row = document.createElement('div');
    row.textContent = item.slot;
    const name = document.createElement('b');
    name.textContent = item.name;
    name.title = '#' + item.id;
    name.style.color = {RARE:'#7cbafa', UNCOMMON:'#8acf77', EPIC:'#c690fa'}[item.quality] || '';
    row.append(name);
    return row;
  });
  const footer = document.createElement('small');
  footer.textContent = 'Armurerie · ' + new Date(checked).toLocaleString('fr-BE');
  if (rows.length) document.querySelector('#list').replaceChildren(...rows, footer);
}

let busy = false;
let lastProfiles = [];
let timer;
async function refresh() {
  if (busy || document.hidden) return;
  busy = true;
  clearTimeout(timer);
  try {
    if (solo) equipment().catch(() => console.warn('Équipement indisponible'));
    const catalogue = location.origin === 'http://127.0.0.1:8221'
      ? 'https://zarocksx.github.io/foreverLivelyWallpaper/data/characters.json'
      : new URL('data/characters.json', root).href;
    let data = await fetch(catalogue + '?t=' + Date.now(), {
      cache: 'no-store', signal: AbortSignal.timeout(30000)
    }).then(r => r.ok ? r.json() : null).catch(() => null);
    let base = new URL('../',catalogue);
    if (!data && !lastProfiles.length && base.origin !== location.origin) {
      base = root;
      data = await fetch(new URL('data/characters.json', root)).then(r=>r.json()).catch(()=>null);
    }
    if (data?.characters?.length) {
      lastProfiles = data.characters.map(c => ({...c, image:c.image && new URL(c.image, base).href}));
    }
    const selected = formation(lastProfiles);
    if (!selected.length) return;
    for (const [id, view] of views) {
      if (!selected.some(c => c?.id === id)) {
        view.el.remove();
        views.delete(id);
      }
    }
    await Promise.all(selected.map((c, i) => c && update(c, i)));
  } catch {
    console.warn('Synchronisation indisponible, dernier affichage conservé');
  } finally {
    busy = false;
    if (!document.hidden) timer = setTimeout(refresh, 300000);
  }
}

function immersion(on) {
  document.body.classList.toggle('minimal', on);
  toggle.setAttribute('aria-pressed', String(on));
}
immersion(params.get('immersion') === '1');
toggle.onclick = () => immersion(!document.body.classList.contains('minimal'));
document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('paused', document.hidden);
  clearTimeout(timer);
  if (!document.hidden) refresh();
});
refresh();
