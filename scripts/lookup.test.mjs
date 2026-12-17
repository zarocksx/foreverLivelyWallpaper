import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './lookup.mjs';
import {slugFor, parseProfile} from '../public/armory.mjs';

const origin = 'https://zarocksx.github.io';
const request = (name, site = origin) => new Request(
  'https://example.test/character?name=' + encodeURIComponent(name),
  {headers:{Origin:site}}
);

test('A lookup accepts EU character names only', async () => {
  assert.equal(slugFor('  Yesumya   Maccabées '), 'yesumya-maccabées');
  for (const invalid of ['', 'https://example.org/a-b', '../a-b', 'a-b?x', 'a-b#']) {
    assert.equal((await worker.fetch(request(invalid))).status, 400);
  }
  assert.equal((await worker.fetch(request('Test Player','https://example.net'))).status,403);
});

test('Only public character fields and a Blizzard render are returned', async t => {
  const slug = 'test-player';
  const image = 'https://render.worldofwarcraft.com/forever-eu/character/123/12/123-main-sd-raw.png';
  const character = {slug, name:'Test', surname:'Player', level:20,
    race:{enum:'UNDEAD', name:'Mort-vivant'}, class:{name:'Paladin'},
    gear:{}, media:{'main-sd-raw':{url:image},'main-raw':{url:image.replace('-sd','')}}};
  const html = () => '<script id="model">model = ' +
    JSON.stringify({reactMounts:[{initialState:{character}}]}) + ';</script>';
  const get = t.mock.method(globalThis,'fetch',async () => new Response(html()));
  const result = await worker.fetch(request('Test Player'));
  assert.equal(result.headers.get('Access-Control-Allow-Origin'),origin);
  assert.deepEqual(await result.json(),{name:'Test Player',level:20,race:'Mort-vivant',
    class:'Paladin',imageKind:'main-sd-raw',image});
  await worker.fetch(request('test-player'));
  assert.equal(get.mock.calls.length,1);
  assert.equal(get.mock.calls[0].arguments[0],
    'https://worldofwarcraft.blizzard.com/fr-fr/forever/eu/armory/character/test-player');
  assert.throws(()=>parseProfile(html(),'another-player'));
  character.media['main-sd-raw'].url='https://example.com/image.png';
  assert.throws(()=>parseProfile(html(),slug));
});
