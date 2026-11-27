'use strict';

const copy = {
  title: ["Кадр — смотрим вместе", "Кадр — Veamos juntos"],
  invite: ["Копировать приглашение", "Copiar invitación"],
  siteLanguage: ["Язык сайта", "Idioma del sitio"],
  eyebrow: ["СМОТРИМ ВМЕСТЕ", "VEAMOS JUNTOS"],
  heading: ["Видеокомната", "Sala de video"],
  intro: ["Включайте видео, приглашайте друзей и общайтесь на своём языке.", "Pon un video, invita a tus amigos y conversa en tu idioma."],
  watch: ["Совместный просмотр", "Ver videos juntos"],
  coverTitle: ["Что посмотрим?", "¿Qué vemos?"],
  coverText: ["Откройте видео по ссылке или запустите пример.", "Abre un video con un enlace o prueba el ejemplo."],
  sample: ["Смотреть пример", "Ver ejemplo"],
  resume: ["Подключиться к воспроизведению", "Unirse a la reproducción"],
  videoLink: ["Ссылка на видео", "Enlace del video"],
  urlPlaceholder: ["Ссылка на YouTube или видеофайл", "Enlace de YouTube o de un archivo de video"],
  open: ["Открыть", "Abrir"],
  videoHint: ["YouTube, Shorts или прямая HTTPS-ссылка на видеофайл", "YouTube, Shorts o un enlace HTTPS directo a un archivo de video"],
  chat: ["Чат комнаты", "Chat de la sala"],
  connecting: ["Подключение…", "Conectando…"],
  name: ["Ваше имя", "Tu nombre"],
  translate: ["Автоперевод", "Traducción automática"],
  guest: ["Гость", "Invitado"],
  off: ["Выключен", "Desactivada"],
  messages: ["Сообщения", "Mensajes"],
  empty: ["Здесь появятся сообщения комнаты.", "Aquí aparecerán los mensajes de la sala."],
  message: ["Сообщение", "Mensaje"],
  messagePlaceholder: ["Написать сообщение…", "Escribe un mensaje…"],
  send: ["Отправить", "Enviar"],
  translationNote: ["Для перевода текст сообщения передаётся Google Translate.", "Para traducir los mensajes, se envía su texto a Google Translate."],
  participants: ["В комнате: ", "En la sala: "],
  offline: ["Нет подключения", "Sin conexión"],
  copied: ["Ссылка скопирована. Оставьте вкладку открытой, пока идёт просмотр.", "Enlace copiado. Mantén esta pestaña abierta mientras vean el video."],
  roomLink: ["Ссылка на комнату", "Enlace de la sala"],
  original: ["Оригинал", "Original"],
  translationError: ["Перевод недоступен", "Traducción no disponible"],
  httpsRequired: ["Введите HTTPS-ссылку на видео.", "Introduce un enlace HTTPS a un video."],
  youtubeLink: ["Вставьте ссылку на отдельный ролик YouTube.", "Pega el enlace a un video de YouTube."],
  youtubeTitle: ["Видео YouTube", "Video de YouTube"],
  youtubePlaybackError: ["YouTube не смог воспроизвести ролик. Попробуйте другой: у некоторых видео встраивание отключено.", "YouTube no pudo reproducir el video. Prueba otro, ya que algunos videos no se pueden insertar."],
  youtubeLoadError: ["Синхронизация YouTube недоступна. Попробуйте запустить ролик в плеере.", "La sincronización de YouTube no está disponible. Intenta reproducir el video en el reproductor."],
  youtubeReferrerError: ["YouTube не получил адрес сайта. Откройте комнату напрямую в браузере.", "YouTube no recibió la dirección del sitio. Abre la sala directamente en el navegador."],
  youtubeExternal: ["Открыть на YouTube", "Abrir en YouTube"],
  sync: ["Ваши действия синхронизируются с комнатой", "La reproducción se sincroniza con la sala"],
  host: ["Вы организатор комнаты.", "Eres quien organiza la sala."],
  waitingTitle: ["Ждём видео", "Esperando el video"],
  waitingText: ["Организатор выберет, что посмотреть.", "La persona que organiza la sala elegirá qué ver."],
  videoError: ["Видео не загрузилось. Вставьте ссылку на YouTube или прямую HTTPS-ссылку на видеофайл.", "No se cargó el video. Pega un enlace de YouTube o un enlace HTTPS directo a un archivo de video."],
  connectionError: ["Не удалось подключиться к комнате. Проверьте ссылку и обновите страницу.", "No pudimos conectarte a la sala. Comprueba el enlace y recarga la página."],
  reconnectingRoom: ["Связь прервалась. Переподключаемся к комнате…", "Se perdió la conexión. Volviendo a conectar con la sala…"],
  unavailable: ["Комната недоступна. Попросите организатора открыть её и обновите страницу.", "La sala no está disponible. Pide a quien la organiza que la abra y recarga la página."],
  joined: ["Вы подключились к комнате.", "Te has unido a la sala."],
  full: ["В комнате больше нет свободных мест.", "La sala está llena."],
  disconnected: ["Связь с организатором прервалась. Обновите страницу для подключения.", "Se perdió la conexión con la sala. Recarga la página para volver a conectarte."],
  retry: ["Подключиться снова", "Volver a conectar"],
  connectingRoom: ["Подключаемся к организатору…", "Conectando con la persona que organiza la sala…"],
  networkError: ["Не удалось установить связь между браузерами. Проверьте, что вкладка организатора открыта, и попробуйте снова.", "No se pudo establecer la conexión entre navegadores. Comprueba que la pestaña de quien organiza la sala esté abierta e inténtalo de nuevo."],
  roomError: ["Не удалось открыть комнату. Проверьте ссылку и обновите страницу.", "No pudimos abrir la sala. Comprueba el enlace y recarga la página."],
};
const localeButtons = document.querySelectorAll('[data-locale]');
const savedLocale = localStorage.getItem('kadr-locale');
const browserLocale = navigator.language.split('-')[0];
let locale = savedLocale === 'es' || savedLocale === 'ru' ? savedLocale : browserLocale === 'es' ? 'es' : 'ru';

