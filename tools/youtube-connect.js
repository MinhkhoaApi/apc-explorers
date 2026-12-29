#!/usr/bin/env node
/* APC Design Hub: Zero-dependency YouTube Data API v3 OAuth 2.0 (Desktop + PKCE) connector.
   Strictly locked to Brand Account @apcdesignhub — refuses to act on personal channels.

   Usage (from repo root):
     node tools/youtube-connect.js --check                  # Verify connection & print @apcdesignhub channel info
     node tools/youtube-connect.js --check --open           # Also open Google consent page in default browser
     node tools/youtube-connect.js --upload-draft           # Upload hub/video/intro-vi.mp4 as PRIVATE draft
     node tools/youtube-connect.js --upload-draft --file=architecture-design/video/overview-vi.mp4 --slug=architecture-design
     node tools/youtube-connect.js --upload-draft --slug=elevator --file=elevator/video/fire-lift-vi.mp4 --meta=tools/youtube-meta/elevator-fire-lift.json
     node tools/youtube-connect.js --reauth                 # Clear saved token and re-select Brand Account
     node tools/youtube-connect.js --help

   Security:
   - Reads client config from .secrets/youtube-client-secret.json (gitignored).
   - Stores OAuth token in .secrets/youtube-token.json (gitignored).
   - Never prints client_secret, access_token, or refresh_token.
   - Verifies channel handle === @apcdesignhub before any write/upload. */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SECRETS_DIR = path.join(ROOT, '.secrets');
const CRED_PATH = path.join(SECRETS_DIR, 'youtube-client-secret.json');
const TOKEN_PATH = path.join(SECRETS_DIR, 'youtube-token.json');
const MANIFEST_PATH = path.join(__dirname, 'video-manifest.json');

const EXPECTED_HANDLE = '@apcdesignhub';
const SCOPES = [
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/youtube.upload'
];

function parseArgs(argv) {
  const opts = {
    mode: 'check',
    open: false,
    reauth: false,
    help: false,
    port: 8765,
    timeoutSec: 300,
    file: path.join(ROOT, 'hub', 'video', 'intro-vi.mp4'),
    slug: 'hub',
    expectedHandle: EXPECTED_HANDLE,
    publishAt: '',
    meta: '',
    jsonOut: false
  };
  for (const a of argv) {
    if (a === '--check') opts.mode = 'check';
    else if (a === '--upload-draft') opts.mode = 'upload-draft';
    else if (a === '--open') opts.open = true;
    else if (a === '--reauth') opts.reauth = true;
    else if (a === '--json') opts.jsonOut = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a.startsWith('--port=')) opts.port = Number(a.slice(7)) || 8765;
    else if (a.startsWith('--timeout=')) opts.timeoutSec = Number(a.slice(10)) || 300;
    else if (a.startsWith('--file=')) opts.file = path.resolve(ROOT, a.slice(7));
    else if (a.startsWith('--slug=')) opts.slug = a.slice(7).trim();
    else if (a.startsWith('--expected-handle=')) opts.expectedHandle = a.slice(18).trim();
    else if (a.startsWith('--meta=')) opts.meta = path.resolve(ROOT, a.slice(7));
    else if (a.startsWith('--publish-at=')) opts.publishAt = a.slice(13).trim();
  }
  return opts;
}

function base64Url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function loadCredentials() {
  if (!fs.existsSync(CRED_PATH)) {
    throw new Error(`Missing OAuth credentials file: ${CRED_PATH}`);
  }
  const raw = JSON.parse(fs.readFileSync(CRED_PATH, 'utf8'));
  const cfg = raw.installed || raw.web;
  if (!cfg || !cfg.client_id || !cfg.client_secret) {
    throw new Error('Invalid OAuth credentials JSON (missing installed.client_id / client_secret).');
  }
  return cfg;
}

function saveToken(tok) {
  fs.mkdirSync(SECRETS_DIR, { recursive: true });
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(tok, null, 2), { encoding: 'utf8', mode: 0o600 });
}

