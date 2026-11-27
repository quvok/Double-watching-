'use strict';

const ui = Object.fromEntries([
  'invite', 'presence', 'live', 'status', 'source', 'url', 'video', 'cover',
  'sample', 'resume', 'youtube', 'name', 'language', 'messages', 'empty', 'composer',
  'message', 'send', 'video-note',
].map(id => [id, document.getElementById(id)]));

const locationRoom = new URL(location.href).searchParams.get('room');
const isHost = !locationRoom;
const roomId = locationRoom || 'kadr-' + crypto.randomUUID();
const connections = new Set();
const history = [];
const maxHistory = 80;
let hostConnection;
let ready = false;
let youtubePlayer;
let youtubeReady = false;
let youtubePlaying = false;
let youtubeApi;
let sourceRevision = 0;
let videoState = { url: '', time: 0, paused: true };
let presenceCount = 1;

function status(message) {
  ui.status.textContent = message;
}

function updatePresence() {
  ui.presence.textContent = ready ? 'В комнате: ' + presenceCount : 'Нет подключения';
  ui.live.classList.toggle('on', ready);
  ui.invite.disabled = !ready;
  ui.message.disabled = !ready;
  ui.send.disabled = !ready;
}

function shareLink() {
  const url = new URL(location.href);
  url.searchParams.set('room', roomId);
  return url.href;
}

ui.invite.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareLink());
    status('Ссылка скопирована. Оставьте вкладку открытой, пока идёт просмотр.');
  } catch {
    window.prompt('Ссылка на комнату', shareLink());
  }
});

ui.name.value = localStorage.getItem('kadr-name') || '';
ui.language.value = localStorage.getItem('kadr-language') ?? 'ru';
ui.name.addEventListener('change', () => localStorage.setItem('kadr-name', ui.name.value));
ui.language.addEventListener('change', () => {
  localStorage.setItem('kadr-language', ui.language.value);
  ui.messages.querySelectorAll('.entry').forEach(entry => entry.remove());
  history.forEach(renderMessage);
});

const translations = new Map();

async function translate(body, language) {
  const key = language + ':' + body;
  if (translations.has(key)) return translations.get(key);
  const parameters = new URLSearchParams({ client: 'gtx', sl: 'auto', tl: language, dt: 't', q: body });
  const response = await fetch('https://translate.googleapis.com/translate_a/single?' + parameters, {
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error('Translation unavailable');
  const result = await response.json();
  const translated = result[0].map(segment => segment[0] || '').join('');
  if (!translated) throw new Error('Empty translation');
  if (translations.size >= 160) translations.delete(translations.keys().next().value);
  const value = result[2] === language ? body : translated;
  translations.set(key, value);
  return value;
}

function renderMessage(message) {
  ui.empty.hidden = true;
  const entry = document.createElement('article');
  entry.className = 'entry';
  const author = document.createElement('strong');
  author.textContent = message.name;
  const body = document.createElement('p');
  body.textContent = message.body;
  entry.append(author, body);
  ui.messages.append(entry);
  ui.messages.scrollTop = ui.messages.scrollHeight;
  const language = ui.language.value;
  if (!language) return;
  translate(message.body, language).then(translated => {
    if (translated === message.body) return;
    body.textContent = translated;
    const original = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = 'Оригинал';
    original.append(label, document.createTextNode(message.body));
    entry.append(original);
  }).catch(() => {
    const note = document.createElement('small');
    note.textContent = 'Перевод недоступен';
    entry.append(note);
  });
}

function addMessage(message) {
  history.push(message);
  if (history.length > maxHistory) {
    history.shift();
    ui.messages.querySelector('.entry')?.remove();
  }
  renderMessage(message);
}

function broadcast(data) {
  connections.forEach(connection => {
    if (connection.open) connection.send(data);
  });
}

function acceptMessage(data) {
  if (typeof data.body !== 'string' || typeof data.name !== 'string') return;
  const body = data.body.trim().slice(0, 500);
  if (!body) return;
  const message = { type: 'chat', name: data.name.trim().slice(0, 32) || 'Гость', body };
  addMessage(message);
  broadcast(message);
}

ui.composer.addEventListener('submit', event => {
  event.preventDefault();
  const body = ui.message.value.trim();
  if (!ready || !body) return;
  const message = { type: 'chat', name: ui.name.value.trim() || 'Гость', body };
  if (isHost) acceptMessage(message);
  else if (hostConnection?.open) hostConnection.send(message);
  else return;
  ui.message.value = '';
});

function parseVideoSource(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Введите HTTPS-ссылку на видео.');
  }

  const host = url.hostname.replace(/^(www|m|music)\./, '');
  const [, first, second] = url.pathname.split('/');
  let id;
  if (host === 'youtu.be') {
    id = first;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = first === 'watch' ? url.searchParams.get('v') :
      ['shorts', 'live', 'embed', 'v'].includes(first) ? second : null;
  } else {
    return { url: url.href };
  }

  if (!/^[A-Za-z0-9_-]{11}$/.test(id || '')) {
    throw new Error('Вставьте ссылку на отдельный ролик YouTube.');
  }
  return { url: 'https://www.youtube.com/watch?v=' + id, youtubeId: id };
}

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApi) return youtubeApi;

  youtubeApi = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timeout = setTimeout(fail, 12000);
    function fail() {
      clearTimeout(timeout);
      script.remove();
      youtubeApi = undefined;
      reject(new Error('YouTube API unavailable'));
    }
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      resolve(window.YT);
    };
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = fail;
    document.head.append(script);
  });
  return youtubeApi;
}