function t(key) {
  return copy[key][locale === 'es' ? 1 : 0];
}

function renderLocale() {
  document.documentElement.lang = locale;
  for (const attribute of ['text', 'aria-label', 'placeholder', 'title']) {
    document.querySelectorAll('[data-' + attribute + ']').forEach(element => {
      const value = t(element.getAttribute('data-' + attribute));
      if (attribute === 'text') element.textContent = value;
      else element.setAttribute(attribute, value);
    });
  }
  localeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.locale === locale)));
  if (!ui.presence.matches('[data-text]')) updatePresence();
}

localeButtons.forEach(button => button.addEventListener('click', () => {
  locale = button.dataset.locale;
  localStorage.setItem('kadr-locale', locale);
  if (savedTranslationLanguage() === null && ui.language.value !== locale) {
    ui.language.value = locale;
    renderHistory();
  }
  renderLocale();
}));

const ui = Object.fromEntries([
  'invite', 'retry', 'presence', 'live', 'status', 'source', 'url', 'video', 'cover',
  'sample', 'resume', 'youtube', 'youtube-link', 'youtube-status', 'name', 'language', 'messages', 'empty', 'composer',
  'message', 'send', 'video-note',
].map(id => [id, document.getElementById(id)]));

const locationRoom = new URL(location.href).searchParams.get('room');
const isHost = !locationRoom;
const roomId = locationRoom || 'kadr-' + crypto.randomUUID();
const roomEndpoint = 'https://oikuyhdgcobuuesbuygl.supabase.co/functions/v1/kadr-room';
const memberId = crypto.randomUUID();
const ownerToken = isHost ? crypto.randomUUID() : null;
const history = [];
const maxHistory = 80;
let requestQueue = Promise.resolve();
let createdRoom = false;
let syncingVideo = false;
let pendingVideo;
let roomStatusKey;
let sendingMessage = false;
let pollingRoom = false;
let ready = false;
let youtubePlayer;
let youtubeReady = false;
let youtubePlaying = false;
let youtubeApi;
let sourceRevision = 0;
let videoState = { url: '', time: 0, paused: true };
let presenceCount = 1;

function status(key) {
  ui.status.dataset.text = key;
  ui.status.textContent = t(key);
}

function setVideoNote(key) {
  ui['video-note'].dataset.text = key;
  ui['video-note'].textContent = t(key);
}

