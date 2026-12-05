import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ROOT = new URL('..', import.meta.url);
const readRel = p => fs.readFileSync(new URL(p, ROOT), 'utf8');

test('Google AdSense verification tags, ads.txt, MIME type, and privacy disclosure are configured for pub-8813519618890548', () => {
  const adsTxt = readRel('ads.txt').trim();
  assert.equal(adsTxt, 'google.com, pub-8813519618890548, DIRECT, f08c47fec0942fa0');

  const localSrv = readRel('local-server.mjs');
  assert.match(localSrv, /'\.txt':'text\/plain; charset=utf-8'/);

  for (const page of ['index.html', 'legal.html', 'app.html']) {
    const html = readRel(page);
    assert.match(html, /<meta name="google-adsense-account" content="ca-pub-8813519618890548">/);
    assert.match(html, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-8813519618890548/);
  }

  const legal = readRel('legal.html');
  assert.match(legal, /Google AdSense/);
  assert.match(legal, /adssettings\.google\.com/);

  const appHtml = readRel('app.html');
  assert.match(appHtml, /id="homeAdCard"[^>]*hidden/);
  assert.match(appHtml, /id="homeAdSlotHost"/);
  assert.match(appHtml, /js\/adsense\.js\?v=1/);

  const blJs = readRel('js/blok-lysis.js');
  assert.match(blJs, /id="bl-reviveBtn"/);
  assert.match(blJs, /performEmergencyLysisRevive/);
  assert.match(blJs, /CLINED_ADS\.requestRewardedAd/);
});

test('js/adsense.js Home card stays hidden without slot ID and mounts cleanly once logged in with a slot ID', () => {
  const src = readRel('js/adsense.js');
  const attrs = new Map();
  const children = [];
  const closeBtn = { dataset: {}, addEventListener() {} };
  const card = {
    hidden: true,
    querySelector: sel => (sel === '[data-home-ad-close]' ? closeBtn : null)
  };
  const host = {
    innerHTML: '',
    appendChild(el) { children.push(el); }
  };
  const session = new Map();

  const sandbox = {
    navigator: { onLine: true },
    sessionStorage: {
      getItem: k => (session.has(k) ? session.get(k) : null),
      setItem: (k, v) => session.set(k, String(v))
    },
    document: {
      readyState: 'complete',
      getElementById: id => (id === 'homeAdCard' ? card : id === 'homeAdSlotHost' ? host : null),
      createElement: tag => ({
        tag,
        className: '',
        setAttribute: (k, v) => attrs.set(k, v),
        getAttribute: k => attrs.get(k)
      })
    },
    window: null,
    setTimeout: () => 0,
    clearTimeout: () => {}
  };
  sandbox.window = {
    addEventListener() {},
    authCurrentUser: () => ({ id: 'u1', username: 'reza' })
  };

  vm.runInNewContext(src, sandbox, { filename: 'js/adsense.js' });
  const ads = sandbox.window.CLINED_ADS;
  assert.equal(ads.client, 'ca-pub-8813519618890548');

  // Without slot ID, Home card must stay hidden
  assert.equal(ads.mountHomeAd(), false);
  assert.equal(card.hidden, true);
  assert.equal(children.length, 0);

  // With a configured slot ID, Home card mounts once and pushes adsbygoogle
  ads.setHomeAdSlot('1234567890');
  assert.equal(ads.mountHomeAd(), true);
  assert.equal(card.hidden, false);
  assert.equal(children.length, 1);
  assert.equal(attrs.get('data-ad-client'), 'ca-pub-8813519618890548');
  assert.equal(attrs.get('data-ad-slot'), '1234567890');

  // Dismiss hides card for current session
  ads.dismissHomeAd();
  assert.equal(card.hidden, true);
  assert.equal(session.get('clined_home_ad_dismissed_v1'), '1');
});

test('js/adsense.js requestRewardedAd handles adViewed, adDismissed, and unavailable states safely', async () => {
  const src = readRel('js/adsense.js');
  let mode = 'viewed';
  let muted = 0;
  let unmuted = 0;

  const sandbox = {
    navigator: { onLine: true },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    document: { readyState: 'complete', getElementById: () => null },
    window: null,
    setTimeout,
    clearTimeout
  };
  sandbox.window = {
    addEventListener() {},
    adConfig() {},
    adBreak(cfg) {
      if (mode === 'viewed') {
        cfg.beforeAd();
        cfg.beforeReward(() => {
          cfg.adViewed();
          cfg.afterAd();
        });
      } else if (mode === 'dismissed') {
        cfg.beforeAd();
        cfg.beforeReward(() => {
          cfg.adDismissed();
          cfg.afterAd();
        });
      } else {
        cfg.adBreakDone({ breakStatus: 'notReady' });
      }
    }
  };

  vm.runInNewContext(src, sandbox, { filename: 'js/adsense.js' });
  const ads = sandbox.window.CLINED_ADS;

  mode = 'viewed';
  const r1 = await ads.requestRewardedAd({
    name: 'blok_lysis_revive',
    onMute: () => { muted++; },
    onUnmute: () => { unmuted++; }
  });
  assert.equal(r1.status, 'viewed');
  assert.equal(muted, 1);
  assert.ok(unmuted >= 1);

  mode = 'dismissed';
  const r2 = await ads.requestRewardedAd({ name: 'blok_lysis_revive' });
  assert.equal(r2.status, 'dismissed');

  mode = 'unavailable';
  const r3 = await ads.requestRewardedAd({ name: 'blok_lysis_revive' });
  assert.equal(r3.status, 'unavailable');
});