function loadToken() {
  if (!fs.existsSync(TOKEN_PATH)) return null;
  try { return JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8')); } catch { return null; }
}

function deleteToken() {
  try { if (fs.existsSync(TOKEN_PATH)) fs.unlinkSync(TOKEN_PATH); } catch {}
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      spawn('powershell.exe', ['-NoProfile', '-Command', `Start-Process '${url.replace(/'/g, "''")}'`], {
        detached: true,
        stdio: 'ignore'
      }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {}
}

function buildAuthUrl(cfg, { redirectUri, state, codeChallenge }) {
  const authParams = new URLSearchParams({
    client_id: cfg.client_id,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPES.join(' '),
    access_type: 'offline',
    include_granted_scopes: 'true',
    prompt: 'select_account consent',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256'
  });
  for (const reqKey of ['client_id', 'redirect_uri', 'response_type', 'scope', 'access_type']) {
    if (!authParams.get(reqKey)) {
      throw new Error(`Missing required OAuth parameter: ${reqKey}`);
    }
  }
  return `${cfg.auth_uri || 'https://accounts.google.com/o/oauth2/auth'}?${authParams.toString()}`;
}

async function exchangeCodeForToken(cfg, { code, codeVerifier, redirectUri }) {
  const body = new URLSearchParams({
    client_id: cfg.client_id,
    client_secret: cfg.client_secret,
    code,
    code_verifier: codeVerifier,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri
  });
  const res = await fetch(cfg.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth token exchange failed (${res.status}): ${data.error || 'unknown'} — ${data.error_description || ''}`);
  }
  data.obtained_at = Date.now();
  data.expires_at = Date.now() + ((data.expires_in || 3600) - 60) * 1000;
  return data;
}

async function refreshAccessToken(cfg, token) {
  if (!token.refresh_token) return null;
  const body = new URLSearchParams({
    client_id: cfg.client_id,
    client_secret: cfg.client_secret,
    refresh_token: token.refresh_token,
    grant_type: 'refresh_token'
  });
  const res = await fetch(cfg.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) return null;
  const merged = {
    ...token,
    ...data,
    refresh_token: data.refresh_token || token.refresh_token,
    obtained_at: Date.now(),
    expires_at: Date.now() + ((data.expires_in || 3600) - 60) * 1000
  };
  saveToken(merged);
  return merged;
}

function runOAuthLogin(cfg, opts) {
  return new Promise((resolve, reject) => {
    const state = base64Url(crypto.randomBytes(24));
    const codeVerifier = base64Url(crypto.randomBytes(32));
    const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());

    let finished = false;
    let timer = null;
    let authUrl = '';

    const srv = http.createServer(async (req, res) => {
      try {
        const ra = req.socket.remoteAddress || '';
        if (ra !== '127.0.0.1' && ra !== '::1' && ra !== '::ffff:127.0.0.1') {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Loopback only');
          return;
        }
        const port = srv.address().port;
        const u = new URL(req.url, `http://localhost:${port}`);
        if (u.pathname === '/' || u.pathname === '/start') {
          res.writeHead(302, { Location: authUrl, 'Cache-Control': 'no-store' });
          res.end();
          return;
        }
        if (u.pathname !== '/oauth2callback') {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }
        const err = u.searchParams.get('error');
        const code = u.searchParams.get('code');
        const gotState = u.searchParams.get('state');

        if (err) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`<h2>Authorization canceled: ${err}</h2><p>You can close this tab.</p>`);
          cleanup(new Error(`Google OAuth returned error: ${err}`));
          return;
        }
        if (!code || gotState !== state) {
          res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<h2>Invalid OAuth state or missing code.</h2>');
          cleanup(new Error('Invalid OAuth callback state or missing code.'));
          return;
        }

        const redirectUri = `http://localhost:${port}/oauth2callback`;
        const tok = await exchangeCodeForToken(cfg, { code, codeVerifier, redirectUri });
        saveToken(tok);

        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<!doctype html><html><body style="font-family:Arial,sans-serif;padding:32px;background:#f6f8fa;color:#14181f"><div style="max-width:520px;margin:auto;background:#fff;padding:24px;border-radius:12px;border:1px solid #d5dbe2;border-top:5px solid #1d6b3f"><h2 style="margin:0 0 10px;color:#1d6b3f">Da ket noi thanh cong!</h2><p>Ban co the dong tab nay va quay lai terminal de xem ket qua kiem tra kenh <b>Design Hub (@apcdesignhub)</b>.</p></div></body></html>');
        cleanup(null, tok);
      } catch (e) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('OAuth exchange error: ' + e.message);
        cleanup(e);
      }
    });

    function cleanup(err, tok) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      srv.close();
      if (err) reject(err);
      else resolve(tok);
    }

    srv.listen(opts.port, () => {
      const port = srv.address().port;
      const redirectUri = `http://localhost:${port}/oauth2callback`;
      authUrl = buildAuthUrl(cfg, { redirectUri, state, codeChallenge });
      const startUrl = `http://localhost:${port}/start`;
      console.log('\n=== YOUTUBE BRAND ACCOUNT OAUTH LOGIN ===');
      console.log(`1. Hay mo link ngan sau tren trinh duyet (tu chuyen huong du tham so sang Google)`);
      console.log(`   va chon DUNG kenh Brand Account: "Design Hub" (${opts.expectedHandle})`);
      console.log('   KHONG chon kenh ca nhan!\n');
      console.log(`   Link nhanh : ${startUrl}`);
      console.log(`   URL day du : ${authUrl}`);
      console.log(`\n2. Dang cho Google chuyen huong ve ${redirectUri} (toi da ${opts.timeoutSec}s)...`);
      if (opts.open) openBrowser(startUrl);

      timer = setTimeout(() => {
        cleanup(new Error(`OAuth login timed out after ${opts.timeoutSec}s.`));
      }, opts.timeoutSec * 1000);
    });

    srv.on('error', (err) => {
      if (err.code === 'EADDRINUSE' && opts.port !== 0) {
        srv.listen(0);
      } else {
        cleanup(err);
      }
    });
  });
}

