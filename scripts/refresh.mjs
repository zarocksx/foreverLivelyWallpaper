import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const config=JSON.parse(await readFile('characters.json','utf8'));
const dir='public/data'; await mkdir(dir,{recursive:true});
const old=JSON.parse(await readFile(`${dir}/characters.json`,'utf8').catch(()=>'{"characters":[]}'));
const {BLIZZARD_CLIENT_ID:id,BLIZZARD_CLIENT_SECRET:secret}=process.env;
if(!id||!secret) throw Error('Missing Blizzard OAuth credentials');
async function request(url,options={}){const r=await fetch(url,{...options,signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`HTTP ${r.status}`);return r;}
const token=(await (await request('https://oauth.battle.net/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(`${id}:${secret}`).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials'})).json()).access_token;
const now=new Date().toISOString(); let successes=0;
const output=await Promise.all(config.map(async c=>{
 const previous=old.characters.find(p=>p.id===c.id)||{id:c.id,name:c.name};
 const entry={...previous,id:c.id,name:c.name};
 const base='https://eu.api.blizzard.com/profile/wow/character/'+encodeURIComponent(c.slug.normalize('NFC').toLowerCase());
 const get=async suffix=>(await request(base+suffix+'?namespace=profile-forever-eu&locale=fr_FR',{headers:{Authorization:`Bearer ${token}`}})).json();
 const label=v=>typeof v==='string'?v:v?.name?.fr_FR||v?.name?.en_US||v?.name||null;
 const [profile,media]=await Promise.allSettled([get(''),get('/character-media')]);
 if(profile.status==='fulfilled'){const p=profile.value;Object.assign(entry,{level:p.level??null,race:label(p.race),class:label(p.character_class??p.playable_class),guild:label(p.guild),profileUpdated:now});}
 let imageOK=false;
 if (media.status === 'fulfilled') try {
   // A pinned model must not silently revert to a broken variant or a portrait.
   const assets = media.value.assets || [];
   const kinds = c.imageKind ? [c.imageKind] : ['main-raw', 'main-sd-raw'];
   const asset = kinds.map(kind => assets.find(a => a.key === kind)).find(Boolean);
   if (!asset) throw Error('Full-body render unavailable');
   const u = new URL(asset.value);
   if (u.protocol !== 'https:' || !u.hostname.endsWith('.worldofwarcraft.com')) {
     throw Error('Unexpected image host');
   }
   const r = await request(u);
   const bytes = Buffer.from(await r.arrayBuffer());
   if (bytes.length > 20000000) throw Error('Image too large');
   if (!r.headers.get('content-type')?.startsWith('image/png') ||
       bytes.length < 45 || bytes.readUInt32BE(0) !== 0x89504e47 ||
       bytes[25] !== 6 || bytes.toString('ascii', bytes.length - 8, bytes.length - 4) !== 'IEND') {
     throw Error('Expected a complete RGBA PNG');
   }
   const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
   const file = c.id + '-' + hash + '.png';
   await writeFile(dir + '/' + file, bytes);
   Object.assign(entry, {image: 'data/' + file, imageKind: asset.key, mediaUpdated: now});
   imageOK = true;
 } catch (e) {
   console.warn(c.id, 'media:', e.message);
 }
 if(profile.status==='fulfilled'||imageOK)successes++;
 entry.stale=profile.status!=='fulfilled'||!imageOK;
 if(entry.stale)console.warn(c.id,'partial refresh; preserving previous data');
 return entry;
}));
if(!successes)throw Error('All character requests failed; retaining last deployment');
await writeFile(`${dir}/characters.tmp`,JSON.stringify({updatedAt:now,characters:output},null,2));await rename(`${dir}/characters.tmp`,`${dir}/characters.json`);
// Keep only the active images in the persisted snapshot.
import {readdir,unlink} from 'node:fs/promises';
const keep=new Set(output.map(c=>c.image?.split('/').pop()));for(const f of await readdir(dir))if(/^[a-z]+-[a-f0-9]{16}\.(png|jpg|webp)$/.test(f)&&!keep.has(f))await unlink(`${dir}/${f}`);
