(() => {
  let viewer = null;
  const enhanced = new WeakSet();

  function questionFor(source) {
    const table = source.closest('table');
    const row = source.closest('tr');
    const question = table?.querySelector('.practiceExamQuestion, .viewQuestionText')
      ?? Array.from(row?.cells ?? []).find(cell =>
        !cell.contains(source) && !cell.querySelector('input[type="radio"]'))
      ?? source.closest('td');
    if (!question) return '';
    const copy = question.cloneNode(true);
    for (const element of copy.querySelectorAll(
      'img, button, input, select, textarea, script, style, .dimStuff, .topicScoreBar, [hidden]'
    )) element.remove();
    return copy.textContent.replace(/\s+/g, ' ').trim();
  }

  function openFigure(source) {
    if (viewer || !document.documentElement.hasAttribute('data-airman-comfort')) return;
    const previousFocus = document.activeElement;
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        dialog {
          box-sizing: border-box; position: fixed; inset: 0;
          width: 100vw; height: 100vh; max-width: none; max-height: none;
          margin: 0; padding: 16px; border: 0;
          background: #191b1e; color: #c6bfb3;
          font: 16px/1.4 system-ui, sans-serif;
        }
        dialog[open] { display: flex; flex-direction: column; gap: 12px; }
        dialog::backdrop { background: #191b1e; }
        header { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
        strong { margin-right: auto; }
        button {
          font: inherit; color: inherit; background: #403a31;
          border: 1px solid #918574; border-radius: 5px; padding: 6px 12px;
          cursor: pointer;
        }
        button:focus-visible, .canvas:focus-visible { outline: 2px solid #c6bfb3; outline-offset: 2px; }
        .canvas { flex: 1; min-height: 0; overflow: auto; }
        .canvas.fit { display: flex; align-items: center; justify-content: center; }
        img { display: block; max-width: none; filter: brightness(var(--airman-figure-light, .75)); }
        .fit img { max-width: 100%; max-height: 100%; width: 100%; height: 100%; object-fit: contain; }
        .question {
          flex: 0 1 auto; min-height: 0; max-height: 25vh; overflow: auto;
          font-size: calc(17px * var(--airman-text-scale, 1)); line-height: 1.5;
          overflow-wrap: anywhere; padding: 8px 12px;
          background: #23262a; border-left: 2px solid #918574;
        }
        .question[hidden] { display: none; }
        p { margin: 0; font-size: 13px; }
      </style>
      <dialog aria-label="Expanded study figure">
        <header>
          <strong>Study figure</strong>
          <button type="button" data-action="out" aria-label="Zoom out">−</button>
          <button type="button" data-action="in" aria-label="Zoom in">+</button>
          <button type="button" data-action="fit">Fit</button>
          <button type="button" data-action="fullscreen">Full screen</button>
          <button type="button" data-action="close" autofocus>Close</button>
        </header>
        <section class="question" id="question-text" tabindex="0" aria-label="Question"></section>
        <div class="canvas fit" tabindex="0" aria-label="Figure. Scroll to pan when zoomed."><img></div>
        <p>Use + and − to zoom. Scroll to pan. Escape closes the figure.</p>
      </dialog>`;

    const dialog = shadow.querySelector('dialog');
    const canvas = shadow.querySelector('.canvas');
    const image = shadow.querySelector('img');
    const question = shadow.querySelector('.question');
    question.textContent = questionFor(source);
    question.hidden = !question.textContent;
    if (!question.hidden) dialog.setAttribute('aria-describedby', 'question-text');
    image.src = source.currentSrc || source.src;
    image.alt = source.alt || 'Expanded study diagram';
    let zoom = null;
    let usedFullscreen = false;

    function close() {
      if (viewer !== close) return;
      viewer = null;
      document.removeEventListener('fullscreenchange', fullscreenChanged);
      if (document.fullscreenElement === host) document.exitFullscreen().catch(() => {});
      dialog.close();
      host.remove();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    }

    function fullscreenChanged() {
      if (document.fullscreenElement === host) usedFullscreen = true;
      else if (usedFullscreen) close();
    }

    function fullscreen() {
      if (!document.fullscreenEnabled || document.fullscreenElement) return;
      // The viewport-sized dialog stays usable if the browser denies full screen.
      host.requestFullscreen().then(() => {
        if (viewer !== close) return;
        // Place the modal above the newly entered full-screen layer.
        dialog.close();
        dialog.showModal();
      }).catch(() => {});
    }

    function changeZoom(multiplier) {
      const fitScale = Math.min(
        canvas.clientWidth / (image.naturalWidth || source.width),
        canvas.clientHeight / (image.naturalHeight || source.height));
      zoom = Math.min(6, Math.max(.25,
        (zoom ?? fitScale) * multiplier));
      canvas.classList.remove('fit');
      image.style.width = Math.round((image.naturalWidth || source.width) * zoom) + 'px';
    }

    shadow.addEventListener('click', event => {
      const action = event.target.dataset.action;
      if (action === 'close') close();
      if (action === 'fullscreen') fullscreen();
      if (action === 'in') changeZoom(1.25);
      if (action === 'out') changeZoom(.8);
      if (action === 'fit') {
        zoom = null;
        image.style.removeProperty('width');
        canvas.classList.add('fit');
      }
    });
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
    });
    document.addEventListener('fullscreenchange', fullscreenChanged);
    viewer = close;
    document.body.append(host);
    dialog.showModal();
    fullscreen();
  }

  function enhanceFigures() {
    for (const image of document.querySelectorAll('img.examFigure')) {
      if (enhanced.has(image)) continue;
      enhanced.add(image);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'airman-expand-figure';
      button.textContent = 'Expand figure';
      button.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        openFigure(image);
      });
      image.after(button);
    }
  }

  document.addEventListener('click', event => {
    if (!document.documentElement.hasAttribute('data-airman-comfort')) return;
    if (!event.target.matches('img.examFigure')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openFigure(event.target);
  }, true);

  function start() {
    enhanceFigures();
    new MutationObserver(enhanceFigures).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(() => {
      if (!document.documentElement.hasAttribute('data-airman-comfort')) viewer?.();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-airman-comfort'] });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