function getVideoState() {
  if (videoState.youtubeId) {
    return {
      url: videoState.url,
      time: youtubeReady ? youtubePlayer.getCurrentTime() || 0 : 0,
      paused: !youtubePlaying,
    };
  }
  return { url: videoState.url, time: ui.video.currentTime || 0, paused: ui.video.paused || ui.video.ended };
}

function syncVideo() {
  if (videoState.url) broadcast({ type: 'video', ...getVideoState() });
}

async function loadYouTube(id, revision) {
  try {
    const YT = await loadYouTubeApi();
    if (revision !== sourceRevision) return;
    const mount = document.createElement('div');
    ui.youtube.replaceChildren(mount);
    youtubePlayer = new YT.Player(mount, {
      videoId: id,
      playerVars: { origin: location.origin, playsinline: 1, controls: Number(isHost), disablekb: Number(!isHost) },
      events: {
        onReady(event) {
          if (revision !== sourceRevision) return;
          event.target.getIframe().title = 'Видео YouTube';
          youtubeReady = true;
          if (isHost) syncVideo();
          else applyRemotePlayback();
        },
        onStateChange(event) {
          if (revision !== sourceRevision) return;
          if (event.data !== YT.PlayerState.BUFFERING) {
            youtubePlaying = event.data === YT.PlayerState.PLAYING;
          }
          if (youtubePlaying) ui.resume.hidden = true;
          if (isHost) syncVideo();
        },
        onAutoplayBlocked() {
          if (revision === sourceRevision && !isHost && !videoState.paused) ui.resume.hidden = false;
        },
        onError() {
          if (revision !== sourceRevision) return;
          youtubeReady = false;
          youtubePlaying = false;
          ui.resume.hidden = true;
          status('YouTube не смог воспроизвести ролик. Попробуйте другой: у некоторых видео встраивание отключено.');
          if (isHost) syncVideo();
        },
      },
    });
  } catch {
    if (revision === sourceRevision) status('Плеер YouTube не загрузился. Попробуйте открыть ссылку ещё раз.');
  }
}

function setSource() {
  const revision = ++sourceRevision;
  youtubeReady = false;
  youtubePlaying = false;
  youtubePlayer?.destroy();
  youtubePlayer = undefined;
  ui.video.removeAttribute('src');
  ui.video.load();
  ui.cover.hidden = true;
  ui.resume.hidden = true;
  ui.video.hidden = Boolean(videoState.youtubeId);
  ui.youtube.hidden = !videoState.youtubeId;
  ui['video-note'].textContent = 'Ваши действия синхронизируются с комнатой';

  if (videoState.youtubeId) loadYouTube(videoState.youtubeId, revision);
  else ui.video.src = videoState.url;
}

function pausePlayback() {
  if (videoState.youtubeId) {
    if (youtubeReady) youtubePlayer.pauseVideo();
  } else {
    ui.video.pause();
  }
}

function playRemote() {
  if (videoState.paused) return;
  if (videoState.youtubeId) {
    if (youtubeReady) youtubePlayer.playVideo();
  } else {
    const revision = sourceRevision;
    ui.video.play().then(() => {
      if (revision === sourceRevision) ui.resume.hidden = true;
    }).catch(() => {
      if (revision === sourceRevision) ui.resume.hidden = videoState.paused;
    });
  }
}

function applyRemotePlayback() {
  const isYouTube = Boolean(videoState.youtubeId);
  if (isYouTube ? !youtubeReady : ui.video.readyState < 1) return;

  const duration = isYouTube ? youtubePlayer.getDuration() : ui.video.duration;
  const time = isYouTube ? youtubePlayer.getCurrentTime() || 0 : ui.video.currentTime;
  const targetTime = duration > 0 ? Math.min(duration, videoState.time) : videoState.time;
  if (Math.abs(time - targetTime) > (videoState.paused ? 0.15 : 1.2)) {
    if (isYouTube) youtubePlayer.seekTo(targetTime, true);
    else ui.video.currentTime = targetTime;
  }
  if (videoState.paused) {
    if (isYouTube || !ui.video.paused) pausePlayback();
    ui.resume.hidden = true;
  } else if (isYouTube ? !youtubePlaying : ui.video.paused) {
    playRemote();
  }
}

