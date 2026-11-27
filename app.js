'use strict';

const ui = Object.fromEntries([
  'invite', 'presence', 'live', 'status', 'source', 'url', 'video', 'cover',
  'sample', 'resume', 'name', 'language', 'messages', 'empty', 'composer',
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
let remotePlaying = false;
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

function getVideoState() {
  return { url: videoState.url, time: ui.video.currentTime, paused: ui.video.paused || ui.video.ended };
}

function syncVideo() {
  if (videoState.url) broadcast({ type: 'video', ...getVideoState() });
}

function setSource(url) {
  ui.cover.hidden = true;
  ui.video.hidden = false;
  ui.video.src = url;
  ui['video-note'].textContent = isHost ? 'Ваши действия синхронизируются с комнатой' : 'Воспроизведением управляет организатор';
}

function applyRemotePlayback() {
  if (!Number.isFinite(ui.video.duration) || ui.video.readyState < 1) return;
  const targetTime = Math.min(ui.video.duration, videoState.time);
  if (Math.abs(ui.video.currentTime - targetTime) > (videoState.paused ? 0.15 : 1.2)) {
    ui.video.currentTime = targetTime;
  }
  if (videoState.paused) {
    ui.video.pause();
    ui.resume.hidden = true;
  } else if (ui.video.paused) {
    ui.video.play().then(() => {
      ui.resume.hidden = true;
    }).catch(() => {
      ui.resume.hidden = !remotePlaying;
    });
  }
}

function receiveVideo(data) {
  if (typeof data.url !== 'string' || !data.url.startsWith('https://') || !Number.isFinite(data.time)) return;
  const changed = data.url !== videoState.url;
  videoState = { ...data, time: Math.max(0, data.time) };
  remotePlaying = !data.paused;
  if (changed) setSource(data.url);
  else applyRemotePlayback();
}

function openVideo(value) {
  let url;
  try {
    url = new URL(value);
    if (url.protocol !== 'https:') throw new Error('HTTPS required');
  } catch {
    ui['video-note'].textContent = 'Введите прямую HTTPS-ссылку на видео.';
    return;
  }
  videoState.url = url.href;
  setSource(url.href);
  syncVideo();
}

if (isHost) {
  ui.source.addEventListener('submit', event => {
    event.preventDefault();
    openVideo(ui.url.value);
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
  ui.resume.addEventListener('click', () => {
    if (remotePlaying) ui.video.play().then(() => { ui.resume.hidden = true; }).catch(() => {});
  });
}

ui.video.addEventListener('error', () => {
  status('Видео не загрузилось. Проверьте доступность файла и формат.');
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
        remotePlaying = false;
        ui.resume.hidden = true;
        ui.video.pause();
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