function updatePresence() {
  delete ui.presence.dataset.text;
  ui.presence.textContent = ready ? t('participants') + presenceCount : t('offline');
  ui.live.classList.toggle('on', ready);
  ui.invite.disabled = !ready;
  ui.message.disabled = !ready;
  ui.send.disabled = !ready || sendingMessage;
}

function shareLink() {
  const url = new URL(location.href);
  url.searchParams.set('room', roomId);
  return url.href;
}

ui.invite.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(shareLink());
    status('copied');
  } catch {
    window.prompt(t('roomLink'), shareLink());
  }
});

ui.name.value = localStorage.getItem('kadr-name') || '';
const savedTranslationLanguage = () => localStorage.getItem('kadr-language');
ui.language.value = savedTranslationLanguage() ?? locale;
ui.name.addEventListener('change', () => localStorage.setItem('kadr-name', ui.name.value));
ui.language.addEventListener('change', () => {
  localStorage.setItem('kadr-language', ui.language.value);
  renderHistory();
});

function renderHistory() {
  ui.messages.querySelectorAll('.entry').forEach(entry => entry.remove());
  history.forEach(renderMessage);
}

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
    label.dataset.text = 'original';
    label.textContent = t('original');
    original.append(label, document.createTextNode(message.body));
    entry.append(original);
  }).catch(() => {
    const note = document.createElement('small');
    note.dataset.text = 'translationError';
    note.textContent = t('translationError');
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

function showRoomState(key) {
  if (roomStatusKey !== key) {
    roomStatusKey = key;
    status(key);
  }
}

function roomRequest(action, payload) {
  const request = requestQueue.then(async () => {
    const response = await fetch(roomEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room: roomId.slice(5), member: memberId, owner: ownerToken, action, payload }),
      signal: AbortSignal.timeout(8000),
    });
    const snapshot = await response.json();
    if (snapshot.error === 'unavailable' || snapshot.error === 'full') throw new Error(snapshot.error);
    if (!response.ok || snapshot.error) throw new Error('connectionError');
    applyRoomSnapshot(snapshot);
  });
  requestQueue = request.catch(() => {});
  return request;
}

function applyRoomSnapshot(snapshot) {
  ready = true;
  presenceCount = snapshot.count;
  ui.retry.hidden = true;
  updatePresence();
  showRoomState(isHost ? 'host' : 'joined');

  const knownMessages = new Set(history.map(message => message.id));
  for (const message of snapshot.history) {
    if (!knownMessages.has(message.id)) addMessage(message);
  }

  if (!isHost && snapshot.video) {
    const { time, paused, updatedAt } = snapshot.video;
    receiveVideo({
      ...snapshot.video,
      time: time + (paused ? 0 : Math.max(0, snapshot.now - updatedAt) / 1000),
    });
  }
}

function reportRoomError(error) {
  ready = false;
  updatePresence();
  ui.retry.hidden = false;
  showRoomState(error.message === 'unavailable' || error.message === 'full' ? error.message : 'connectionError');
}

async function pollRoom() {
  if (pollingRoom) return;
  pollingRoom = true;
  try {
    await roomRequest(isHost && !createdRoom ? 'create' : 'read');
    createdRoom = true;
    if (pendingVideo) syncVideo();
  } catch (error) {
    reportRoomError(error);
  } finally {
    pollingRoom = false;
  }
}

ui.composer.addEventListener('submit', async event => {
  event.preventDefault();
  const original = ui.message.value;
  const body = original.trim();
  if (!ready || sendingMessage || !body) return;
  sendingMessage = true;
  updatePresence();
  try {
    await roomRequest('chat', { id: crypto.randomUUID(), name: ui.name.value.trim() || t('guest'), body });
    if (ui.message.value === original) ui.message.value = '';
  } catch (error) {
    reportRoomError(error);
  } finally {
    sendingMessage = false;
    updatePresence();
  }
});

