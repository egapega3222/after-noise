/**
 * Optional site sound. Call attachPressSound on one visible button.
 * No storage preference, request, context, or sound on page load.
 */
export function attachPressSound(button) {
  if (!button?.ownerDocument) throw new TypeError('An audio opt-in button is required');
  const doc = button.ownerDocument;
  const win = doc.defaultView;
  const Ctx = win.AudioContext || win.webkitAudioContext;
  let ctx, playing, state = 'off', session = 0, announced = false, disposed = false;
  const clickActions = new Set(['case-open','menu-open','case-close','menu-close']);
  const clickWait = 180, turnQuiet = 260;
  let clickTimer, lastTurn = -Infinity, lastClick = -Infinity, tactile;
  const cancelClick = () => {
    if (clickTimer === undefined) return;
    win.clearTimeout(clickTimer);
    clickTimer = undefined;
  };
  const cache = new Map();
  const request = new AbortController();
  const names = new Map([
    ['turn',new URL('./folio-turn.mp3', import.meta.url)],
    ['mark',new URL('./pressmark.mp3', import.meta.url)],
    ['click',new URL('./tactile-click.mp3', import.meta.url)]
  ]);
  if (!Ctx) button.disabled = true;

  function set(next) {
    state = next;
    button.dataset.soundState = next;
    button.setAttribute('aria-pressed', next !== 'off' ? 'true' : 'false');
    button.setAttribute('aria-label', next === 'off' ? 'Включить звуки газеты' : 'Выключить звуки газеты');
  }
  function stop() {
    if (!playing) return;
    const {gain, source} = playing;
    playing = null;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, .003);
    try { source.stop(now + .014); } catch { /* Playback already ended. */ }
  }
  function play(buffer, {rate = 1, pan = 0} = {}) {
    if (!ctx || ctx.state !== 'running' || state !== 'on' || doc.hidden) return false;
    stop();
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    let balance;
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(gain);
    if (pan && typeof ctx.createStereoPanner === 'function') {
      balance = ctx.createStereoPanner();
      balance.pan.value = pan;
      gain.connect(balance).connect(ctx.destination);
    } else gain.connect(ctx.destination);
    playing = {source,gain};
    source.onended = () => {
      if (playing?.source === source) playing = null;
      source.disconnect(); gain.disconnect(); balance?.disconnect();
    };
    source.start();
    return true;
  }
  function load(name) {
    if (!cache.has(name)) {
      cache.set(name, fetch(names.get(name), {signal:request.signal, credentials:'same-origin'})
        .then(response => {
          if (!response.ok) throw new Error('Edition sound is unavailable');
          return response.arrayBuffer();
        })
        .then(bytes => new Promise((resolve,reject) => ctx.decodeAudioData(bytes,resolve,reject)))
        .catch(error => { cache.delete(name); throw error; }));
    }
    return cache.get(name);
  }
  let paper;
  async function toggle() {
    if (disposed || !Ctx) return;
    const n = ++session;
    if (state !== 'off') { set('off'); cancelClick(); stop(); return; }
    set('loading');
    try {
      if (!ctx) ctx = new Ctx();
      // Resume synchronously inside the user's opt-in click (also on iOS).
      const resumed = ctx.resume();
      // Optional accent loads separately, so a failed/delayed click never
      // blocks the page-turn sound or its already chosen setting.
      void load('click').then(buffer => { if (!disposed) tactile = buffer; }, () => {});
      const [leaf, mark] = await Promise.all([load('turn'),load('mark'),resumed]);
      if (disposed || n !== session || state !== 'loading') return;
      if (ctx.state !== 'running') { set('off'); return; }
      paper = leaf;
      set('on');
      if (!announced) announced = play(mark);
    } catch { if (!disposed && n === session) set('off'); }
  }
  function turn(event) {
    if (state !== 'on' || !paper || doc.hidden) return;
    const { direction, duration } = event.detail || {};
    if (direction !== 'forward' && direction !== 'backward') return;
    lastTurn = win.performance.now();
    cancelClick();
    // 0.56s master: living motion through .43s and a dry ~.13s tail.
    // 500/420ms artistic leaf uses a gently varied reading pace.
    const ms = Number(duration);
    const rate = Number.isFinite(ms) && ms > 0 ? Math.max(.90, Math.min(1.23,500/ms)) : 1;
    play(paper,{rate,pan:direction === 'backward' ? -.10 : .10});
  }
  function click(event) {
    if (state !== 'on' || !tactile || doc.hidden || !clickActions.has(event.detail?.action)) return;
    const now = win.performance.now();
    if (clickTimer !== undefined || now - lastTurn < turnQuiet || now - lastClick < clickWait) return;
    const generation = session;
    // A turn shortly after a menu/case commit wins. Staging the contact is
    // necessary; a contact that's already audible cannot be unsounded.
    clickTimer = win.setTimeout(() => {
      clickTimer = undefined;
      const instant = win.performance.now();
      if (session !== generation || instant - lastTurn < turnQuiet) return;
      if (play(tactile)) lastClick = instant;
    }, clickWait);
  }
  function visibility() { if (doc.hidden) { cancelClick(); stop(); } }
  set('off');
  button.addEventListener('click',toggle);
  doc.addEventListener('press:turn',turn);
  doc.addEventListener('press:click',click);
  doc.addEventListener('visibilitychange',visibility);
  return {
    destroy() {
      if (disposed) return;
      disposed = true;
      ++session;
      request.abort();
      cancelClick();
      stop();
      set('off');
      button.removeEventListener('click',toggle);
      doc.removeEventListener('press:turn',turn);
      doc.removeEventListener('press:click',click);
      doc.removeEventListener('visibilitychange',visibility);
      ctx?.close().catch(()=>{});
    }
  };
}