async function getValidToken(cfg, opts) {
  if (opts.reauth) deleteToken();
  let tok = loadToken();
  if (tok && tok.expires_at && Date.now() < tok.expires_at) return tok;
  if (tok && tok.refresh_token) {
    const refreshed = await refreshAccessToken(cfg, tok);
    if (refreshed) return refreshed;
  }
  return runOAuthLogin(cfg, opts);
}

async function fetchMyChannel(accessToken) {
  const url = 'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,status&mine=true';
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`YouTube channels.list failed (${res.status}): ${JSON.stringify(data.error || data)}`);
  }
  return (data.items && data.items[0]) || null;
}

function assertBrandAccount(channel, expectedHandle) {
  if (!channel) {
    deleteToken();
    throw new Error('Khong tim thay kenh YouTube nao cho tai khoan vua chon. Hay chay lai va chon dung Brand Account "Design Hub".');
  }
  const actualHandle = String(channel.snippet?.customUrl || '').trim().toLowerCase();
  const expected = expectedHandle.trim().toLowerCase();
  const normActual = actualHandle.startsWith('@') ? actualHandle : (actualHandle ? '@' + actualHandle : '');
  const normExpected = expected.startsWith('@') ? expected : '@' + expected;

  if (normActual !== normExpected) {
    /* Safety lock: delete token immediately so personal channel is NEVER cached or touched */
    deleteToken();
    throw new Error(
      `SAFETY LOCK TRIGGERED: Tai khoan vua chon la "${channel.snippet?.title}" (${normActual || 'khong co handle'}), KHONG PHAI ${normExpected}!\n` +
      `Da tu dong xoa token va huy thao tac de khong tac dong den kenh ca nhan.\n` +
      `Hay chay lai lenh va chon DUNG Brand Account "Design Hub" (${normExpected}) o man hinh chon tai khoan Google.`
    );
  }
}

function getDraftMetadata(slug) {
  let title = 'APC Design Hub — Tra nhanh quy chuẩn xây dựng Việt Nam #Shorts';
  let description = 'Hướng dẫn trực quan trên kênh Design Hub (@apcdesignhub).\n\nhttps://hub.apcproject.com/?lang=vi&utm_source=youtube_shorts&utm_medium=short_video&utm_campaign=apc_hub_showcase';
  let tags = ['DesignHub', 'APCExplorers', 'QuyChuanXayDung', 'QCVN', 'Shorts'];

  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const m = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      const page = (m.pages || []).find((p) => p.slug === slug);
      if (page) {
        const rawT = String(page.social.title.vi || '').trim();
        if (rawT.length <= 89) {
          title = rawT;
        } else {
          const cut = rawT.slice(0, 88);
          const sp = cut.lastIndexOf(' ');
          title = sp > 40 ? cut.slice(0, sp) : cut;
        }
        description = page.social.description.vi;
        tags = (page.social.hashtags || []).map((t) => t.replace(/^#/, '')).slice(0, 12);
      }
    } catch {}
  }
  return { title, description, tags };
}

