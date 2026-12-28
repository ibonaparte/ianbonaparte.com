// Casting and TV view.
//  - Chrome on a computer can send the whole page to a Chromecast (Presentation API).
//  - Phones can't do that from a web page, so they get TV view plus steps for mirroring the screen.
const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const root = document.documentElement;
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(navigator.userAgent);

export const onCastScreen = query.has('cast');            // this copy of the page is the one running on the TV
export const inTvView = () => root.classList.contains('tv');

const WIDTH = 1600;                                       // TV view is laid out this wide, then scaled to the screen
const viewport = document.querySelector('meta[name=viewport]'), normalViewport = viewport.content;
let redraw = () => {}, wake = null, link = null;

function fit() {
  if (!inTvView()) return;
  const scale = innerWidth / WIDTH, height = innerHeight / scale;
  document.body.style.zoom = scale;
  root.style.setProperty('--tv-h', height + 'px');
  root.classList.toggle('squat', height < 850);           // phones are wider and shorter than a TV
  redraw();
}

async function stayAwake() {                              // mirroring stops if the phone goes to sleep
  try { wake = await navigator.wakeLock?.request('screen'); } catch { /* not supported, or battery saver */ }
}

export function enterTvView({ full = false } = {}) {
  root.classList.add('tv');
  if (isIos || isAndroid) viewport.content = `width=${WIDTH}`;
  if (full) {
    root.requestFullscreen?.({ navigationUI: 'hide' })
      .then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* turning the phone by hand works too */ });
  }
  stayAwake(); fit(); setTimeout(fit, 400); scrollTo(0, 0);
}
export function leaveTvView() {
  root.classList.remove('tv', 'squat');
  viewport.content = normalViewport; document.body.style.zoom = '';
  wake?.release(); wake = null;
  if (document.fullscreenElement) document.exitFullscreen();
  redraw();
}

const pageFor = (channel, flag) => `${location.origin}${location.pathname}?${flag}#${channel.id}`;

// Tell the copy on the TV to change channel.
export function follow(channel) { if (link?.state === 'connected') link.send(channel.id); }

export function setup({ getChannel, tuneTo, onRedraw, hush, powerOn }) {
  redraw = onRedraw;
  const steps = $('castSteps'), sheet = $('castSheet');

  function showSteps() {
    const list = isIos
      ? ['Swipe down from the top-right corner and tap Screen Mirroring.', 'Pick your TV. It needs AirPlay or an Apple TV.', 'Come back here, tap Start TV view and turn your phone sideways.']
      : isAndroid
        ? ['Swipe down twice from the top and tap Cast, Screen Cast or Smart View. The name depends on your phone.', 'Pick your TV. If it asks, share your entire screen.', 'Come back here, tap Start TV view and turn your phone sideways.']
        : ['Open this page in Chrome and click Cast to send it to a Chromecast.', 'Or connect your computer to the TV and click Start TV view.'];
    steps.replaceChildren(...list.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
    $('castUrl').textContent = pageFor(getChannel(), 'tv').replace(/^https?:\/\//, '');
    $('castLocal').hidden = !/^(localhost|127\.)/.test(location.hostname);
    sheet.showModal();
  }

  $('cast').onclick = async () => {
    if (link) { link.terminate(); return; }
    if (isIos || isAndroid || !window.PresentationRequest) return showSteps();
    try {
      link = await new PresentationRequest([pageFor(getChannel(), 'cast')]).start();
    } catch (e) {
      if (e.name !== 'NotAllowedError' && e.name !== 'AbortError') showSteps();   // those two mean "changed my mind"
      return;
    }
    hush(true); $('castLabel').textContent = 'Stop casting';                      // sound comes from the TV now
    const stop = () => { if (!link) return; link = null; hush(false); $('castLabel').textContent = 'Cast'; };
    link.onconnect = () => follow(getChannel());
    link.onclose = link.onterminate = stop;
  };
  $('castGo').onclick = () => { sheet.close(); enterTvView({ full: true }); powerOn(); };
  $('castClose').onclick = () => sheet.close();
  $('tvExit').onclick = leaveTvView;
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && inTvView() && !query.has('tv') && !onCastScreen) leaveTvView(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && inTvView()) stayAwake(); });
  addEventListener('resize', fit);

  if (query.has('tv') || onCastScreen) { enterTvView(); $('power').focus(); }
  if (onCastScreen) {
    powerOn();                                            // nobody can click on a cast screen
    navigator.presentation?.receiver?.connectionList.then((all) => {
      const listen = (c) => { c.onmessage = (e) => tuneTo(e.data); };
      all.connections.forEach(listen); all.onconnectionavailable = (e) => listen(e.connection);
    });
  }
}
