export function slugFor(name) {
  const slug = name.normalize('NFC').trim().toLowerCase().replace(/[\s-]+/g, '-');
  if (slug.length > 64 || !/^[\p{L}][\p{L}\p{M}'’]*(?:-[\p{L}][\p{L}\p{M}'’]*)+$/u.test(slug)) {
    throw Error('Nom complet requis');
  }
  return slug;
}

export function profileURL(slug) {
  return 'https://worldofwarcraft.blizzard.com/fr-fr/forever/eu/armory/character/' +
    encodeURIComponent(slugFor(slug));
}

// Read the public profile as JSON, never execute page scripts.
export function parseProfile(html, slug) {
  const raw = html.match(/<script id="model">\s*model\s*=\s*([\s\S]+?)\s*;?\s*<\/script>/)?.[1];
  if (!raw) throw Error('Armurerie indisponible');
  const profile = JSON.parse(raw).reactMounts
    .map(m => m.initialState?.character).find(c => c?.slug?.normalize('NFC') === slug);
  if (!profile?.name || !profile.surname || !profile.level) throw Error('Profil introuvable');
  const kinds = profile.race?.enum === 'UNDEAD' ? ['main-sd-raw', 'main-raw'] : ['main-raw', 'main-sd-raw'];
  const imageKind = kinds.find(kind => profile.media?.[kind]?.url);
  const image = profile.media?.[imageKind]?.url;
  if (!/^https:\/\/render\.worldofwarcraft\.com\/forever-eu\/character\/(?:\d+\/)+\d+-main(?:-sd)?-raw\.png$/.test(image)) {
    throw Error('Rendu en pied indisponible');
  }
  return {
    name: profile.name + ' ' + profile.surname, level: profile.level,
    class: profile.class?.name, race: profile.race?.name, imageKind, image
  };
}