async function uploadPrivateDraft(accessToken, filePath, slug, publishAt, metaFile) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Khong tim thay file video: ${filePath}`);
  }
  const videoBytes = fs.readFileSync(filePath);
  /* --meta=file.json {title, description, tags}: own text for an extra clip of a page */
  const meta = metaFile ? JSON.parse(fs.readFileSync(metaFile, 'utf8')) : getDraftMetadata(slug);

  const statusObj = {
    privacyStatus: 'private',
    selfDeclaredMadeForKids: false
  };
  if (publishAt) statusObj.publishAt = publishAt;

  /* Resumable upload protocol (YouTube Data API v3) — private or scheduled (private + publishAt) */
  const initRes = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(videoBytes.length),
      'X-Upload-Content-Type': 'video/mp4'
    },
    body: JSON.stringify({
      snippet: {
        title: meta.title,
        description: meta.description,
        tags: meta.tags,
        categoryId: '27', /* Education */
        defaultLanguage: 'vi'
      },
      status: statusObj
    })
  });

  if (!initRes.ok) {
    const errText = await initRes.text();
    throw new Error(`Upload init failed (${initRes.status}): ${errText}`);
  }
  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) throw new Error('YouTube did not return resumable upload Location header.');

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': String(videoBytes.length)
    },
    body: videoBytes
  });
  const uploaded = await putRes.json();
  if (!putRes.ok || !uploaded.id) {
    throw new Error(`Video upload failed (${putRes.status}): ${JSON.stringify(uploaded)}`);
  }
  return uploaded;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('Usage: node tools/youtube-connect.js [--check | --upload-draft] [--open] [--reauth] [--file=path] [--slug=hub]');
    return;
  }

  const cfg = loadCredentials();
  const tok = await getValidToken(cfg, opts);
  const channel = await fetchMyChannel(tok.access_token);
  assertBrandAccount(channel, opts.expectedHandle);

  console.log('\n=== KET NOI KENH THANH CONG (VERIFIED BRAND ACCOUNT) ===');
  console.log(`  Ten kenh    : ${channel.snippet.title}`);
  console.log(`  Handle      : ${channel.snippet.customUrl}`);
  console.log(`  Channel ID  : ${channel.id}`);
  console.log(`  Subscribers : ${channel.statistics?.subscriberCount ?? 'hidden'}`);
  console.log(`  Videos      : ${channel.statistics?.videoCount ?? 0}`);
  console.log(`  Views       : ${channel.statistics?.viewCount ?? 0}`);
  console.log(`  Token saved : .secrets/youtube-token.json (gitignored)`);

  if (opts.mode === 'upload-draft') {
    const modeLabel = opts.publishAt ? `SCHEDULED (${opts.publishAt})` : 'PRIVATE / Rieng tu';
    console.log(`\nDang tai len video (${modeLabel}): ${path.relative(ROOT, opts.file)} ...`);
    const uploaded = await uploadPrivateDraft(tok.access_token, opts.file, opts.slug, opts.publishAt, opts.meta);
    if (opts.jsonOut) {
      console.log('JSON_RESULT:' + JSON.stringify({
        slug: opts.slug,
        videoId: uploaded.id,
        status: opts.publishAt ? 'scheduled' : (uploaded.status?.privacyStatus || 'private'),
        publishAt: opts.publishAt || null,
        title: uploaded.snippet?.title || '',
        studioUrl: `https://studio.youtube.com/video/${uploaded.id}/edit`,
        watchUrl: `https://www.youtube.com/watch?v=${uploaded.id}`,
        file: path.relative(ROOT, opts.file).replace(/\\/g, '/')
      }));
    } else {
      console.log(`\n=== DANG VIDEO THANH CONG (${opts.publishAt ? 'SCHEDULED' : 'PRIVATE'}) ===`);
      console.log(`  Video ID    : ${uploaded.id}`);
      console.log(`  Che do      : ${opts.publishAt ? 'scheduled' : uploaded.status?.privacyStatus}`);
      if (opts.publishAt) console.log(`  Publish At  : ${opts.publishAt}`);
      console.log(`  Tieu de     : ${uploaded.snippet?.title}`);
      console.log(`  Studio URL  : https://studio.youtube.com/video/${uploaded.id}/edit`);
    }
  }
}

main().catch((err) => {
  console.error('\n[youtube-connect ERROR]', err.message);
  process.exit(1);
});