function parseVideoSource(value) {
  const youtubeHost = /^(?:(?:www|m|music)\.)?(?:youtu\.be|youtube(?:-nocookie)?\.com)\//i;
  const url = new URL(youtubeHost.test(value) ? 'https://' + value : value);
  if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 2048) {
    throw new Error('httpsRequired');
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
    throw new Error('youtubeLink');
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

async function syncVideo() {
  if (!isHost || !videoState.url) return;
  const sampled = { state: getVideoState(), at: performance.now() };
  pendingVideo = sampled;
  if (syncingVideo || !createdRoom) return;

  syncingVideo = true;
  try {
    while (pendingVideo) {
      const { state, at } = pendingVideo;
      pendingVideo = undefined;
      if (!state.paused) state.time += (performance.now() - at) / 1000;
      await roomRequest('video', state);
    }
  } catch (error) {
    reportRoomError(error);
  } finally {
    syncingVideo = false;
  }
}

function setYouTubeStatus(key) {
  const element = ui['youtube-status'];
  element.hidden = !key;
  element.textContent = key ? t(key) : '';
  if (key) element.dataset.text = key;
  else delete element.dataset.text;
}

async function loadYouTube(id, revision) {
  const frame = document.createElement('iframe');
  const embed = new URL('https://www.youtube-nocookie.com/embed/' + id);
  embed.search = new URLSearchParams({
    enablejsapi: '1',
    origin: location.origin,
    playsinline: '1',
    hl: locale,
    rel: '0',
  });
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  frame.dataset.title = 'youtubeTitle';
  frame.title = t('youtubeTitle');
  frame.src = embed.href;
  ui.youtube.replaceChildren(frame);

  function syncUnavailable() {
    if (revision === sourceRevision) setYouTubeStatus('youtubeLoadError');
  }

  let readyTimeout;
  try {
    const YT = await loadYouTubeApi();
    if (revision !== sourceRevision) return;
    readyTimeout = setTimeout(syncUnavailable, 12000);
    youtubePlayer = new YT.Player(frame, {
      events: {
        onReady() {
          clearTimeout(readyTimeout);
          if (revision !== sourceRevision) return;
          youtubeReady = true;
          setYouTubeStatus();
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
        onError(event) {
          clearTimeout(readyTimeout);
          if (revision !== sourceRevision) return;
          youtubeReady = false;
          youtubePlaying = false;
          ui.resume.hidden = true;
          setYouTubeStatus(event.data === 153 ? 'youtubeReferrerError' : 'youtubePlaybackError');
          if (isHost) syncVideo();
        },
      },
    });
  } catch {
    clearTimeout(readyTimeout);
    syncUnavailable();
  }
}

function setSource() {
  const revision = ++sourceRevision;
  youtubeReady = false;
  youtubePlaying = false;
  youtubePlayer?.destroy();
  youtubePlayer = undefined;
  ui.youtube.replaceChildren();
  setYouTubeStatus();
  ui.video.removeAttribute('src');
  ui.video.load();
  ui.cover.hidden = true;
  ui.resume.hidden = true;
  ui.video.hidden = Boolean(videoState.youtubeId);
  ui.youtube.hidden = !videoState.youtubeId;
  setVideoNote('sync');

  ui['youtube-link'].hidden = !videoState.youtubeId;
  if (videoState.youtubeId) {
    ui['youtube-link'].href = videoState.url;
    loadYouTube(videoState.youtubeId, revision);
  } else {
    ui.video.src = videoState.url;
  }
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
  if (videoState.paused || (Number.isFinite(duration) && duration > 0 && targetTime >= duration)) {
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
    setVideoNote(error instanceof TypeError ? 'httpsRequired' : error.message);
    return;
  }
  status('host');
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
  setInterval(syncVideo, 7500);
} else {
  ui.video.controls = false;
  ui.source.hidden = true;
  ui.sample.hidden = true;
  ui.cover.querySelector('h2').dataset.text = 'waitingTitle';
  ui.cover.querySelector('p').dataset.text = 'waitingText';
  ui.video.addEventListener('loadedmetadata', applyRemotePlayback);
  ui.resume.addEventListener('click', playRemote);
}

setVideoNote('videoHint');
renderLocale();

ui.video.addEventListener('error', () => {
  status('videoError');
});

if (/^kadr-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(roomId)) {
  showRoomState('connectingRoom');
  pollRoom();
  async function pollNext() {
    await pollRoom();
    setTimeout(pollNext, document.hidden ? 12000 : 3000);
  }
  setTimeout(pollNext, 3000);
  ui.retry.addEventListener('click', pollRoom);
  window.addEventListener('online', pollRoom);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) pollRoom();
    if (isHost) syncVideo();
  });
} else {
  updatePresence();
  status('roomError');
}