function receiveVideo(data) {
  if (typeof data?.url !== 'string' || !Number.isFinite(data.time) || typeof data.paused !== 'boolean') return;
  let source;
  try {
    source = parseVideoSource(data.url);
  } catch {
    return;
  }
  const changed = source.url !== videoState.url;
  videoState = { ...source, time: Math.max(0, data.time), paused: data.paused };
  if (changed) setSource();
  else applyRemotePlayback();
}

function openVideo(value) {
  let source;
  try {
    source = parseVideoSource(value);
  } catch (error) {
    ui['video-note'].textContent = error instanceof TypeError ? 'Введите HTTPS-ссылку на видео.' : error.message;
    return;
  }
  status('Вы организатор комнаты.');
  videoState = { ...source, time: 0, paused: true };
  setSource();
  syncVideo();
}

if (isHost) {
  ui.source.addEventListener('submit', event => {
    event.preventDefault();
    openVideo(ui.url.value.trim());
  });
  ui.sample.addEventListener('click', () => {
    openVideo('https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4');
    ui.video.play().catch(() => {});
  });
  ['play', 'pause', 'seeked', 'ended'].forEach(event => ui.video.addEventListener(event, syncVideo));
  setInterval(syncVideo, 1800);
} else {
  ui.video.controls = false;
  ui.source.hidden = true;
  ui.sample.hidden = true;
  ui.cover.querySelector('h2').textContent = 'Ждём видео';
  ui.cover.querySelector('p').textContent = 'Организатор выберет, что посмотреть.';
  ui.video.addEventListener('loadedmetadata', applyRemotePlayback);
  ui.resume.addEventListener('click', playRemote);
}

ui.video.addEventListener('error', () => {
  status('Видео не загрузилось. Вставьте ссылку на YouTube или прямую HTTPS-ссылку на видеофайл.');
});

function updateHostPresence() {
  presenceCount = connections.size + 1;
  updatePresence();
  broadcast({ type: 'presence', count: presenceCount });
}

if (window.Peer && (isHost || /^kadr-[a-f0-9-]{36}$/.test(roomId))) {
  const peer = isHost ? new Peer(roomId) : new Peer();
  peer.on('error', () => {
    if (!ready) {
      updatePresence();
      status('Не удалось подключиться к комнате. Проверьте ссылку и обновите страницу.');
    }
  });
  if (isHost) {
    peer.on('open', () => {
      ready = true;
      updateHostPresence();
      status('Вы организатор комнаты.');
    });
    peer.on('disconnected', () => {
      status('Сервис приглашений переподключается…');
      setTimeout(() => { if (peer.disconnected && !peer.destroyed) peer.reconnect(); }, 3000);
    });
    peer.on('connection', connection => {
      connection.on('open', () => {
        if (connections.size >= 12) {
          connection.send({ type: 'full' });
          setTimeout(() => connection.close(), 300);
          return;
        }
        connections.add(connection);
        connection.send({ type: 'welcome', history, video: getVideoState() });
        updateHostPresence();
      });
      connection.on('data', data => {
        if (connections.has(connection) && data?.type === 'chat') acceptMessage(data);
      });
      const remove = () => {
        if (connections.delete(connection)) updateHostPresence();
      };
      connection.on('close', remove);
      connection.on('error', remove);
    });
  } else {
    peer.on('open', () => {
      hostConnection = peer.connect(roomId, { reliable: true });
      const timeout = setTimeout(() => {
        if (!ready) status('Комната недоступна. Попросите организатора открыть её и обновите страницу.');
      }, 12000);
      hostConnection.on('data', data => {
        if (data?.type === 'welcome') {
          clearTimeout(timeout);
          ready = true;
          updatePresence();
          status('Вы подключились к комнате.');
          data.history.forEach(addMessage);
          receiveVideo(data.video);
        }
        if (data?.type === 'chat') addMessage(data);
        if (data?.type === 'video') receiveVideo(data);
        if (data?.type === 'presence') {
          presenceCount = data.count;
          updatePresence();
        }
        if (data?.type === 'full') {
          clearTimeout(timeout);
          status('В комнате больше нет свободных мест.');
        }
      });
      const disconnect = () => {
        clearTimeout(timeout);
        if (ready) status('Связь с организатором прервалась. Обновите страницу для подключения.');
        ready = false;
        videoState.paused = true;
        ui.resume.hidden = true;
        pausePlayback();
        updatePresence();
      };
      hostConnection.on('close', disconnect);
      hostConnection.on('error', disconnect);
    });
  }
} else {
  updatePresence();
  status('Не удалось открыть комнату. Проверьте ссылку и обновите страницу.');
}
