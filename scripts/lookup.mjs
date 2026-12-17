import {slugFor, profileURL, parseProfile} from '../public/armory.mjs';

const cache = new Map();
async function lookup(slug) {
  const cached = cache.get(slug);
  if (cached?.expires > Date.now()) return cached.value;
  const response = await fetch(profileURL(slug), {
    headers: {'Accept':'text/html', 'User-Agent':'ForeverLivelyWallpaper/1.0 (+https://github.com/zarocksx/foreverLivelyWallpaper)'},
    redirect:'manual', signal:AbortSignal.timeout(18000)
  });
  if (!response.ok) throw Error('HTTP ' + response.status);
  const value = parseProfile(await response.text(), slug);
  if (cache.size >= 256) cache.delete(cache.keys().next().value);
  cache.set(slug, {value, expires: Date.now() + 3600000});
  return value;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.pathname !== '/character') return new Response(null,{status:404});
    const origin = request.headers.get('Origin');
    if (origin && origin !== 'https://zarocksx.github.io') return new Response(null,{status:403});
    const headers = {'Access-Control-Allow-Origin': 'https://zarocksx.github.io','Cache-Control':'no-store'};
    let slug;
    try {
      slug = slugFor(url.searchParams.get('name') || '');
    } catch {
      return Response.json({error:'Nom complet requis'}, {status:400,headers});
    }
    try {
      const profile = await lookup(slug);
      return Response.json(profile, {headers:{...headers,'Cache-Control':'public, max-age=300'}});
    } catch (error) {
      const reason = /^HTTP \d{3}$/.test(error.message) ? error.message :
        ['Armurerie indisponible','Profil introuvable','Rendu en pied indisponible'].includes(error.message)
          ? error.message : error.name;
      return Response.json({error: 'Profil EU indisponible', reason}, {status:502, headers});
    }
  }
};
