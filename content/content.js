// ═══════════════════════════════════════════════════════════════════════════
// YouTube PiP Pro v3 — Content Script
// - Works on ALL sites — AI assistant is always available
// - PiP/Discord buttons only on YouTube
// - Fully conversational: knows subs, watch history, recommendations
// - ALL DOM constructed safely — zero innerHTML
// ═══════════════════════════════════════════════════════════════════════════

(() => {
  'use strict';

  // ─── State ───
  let assistantVisible = false;
  let assistantPanel = null;
  let youtubeData = { subscriptions: [], watchHistory: [], suggestions: [], currentVideo: null };

  function isYouTube() {
    return location.hostname.includes('youtube.com');
  }

  // ─── SVG Paths ───
  const P = {
    pip: 'M19 11h-8v6h8v-6zm4 10V3H1v18h22zm-2-1.98H3V4.98h18v14.04z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    send: 'M2.01 21L23 12 2.01 3 2 10l15 2-15 2z',
    play: 'M8 5v14l11-7z',
    sparkle: 'M12 2L9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61z',
    open: 'M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z',
    subs: 'M18.7 8.7H5.3V7h13.4v1.7zm-1.7-5H7v1.7h10V3.7zm3.3 8.3v6.7c0 .9-.7 1.7-1.6 1.7H5.3c-.9 0-1.7-.8-1.7-1.7V12c0-.9.8-1.7 1.7-1.7h13.4c.9 0 1.6.8 1.6 1.7zm-5 3.3l-5-2.7v5.4l5-2.7z',
    history: 'M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
    fire: 'M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z',
    discord: 'M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z',
  };

  // ─── Safe DOM builders ───
  function svg(pathKey, cls) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    if (cls) s.setAttribute('class', cls);
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', P[pathKey]);
    s.appendChild(p);
    return s;
  }

  function el(tag, attrs, children) {
    const n = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === 'className') n.className = v;
        else if (k === 'textContent') n.textContent = v;
        else if (k.startsWith('on')) n.addEventListener(k.slice(2).toLowerCase(), v);
        else n.setAttribute(k, v);
      }
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(c => {
        if (typeof c === 'string') n.appendChild(document.createTextNode(c));
        else if (c) n.appendChild(c);
      });
    }
    return n;
  }

  // ═══════════════════════════════════════
  // 1. PiP BUTTON — IN YOUTUBE'S CONTROL BAR
  // ═══════════════════════════════════════
  function injectPiPButton() {
    if (document.getElementById('ytpip-pip-btn')) return;
    const rightControls = document.querySelector('.ytp-right-controls');
    if (!rightControls) return;

    const btn = el('button', {
      className: 'ytp-button',
      id: 'ytpip-pip-btn',
      title: 'Picture in Picture (Alt+P)',
      'aria-label': 'Picture in Picture',
      onClick: (e) => { e.stopPropagation(); togglePiP(); }
    }, [svg('pip', 'ytpip-bar-icon')]);

    // Insert before the fullscreen button
    const fullscreenBtn = rightControls.querySelector('.ytp-fullscreen-button');
    if (fullscreenBtn) {
      rightControls.insertBefore(btn, fullscreenBtn);
    } else {
      rightControls.appendChild(btn);
    }
  }

  // ─── Discord stream button in YouTube bar ───
  function injectDiscordButton() {
    if (document.getElementById('ytpip-discord-btn')) return;
    const rightControls = document.querySelector('.ytp-right-controls');
    if (!rightControls) return;

    const btn = el('button', {
      className: 'ytp-button',
      id: 'ytpip-discord-btn',
      title: 'Stream to Discord',
      'aria-label': 'Stream to Discord',
      onClick: (e) => { e.stopPropagation(); streamToDiscord(); }
    }, [svg('discord', 'ytpip-bar-icon')]);

    const pipBtn = document.getElementById('ytpip-pip-btn');
    if (pipBtn) {
      rightControls.insertBefore(btn, pipBtn);
    } else {
      const fsBtn = rightControls.querySelector('.ytp-fullscreen-button');
      if (fsBtn) rightControls.insertBefore(btn, fsBtn);
      else rightControls.appendChild(btn);
    }
  }

  async function togglePiP() {
    const video = document.querySelector('video.html5-main-video') || document.querySelector('video');
    if (!video) return;

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch (err) {
      // Fallback: try clicking Firefox's built-in PiP toggle
      const firefoxPip = document.querySelector('.pip-wrapper button, .pip-small, [data-testid="pip-button"]');
      if (firefoxPip) {
        firefoxPip.click();
        return;
      }
      console.warn('[YT PiP Pro] PiP failed, trying alternative:', err.message);
      const miniBtn = document.querySelector('.ytp-miniplayer-button');
      if (miniBtn) miniBtn.click();
    }
  }

  // ═══════════════════════════════════════
  // DISCORD STREAMING
  // Captures video stream into a clean popup that Discord can screen-share
  // ═══════════════════════════════════════
  function streamToDiscord() {
    const video = document.querySelector('video.html5-main-video') || document.querySelector('video');
    if (!video) {
      showToast('No video found to stream');
      return;
    }

    // Capture the video as a MediaStream
    let stream;
    try {
      stream = video.captureStream ? video.captureStream() : video.mozCaptureStream();
    } catch (e) {
      showToast('Could not capture video stream. Try refreshing the page.');
      return;
    }

    // Open a minimal popup window
    const width = Math.min(854, Math.round(video.videoWidth || 854));
    const height = Math.min(480, Math.round(video.videoHeight || 480));
    const left = Math.round((screen.width - width) / 2);
    const top = Math.round((screen.height - height) / 2);

    const popup = window.open('', 'ytpip-discord-stream',
      `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no,resizable=yes`);

    if (!popup) {
      showToast('Popup blocked! Allow popups for YouTube and try again.');
      return;
    }

    // Write a clean page with just the video
    const doc = popup.document;
    doc.open();
    doc.write('<!DOCTYPE html><html><head>');
    doc.write('<title>YouTube PiP - Discord Stream</title>');
    doc.write('<style>*{margin:0;padding:0;overflow:hidden;background:#000}video{width:100vw;height:100vh;object-fit:contain}</style>');
    doc.write('</head><body></body></html>');
    doc.close();

    // Create video element and attach the captured stream
    const streamVideo = doc.createElement('video');
    streamVideo.srcObject = stream;
    streamVideo.autoplay = true;
    streamVideo.muted = false;
    streamVideo.style.cssText = 'width:100vw;height:100vh;object-fit:contain;background:#000';
    doc.body.appendChild(streamVideo);

    // Sync play/pause state
    video.addEventListener('pause', () => { streamVideo.pause(); });
    video.addEventListener('play', () => { streamVideo.play(); });

    showToast('🎮 Discord stream window opened! Share this window in Discord → Screen Share.');
  }

  function showToast(text) {
    let toast = document.querySelector('.ytpip-discord-toast');
    if (!toast) {
      toast = el('div', { className: 'ytpip-discord-toast' });
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add('ytpip-toast-show');
    setTimeout(() => toast.classList.remove('ytpip-toast-show'), 4000);
  }

  // ═══════════════════════════════════════
  // 2. AI ASSISTANT SIDEBAR
  // ═══════════════════════════════════════
  function buildAssistant() {
    if (document.getElementById('ytpip-assistant')) return;

    // Header
    const header = el('div', { className: 'ytpip-ast-header' }, [
      el('div', { className: 'ytpip-ast-header-left' }, [
        svg('sparkle', 'ytpip-ast-logo'),
        el('span', { className: 'ytpip-ast-title', textContent: 'YouTube AI' }),
      ]),
      el('button', { className: 'ytpip-ast-close', onClick: () => toggleAssistant(false) }, [svg('close')]),
    ]);

    // Quick context bar
    const contextBar = el('div', { className: 'ytpip-ast-context' }, [
      el('button', { className: 'ytpip-ast-ctx-chip ytpip-ast-ctx-active', 'data-ctx': 'chat', textContent: '💬 Chat' }),
      el('button', { className: 'ytpip-ast-ctx-chip', 'data-ctx': 'subs', textContent: '📺 Subs' }),
      el('button', { className: 'ytpip-ast-ctx-chip', 'data-ctx': 'history', textContent: '📊 History' }),
      el('button', { className: 'ytpip-ast-ctx-chip', 'data-ctx': 'trending', textContent: '🔥 Hot' }),
    ]);

    // Messages area
    const messagesArea = el('div', { className: 'ytpip-ast-messages', id: 'ytpip-ast-msgs' });

    // Input area
    const input = el('input', {
      type: 'text',
      className: 'ytpip-ast-input',
      id: 'ytpip-ast-input',
      placeholder: 'Ask me anything about YouTube...',
      autocomplete: 'off',
    });
    const sendBtn = el('button', { className: 'ytpip-ast-send', id: 'ytpip-ast-send' }, [svg('send')]);
    const inputArea = el('div', { className: 'ytpip-ast-input-area' }, [input, sendBtn]);

    // Assemble
    assistantPanel = el('div', { id: 'ytpip-assistant', className: 'ytpip-assistant' }, [
      header, contextBar, messagesArea, inputArea,
    ]);

    document.body.appendChild(assistantPanel);
    bindAssistantEvents();

    // Show welcome message
    addWelcomeMessage();
  }

  function addWelcomeMessage() {
    const welcomeNodes = [];

    if (isYouTube()) {
      const currentTitle = getVideoTitle();
      const channelName = getChannelName();
      if (currentTitle && currentTitle !== 'Unknown') {
        welcomeNodes.push(document.createTextNode(`You're watching "${currentTitle}"${channelName ? ` by ${channelName}` : ''}. `));
      }
      welcomeNodes.push(document.createTextNode("I know your YouTube — subs, history, what's trending. Ask me anything!"));

      const chips = el('div', { className: 'ytpip-ast-chips' }, [
        chip('What are my subs uploading?'),
        chip('Suggest something similar'),
        chip("What's trending?"),
        chip('Videos from my history'),
        chip('Play something for me'),
        chip('Surprise me!'),
      ]);
      welcomeNodes.push(chips);
    } else {
      welcomeNodes.push(document.createTextNode(`Hey! 👋 I'm your YouTube assistant. You're on ${location.hostname} right now, but I still know your YouTube history and can help! `));

      const chips = el('div', { className: 'ytpip-ast-chips' }, [
        chip('What should I watch next?'),
        chip('Videos from my history'),
        chip('Suggest something fun'),
        chip('Take me to YouTube'),
      ]);
      welcomeNodes.push(chips);
    }

    addMessage('ai', welcomeNodes);
  }

  function chip(text) {
    return el('button', {
      className: 'ytpip-ast-chip',
      textContent: text,
      onClick: () => { handleUserInput(text); }
    });
  }

  function toggleAssistant(force) {
    buildAssistant();
    assistantVisible = force !== undefined ? force : !assistantVisible;
    assistantPanel.classList.toggle('ytpip-ast-visible', assistantVisible);
    if (assistantVisible) {
      if (isYouTube()) scrapeYouTubeData();
      else youtubeData.watchHistory = loadWatchHistory();
      const input = document.getElementById('ytpip-ast-input');
      if (input) setTimeout(() => input.focus(), 300);
    }
  }

  // ═══════════════════════════════════════
  // 3. ASSISTANT EVENT BINDINGS
  // ═══════════════════════════════════════
  function bindAssistantEvents() {
    const input = document.getElementById('ytpip-ast-input');
    const sendBtn = document.getElementById('ytpip-ast-send');
    const msgs = document.getElementById('ytpip-ast-msgs');

    function send() {
      const text = input.value.trim();
      if (!text) return;
      handleUserInput(text);
      input.value = '';
    }

    sendBtn.addEventListener('click', send);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); send(); }
    });

    // Context tabs
    assistantPanel.querySelectorAll('.ytpip-ast-ctx-chip').forEach(c => {
      c.addEventListener('click', () => {
        assistantPanel.querySelectorAll('.ytpip-ast-ctx-chip').forEach(x => x.classList.remove('ytpip-ast-ctx-active'));
        c.classList.add('ytpip-ast-ctx-active');
        handleContextSwitch(c.dataset.ctx);
      });
    });

    // Delegated click for suggestion cards and chips in messages
    msgs.addEventListener('click', (e) => {
      const cardAction = e.target.closest('.ytpip-ast-card-action');
      if (cardAction) {
        e.preventDefault();
        const url = cardAction.dataset.url;
        const action = cardAction.dataset.action;
        if (action === 'play') {
          window.location.href = url;
        } else if (action === 'pip') {
          window.open(url, '_blank');
        }
        return;
      }
      const chipBtn = e.target.closest('.ytpip-ast-chip');
      if (chipBtn && chipBtn.textContent) {
        handleUserInput(chipBtn.textContent);
      }
    });
  }

  // ═══════════════════════════════════════
  // 4. YOUTUBE DATA SCRAPING ENGINE
  // Uses multiple strategies with fallbacks
  // ═══════════════════════════════════════
  function scrapeYouTubeData() {
    youtubeData.currentVideo = {
      title: getVideoTitle(),
      channel: getChannelName(),
      url: window.location.href,
    };
    youtubeData.suggestions = scrapeSuggestions();
    youtubeData.subscriptions = scrapeSubscriptions();
    youtubeData.watchHistory = loadWatchHistory();

    // Save current video to history
    if (window.location.pathname === '/watch' && youtubeData.currentVideo.title !== 'Unknown') {
      saveToHistory(youtubeData.currentVideo);
    }

    // Async: fetch real YouTube watch history in background
    fetchYouTubeHistory();
  }

  function getVideoTitle() {
    // Try multiple selectors for different YouTube layouts
    const selectors = [
      'h1.ytd-watch-metadata yt-formatted-string',
      '#title h1 yt-formatted-string',
      'h1.title yt-formatted-string',
      '#info-contents h1 yt-formatted-string',
      '#title yt-formatted-string.ytd-watch-metadata',
      'ytd-watch-metadata h1',
      '#above-the-fold #title',
    ];
    for (const sel of selectors) {
      const e = document.querySelector(sel);
      if (e && e.textContent.trim()) return e.textContent.trim();
    }
    return 'Unknown';
  }

  function getChannelName() {
    const selectors = [
      '#owner ytd-channel-name yt-formatted-string a',
      '#owner ytd-channel-name a',
      'ytd-video-owner-renderer ytd-channel-name a',
      '#channel-name a',
      'ytd-channel-name a',
      '#upload-info ytd-channel-name a',
      '#owner-name a',
    ];
    for (const sel of selectors) {
      const e = document.querySelector(sel);
      if (e && e.textContent.trim()) return e.textContent.trim();
    }
    return '';
  }

  function scrapeSuggestions() {
    const items = [];
    const seen = new Set();

    // Strategy 1: DOM scraping from sidebar and homepage
    const renderers = [
      'ytd-compact-video-renderer',
      'ytd-rich-item-renderer ytd-rich-grid-media',
      'ytd-video-renderer',
      'ytd-grid-video-renderer',
    ];
    renderers.forEach(sel => {
      document.querySelectorAll(sel).forEach(node => {
        try {
          const titleEl = node.querySelector('#video-title, h3 a#video-title-link, a#video-title');
          const linkEl = node.querySelector('a#thumbnail, a[href*="/watch"]');
          if (!titleEl || !linkEl) return;

          const href = linkEl.getAttribute('href') || '';
          if (!href.includes('/watch')) return;
          const url = href.startsWith('http') ? href : `https://www.youtube.com${href}`;
          if (seen.has(url)) return;
          seen.add(url);

          // Channel - try multiple paths
          let channel = '';
          const channelSelectors = [
            '#channel-name #text',
            'ytd-channel-name #text',
            '#channel-name yt-formatted-string a',
            '.ytd-channel-name a',
            '#channel-name a',
            '#metadata #byline-container #channel-name',
          ];
          for (const cs of channelSelectors) {
            const ce = node.querySelector(cs);
            if (ce && ce.textContent.trim()) { channel = ce.textContent.trim(); break; }
          }

          // Thumbnail
          const thumbEl = node.querySelector('img#img, yt-image img, img.yt-core-image');
          const thumbnail = thumbEl ? (thumbEl.src || thumbEl.getAttribute('data-thumb') || '') : '';

          // Metadata (views, age)
          const metaSpans = node.querySelectorAll('#metadata-line span, .inline-metadata-item');
          const views = metaSpans[0] ? metaSpans[0].textContent.trim() : '';
          const age = metaSpans[1] ? metaSpans[1].textContent.trim() : '';

          items.push({ title: titleEl.textContent.trim(), channel, thumbnail, url, views, age });
        } catch (e) { /* skip */ }
      });
    });

    // Strategy 2: Parse ytInitialData for suggestions
    if (items.length < 3) {
      try {
        const initialData = getYtInitialData();
        if (initialData) {
          const results = initialData?.contents?.twoColumnWatchNextResults?.secondaryResults?.secondaryResults?.results || [];
          results.forEach(r => {
            const v = r?.compactVideoRenderer;
            if (!v) return;
            const title = v.title?.simpleText || v.title?.runs?.[0]?.text || '';
            const channel = v.longBylineText?.runs?.[0]?.text || v.shortBylineText?.runs?.[0]?.text || '';
            const videoId = v.videoId || '';
            const url = `https://www.youtube.com/watch?v=${videoId}`;
            if (seen.has(url) || !title) return;
            seen.add(url);
            const thumbs = v.thumbnail?.thumbnails || [];
            const thumbnail = thumbs.length > 0 ? thumbs[thumbs.length - 1].url : '';
            const views = v.viewCountText?.simpleText || v.shortViewCountText?.simpleText || '';
            const age = v.publishedTimeText?.simpleText || '';
            items.push({ title, channel, thumbnail, url, views, age });
          });
        }
      } catch (e) { /* ytInitialData parse failed */ }
    }

    return items;
  }

  function scrapeSubscriptions() {
    const subs = [];
    const seen = new Set();

    function addSub(name, href, avatarUrl) {
      if (!name || seen.has(name.toLowerCase())) return;
      if (!href || !(href.startsWith('/@') || href.startsWith('/channel/') || href.startsWith('/c/'))) return;
      seen.add(name.toLowerCase());
      subs.push({
        name: name,
        url: href.startsWith('http') ? href : `https://www.youtube.com${href}`,
        avatar: avatarUrl || '',
      });
    }

    // Strategy 1: Parse ytInitialGuideData (most reliable)
    try {
      const guideData = window.ytInitialGuideData || (window.yt && window.yt.config_ && window.yt.config_.GUIDE_DATA);
      if (guideData) {
        const items = guideData.items || [];
        items.forEach(section => {
          const sectionItems = section?.guideSectionRenderer?.items || [];
          sectionItems.forEach(item => {
            const entry = item?.guideEntryRenderer;
            if (!entry) return;
            const title = entry.formattedTitle?.simpleText || entry.title?.simpleText || '';
            const href = entry.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl ||
                        entry.navigationEndpoint?.commandMetadata?.webCommandMetadata?.url || '';
            const thumbs = entry.thumbnail?.thumbnails || [];
            const avatar = thumbs.length > 0 ? thumbs[0].url : '';
            addSub(title, href, avatar);
          });
        });
      }
    } catch (e) { /* guideData parse failed */ }

    // Strategy 2: DOM - guide section with subscription heading
    document.querySelectorAll('ytd-guide-section-renderer').forEach(section => {
      // Check if this is the subscriptions section
      const titleEl = section.querySelector('#guide-section-title, #guide-section-title yt-formatted-string');
      const isSubSection = titleEl && (
        titleEl.textContent.toLowerCase().includes('subscri') ||
        titleEl.textContent.toLowerCase().includes('abonn')  // other languages
      );
      if (!isSubSection && subs.length > 0) return;

      section.querySelectorAll('ytd-guide-entry-renderer').forEach(entry => {
        const link = entry.querySelector('a#endpoint, a');
        if (!link) return;
        const href = link.getAttribute('href') || '';
        // Get the title from the link's title attribute or inner text
        const name = link.getAttribute('title') ||
                    entry.querySelector('#endpoint')?.getAttribute('title') ||
                    entry.querySelector('yt-formatted-string')?.textContent?.trim() ||
                    link.textContent.trim();
        const img = entry.querySelector('yt-img-shadow img, img');
        const avatar = img ? (img.src || '') : '';
        addSub(name, href, avatar);
      });
    });

    // Strategy 3: Collapsed sidebar (mini guide)
    if (subs.length === 0) {
      document.querySelectorAll('ytd-mini-guide-entry-renderer').forEach(entry => {
        const link = entry.querySelector('a');
        if (!link) return;
        const href = link.getAttribute('href') || '';
        const title = link.getAttribute('title') || entry.querySelector('.title')?.textContent?.trim() || '';
        const img = entry.querySelector('img');
        addSub(title, href, img ? img.src : '');
      });
    }

    // Strategy 4: Parse subscriptions from page scripts
    if (subs.length === 0) {
      try {
        const scripts = document.querySelectorAll('script');
        for (const script of scripts) {
          const text = script.textContent;
          if (text.includes('guideSubscriptionsSection') || text.includes('guideSectionRenderer')) {
            const match = text.match(/ytInitialGuideData\s*=\s*(\{.*?\});/s) ||
                         text.match(/var\s+ytInitialGuideData\s*=\s*'(.*?)';/s);
            if (match) {
              const data = JSON.parse(match[1]);
              const items = data.items || [];
              items.forEach(section => {
                const sectionItems = section?.guideSectionRenderer?.items || [];
                sectionItems.forEach(item => {
                  const entry = item?.guideEntryRenderer;
                  if (!entry) return;
                  const title = entry.formattedTitle?.simpleText || '';
                  const href = entry.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl || '';
                  const thumbs = entry.thumbnail?.thumbnails || [];
                  addSub(title, href, thumbs[0]?.url || '');
                });
              });
              break;
            }
          }
        }
      } catch (e) { /* script parse failed */ }
    }

    return subs;
  }

  // ─── Get YouTube's initial data object ───
  function getYtInitialData() {
    // Try window object first
    if (window.ytInitialData) return window.ytInitialData;

    // Parse from page scripts
    try {
      const scripts = document.querySelectorAll('script');
      for (const script of scripts) {
        const text = script.textContent;
        const match = text.match(/var\s+ytInitialData\s*=\s*(\{.*?\});/s) ||
                     text.match(/window\["ytInitialData"\]\s*=\s*(\{.*?\});/s);
        if (match) return JSON.parse(match[1]);
      }
    } catch (e) { /* parse failed */ }
    return null;
  }

  // ─── Watch history: localStorage + YouTube API ───
  function loadWatchHistory() {
    try {
      return JSON.parse(localStorage.getItem('ytpip-history') || '[]');
    } catch (e) { return []; }
  }

  function saveToHistory(video) {
    const history = loadWatchHistory();
    const filtered = history.filter(h => h.url !== video.url);
    filtered.unshift({ ...video, timestamp: Date.now() });
    const trimmed = filtered.slice(0, 200);
    localStorage.setItem('ytpip-history', JSON.stringify(trimmed));
    youtubeData.watchHistory = trimmed;
  }

  // Fetch real YouTube watch history from the history page
  function fetchYouTubeHistory() {
    // Only fetch if we don't have much local history
    if (youtubeData.watchHistory.length > 10) return;

    fetch('/feed/history', { credentials: 'same-origin' })
      .then(r => r.text())
      .then(html => {
        try {
          // Extract ytInitialData from the history page
          const match = html.match(/var\s+ytInitialData\s*=\s*(\{.*?\});/s) ||
                       html.match(/window\["ytInitialData"\]\s*=\s*(\{.*?\});/s);
          if (!match) return;
          const data = JSON.parse(match[1]);

          // Navigate the data structure to find history items
          const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
          for (const tab of tabs) {
            const sections = tab?.tabRenderer?.content?.sectionListRenderer?.contents || [];
            for (const section of sections) {
              const items = section?.itemSectionRenderer?.contents || [];
              for (const item of items) {
                const renderer = item?.videoRenderer;
                if (!renderer) continue;

                const title = renderer.title?.runs?.[0]?.text || '';
                const videoId = renderer.videoId || '';
                const channel = renderer.longBylineText?.runs?.[0]?.text ||
                              renderer.shortBylineText?.runs?.[0]?.text || '';
                const thumbs = renderer.thumbnail?.thumbnails || [];
                const thumbnail = thumbs.length > 0 ? thumbs[thumbs.length - 1].url : '';

                if (title && videoId) {
                  const url = `https://www.youtube.com/watch?v=${videoId}`;
                  // Don't duplicate
                  if (!youtubeData.watchHistory.find(h => h.url === url)) {
                    youtubeData.watchHistory.push({
                      title, channel, url, thumbnail,
                      timestamp: Date.now() - (youtubeData.watchHistory.length * 3600000),
                      fromYouTube: true,
                    });
                  }
                }
              }
            }
          }
        } catch (e) { /* history parse failed */ }
      })
      .catch(() => { /* fetch failed, that's ok */ });
  }

  // ═══════════════════════════════════════
  // 5. CONVERSATIONAL AI ENGINE
  // ═══════════════════════════════════════
  function handleUserInput(text) {
    addMessage('user', [document.createTextNode(text)]);
    showTyping();

    // Re-scrape fresh data on YouTube
    if (isYouTube()) scrapeYouTubeData();
    else youtubeData.watchHistory = loadWatchHistory();

    setTimeout(() => {
      removeTyping();
      processQuery(text);
    }, 600 + Math.random() * 400);
  }

  function processQuery(text) {
    const q = text.toLowerCase();
    const { suggestions, subscriptions, watchHistory, currentVideo } = youtubeData;

    // ─── Take me to YouTube ───
    if (q.includes('take me to youtube') || q.includes('go to youtube') || q.includes('open youtube')) {
      window.open('https://www.youtube.com', '_blank');
      addMessage('ai', [document.createTextNode('Opening YouTube! 🎬')]);
      return;
    }

    // ─── Search YouTube ───
    if (q.includes('search') || q.includes('find on youtube') || q.includes('look up')) {
      const searchTerm = text.replace(/search|find on youtube|look up|for|on youtube/gi, '').trim();
      if (searchTerm) {
        const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchTerm)}`;
        addMessage('ai', [
          document.createTextNode(`Searching YouTube for "${searchTerm}"... `),
          el('a', { href: url, target: '_blank', className: 'ytpip-ast-sub-link', textContent: 'Open Search' }),
        ]);
        window.open(url, '_blank');
      } else {
        addMessage('ai', [document.createTextNode('What would you like to search for?')]);
      }
      return;
    }
    // ─── Subscription queries ───
    if (q.includes('sub') && (q.includes('upload') || q.includes('new') || q.includes('recent') || q.includes('what are'))) {
      respondSubUploads();
      return;
    }
    if (q.includes('sub') && !q.includes('upload')) {
      respondSubsList();
      return;
    }

    // ─── Watch history ───
    if (q.includes('history') || q.includes('watched') || q.includes('recent')) {
      respondHistory();
      return;
    }

    // ─── More suggestions / show more ───
    if (q.includes('more suggestion') || q.includes('show more') || q.includes('next') || q.includes('more videos')) {
      respondMoreSuggestions();
      return;
    }

    // ─── Similar / related / suggest ───
    if (q.includes('similar') || q.includes('like this') || q.includes('related') || q.includes('more like') || q.includes('suggest')) {
      respondSimilar();
      return;
    }

    // ─── Trending / hot ───
    if (q.includes('trend') || q.includes('popular') || q.includes('hot') || q.includes('viral')) {
      respondTrending();
      return;
    }

    // ─── Play / watch something ───
    if (q.includes('play') || q.includes('watch') || q.includes('put on') || q.includes('open')) {
      respondPlaySomething(q);
      return;
    }

    // ─── Surprise / random ───
    if (q.includes('surprise') || q.includes('random') || q.includes('anything') || q.includes('different')) {
      respondSurprise();
      return;
    }

    // ─── Channel specific ───
    if (q.includes('channel') || q.includes('more from') || q.includes('this creator')) {
      respondChannel();
      return;
    }

    // ─── Current video info ───
    if (q.includes('what am i') || q.includes('current') || q.includes('this video') || q.includes('now playing')) {
      respondCurrentVideo();
      return;
    }

    // ─── Keyword search in suggestions ───
    respondSearch(text);
  }

  // ─── Response builders ───
  function respondSubUploads() {
    const subs = youtubeData.subscriptions;
    const suggestions = youtubeData.suggestions;

    if (subs.length === 0) {
      addMessage('ai', [
        document.createTextNode("I can't see your subscriptions right now. Try opening the sidebar (☰) first so I can read them. "),
        chip('Try again'),
      ]);
      return;
    }

    const nodes = [document.createTextNode(`You're subscribed to ${subs.length} channels. `)];

    // Match suggestions against subscriptions
    const subNames = subs.map(s => s.name.toLowerCase());
    const fromSubs = suggestions.filter(s =>
      subNames.some(name => s.channel.toLowerCase().includes(name) || name.includes(s.channel.toLowerCase()))
    );

    if (fromSubs.length > 0) {
      nodes.push(document.createTextNode(`I found ${fromSubs.length} videos from your subscriptions in the recommendations:`));
      fromSubs.slice(0, 6).forEach(v => nodes.push(videoCard(v)));
    } else {
      nodes.push(document.createTextNode("I don't see recent uploads from your subs in the current suggestions. Here are your subscribed channels:"));
      subs.slice(0, 8).forEach(s => {
        nodes.push(el('div', { className: 'ytpip-ast-sub-item' }, [
          s.avatar ? el('img', { className: 'ytpip-ast-sub-avatar', src: s.avatar, alt: '' }) : null,
          el('span', { className: 'ytpip-ast-sub-name', textContent: s.name }),
          el('a', { className: 'ytpip-ast-sub-link', href: s.url, target: '_blank', textContent: 'Visit' }),
        ].filter(Boolean)));
      });
    }

    nodes.push(el('div', { className: 'ytpip-ast-chips' }, [
      chip('Show all my subscriptions'),
      chip('Play one of these'),
    ]));
    addMessage('ai', nodes);
  }

  function respondSubsList() {
    const subs = youtubeData.subscriptions;
    if (subs.length === 0) {
      addMessage('ai', [document.createTextNode("Open YouTube's sidebar menu (☰) so I can see your subscriptions, then ask again."), chip('Try again')]);
      return;
    }
    const nodes = [document.createTextNode(`Here are your ${subs.length} subscriptions:`)];
    subs.forEach(s => {
      nodes.push(el('div', { className: 'ytpip-ast-sub-item' }, [
        s.avatar ? el('img', { className: 'ytpip-ast-sub-avatar', src: s.avatar, alt: '' }) : null,
        el('span', { className: 'ytpip-ast-sub-name', textContent: s.name }),
        el('a', { className: 'ytpip-ast-sub-link', href: s.url, target: '_blank', textContent: 'Visit' }),
      ].filter(Boolean)));
    });
    addMessage('ai', nodes);
  }

  function respondHistory() {
    const history = youtubeData.watchHistory;
    if (history.length === 0) {
      addMessage('ai', [document.createTextNode("I don't have any watch history yet. Keep browsing and I'll remember what you watch!"), chip('Suggest something instead')]);
      return;
    }
    const nodes = [document.createTextNode(`Here's your recent watch history (${history.length} videos):`)];
    history.slice(0, 8).forEach(v => {
      const timeAgo = getTimeAgo(v.timestamp);
      nodes.push(el('div', { className: 'ytpip-ast-history-item' }, [
        el('div', { className: 'ytpip-ast-history-title' }, [
          el('a', { href: v.url, target: '_blank', textContent: v.title }),
        ]),
        el('div', { className: 'ytpip-ast-history-meta' }, [
          document.createTextNode(`${v.channel || 'Unknown'} · ${timeAgo}`),
        ]),
      ]));
    });
    nodes.push(el('div', { className: 'ytpip-ast-chips' }, [
      chip('Suggest based on my history'),
      chip('Clear history'),
    ]));
    addMessage('ai', nodes);
  }

  function respondSimilar() {
    const suggestions = youtubeData.suggestions;
    const current = youtubeData.currentVideo;
    if (suggestions.length === 0) {
      addMessage('ai', [document.createTextNode("I can't find suggestions right now. Are you on a video page?"), chip("What's trending?")]);
      return;
    }
    const nodes = [document.createTextNode(`Based on "${current.title}", here are similar videos:`)];
    suggestions.slice(0, 6).forEach(v => nodes.push(videoCard(v)));
    nodes.push(el('div', { className: 'ytpip-ast-chips' }, [chip('Show more'), chip('Play the first one'), chip('Something different')]));
    addMessage('ai', nodes);
  }

  let suggestionOffset = 0;

  function respondMoreSuggestions() {
    const suggestions = youtubeData.suggestions;
    if (suggestions.length === 0) {
      // Fall back to history-based suggestions
      const history = youtubeData.watchHistory;
      if (history.length > 0) {
        const nodes = [document.createTextNode("No page suggestions available, but here are videos from your history:")];
        history.slice(0, 5).forEach(v => nodes.push(videoCard(v)));
        addMessage('ai', nodes);
      } else {
        addMessage('ai', [document.createTextNode("I don't have any suggestions right now. Try browsing YouTube first!"), chip('Take me to YouTube')]);
      }
      return;
    }
    suggestionOffset += 6;
    if (suggestionOffset >= suggestions.length) suggestionOffset = 0;
    const batch = suggestions.slice(suggestionOffset, suggestionOffset + 6);
    const nodes = [document.createTextNode(`Here are more suggestions (${suggestionOffset + 1}-${Math.min(suggestionOffset + 6, suggestions.length)} of ${suggestions.length}):`)];
    batch.forEach(v => nodes.push(videoCard(v)));
    nodes.push(el('div', { className: 'ytpip-ast-chips' }, [chip('Show more'), chip('Play the first one'), chip('Surprise me!')]));
    addMessage('ai', nodes);
  }

  function respondTrending() {
    const suggestions = youtubeData.suggestions;
    if (suggestions.length === 0) {
      // No suggestions — try history or tell user
      const history = youtubeData.watchHistory;
      if (history.length > 0) {
        const nodes = [document.createTextNode("I can't see trending videos from here, but based on your watch history, you might like:")];
        const shuffled = [...history].sort(() => Math.random() - 0.5);
        shuffled.slice(0, 4).forEach(v => nodes.push(videoCard(v)));
        nodes.push(el('div', { className: 'ytpip-ast-chips' }, [chip('Take me to YouTube'), chip('Search YouTube')]));
        addMessage('ai', nodes);
      } else {
        addMessage('ai', [
          document.createTextNode("I can't see trending videos from this page. Go to YouTube to see what's hot!"),
          el('div', { className: 'ytpip-ast-chips' }, [chip('Take me to YouTube'), chip('Search YouTube')]),
        ]);
      }
      return;
    }
    const highView = suggestions.filter(s => s.views && (s.views.includes('M') || s.views.includes('K') || parseInt(s.views) > 100));
    const picks = highView.length > 0 ? highView : suggestions;
    const nodes = [document.createTextNode("Here's what's hot right now:")];
    picks.slice(0, 6).forEach(v => nodes.push(videoCard(v)));
    nodes.push(el('div', { className: 'ytpip-ast-chips' }, [chip('Play top pick'), chip('More suggestions')]));
    addMessage('ai', nodes);
  }

  function respondPlaySomething(q) {
    const suggestions = youtubeData.suggestions;
    // Try to find a match by keyword
    const keywords = q.replace(/play|watch|put on|open|for me|something/gi, '').trim().split(/\s+/).filter(w => w.length > 2);

    let match = null;
    if (keywords.length > 0) {
      match = suggestions.find(s => {
        const text = (s.title + ' ' + s.channel).toLowerCase();
        return keywords.some(kw => text.includes(kw.toLowerCase()));
      });
    }

    if (!match && suggestions.length > 0) {
      match = suggestions[0];
    }

    if (match) {
      const nodes = [
        document.createTextNode(`How about this? `),
        el('strong', { textContent: match.title }),
        document.createTextNode(` by ${match.channel}`),
        videoCard(match),
        el('div', { className: 'ytpip-ast-chips' }, [chip('Play it!'), chip('Next suggestion'), chip('Something else')]),
      ];

      // Check if user said "play it" or similar definitive
      if (q.includes('play it') || q.includes('yes') || q.includes('go') || q.includes('play the first')) {
        window.location.href = match.url;
        addMessage('ai', [document.createTextNode(`Opening "${match.title}"... 🎬`)]);
        return;
      }
      addMessage('ai', nodes);
    } else {
      addMessage('ai', [document.createTextNode("I couldn't find a match. Try being more specific or ask what's trending!"), chip("What's trending?")]);
    }
  }

  function respondSurprise() {
    const all = [...youtubeData.suggestions];
    if (all.length === 0) {
      addMessage('ai', [document.createTextNode("No suggestions available right now. Navigate to a YouTube video first!"), chip('Take me to YouTube')]);
      return;
    }
    const shuffled = all.sort(() => Math.random() - 0.5);
    const pick = shuffled[0];
    const nodes = [
      document.createTextNode("🎲 Random pick for you:"),
      videoCard(pick),
      el('div', { className: 'ytpip-ast-chips' }, [chip('Play it!'), chip('Another one'), chip('Something else entirely')]),
    ];
    addMessage('ai', nodes);
  }

  function respondChannel() {
    const current = youtubeData.currentVideo;
    const suggestions = youtubeData.suggestions;
    const channelVids = suggestions.filter(s => s.channel && current.channel &&
      s.channel.toLowerCase().includes(current.channel.toLowerCase()));

    if (channelVids.length > 0) {
      const nodes = [document.createTextNode(`More from ${current.channel}:`)];
      channelVids.slice(0, 5).forEach(v => nodes.push(videoCard(v)));
      addMessage('ai', nodes);
    } else {
      addMessage('ai', [
        document.createTextNode(`I can't find more from ${current.channel || 'this channel'} in the sidebar. `),
        chip('Show similar videos'),
      ]);
    }
  }

  function respondCurrentVideo() {
    const v = youtubeData.currentVideo;
    if (v.title === 'Unknown') {
      addMessage('ai', [document.createTextNode("You're not watching a video right now. Navigate to one and ask again!")]);
      return;
    }
    addMessage('ai', [
      document.createTextNode(`You're watching: `),
      el('strong', { textContent: v.title }),
      document.createTextNode(v.channel ? ` by ${v.channel}` : ''),
      el('div', { className: 'ytpip-ast-chips' }, [chip('Similar videos'), chip('More from this channel'), chip('Something different')]),
    ]);
  }

  function respondSearch(text) {
    const keywords = text.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const suggestions = youtubeData.suggestions;
    const matches = suggestions.filter(s => {
      const combined = (s.title + ' ' + s.channel).toLowerCase();
      return keywords.some(kw => combined.includes(kw));
    });

    if (matches.length > 0) {
      const nodes = [document.createTextNode(`Found ${matches.length} video${matches.length > 1 ? 's' : ''} matching "${text}":`)];
      matches.slice(0, 5).forEach(v => nodes.push(videoCard(v)));
      nodes.push(el('div', { className: 'ytpip-ast-chips' }, [chip('Play the first one'), chip('Show more')]));
      addMessage('ai', nodes);
    } else {
      addMessage('ai', [
        document.createTextNode(`I didn't find videos matching "${text}" in the current page. Try one of these:`),
        el('div', { className: 'ytpip-ast-chips' }, [
          chip('Suggest similar videos'), chip("What's trending?"), chip('Surprise me!'),
        ]),
      ]);
    }
  }

  function handleContextSwitch(ctx) {
    if (ctx === 'subs') handleUserInput('Show my subscriptions');
    else if (ctx === 'history') handleUserInput('Show my watch history');
    else if (ctx === 'trending') handleUserInput("What's trending?");
  }

  // ─── Video card builder ───
  function videoCard(v) {
    const thumb = el('img', { className: 'ytpip-ast-card-thumb', src: v.thumbnail || '', alt: '', loading: 'lazy' });
    thumb.addEventListener('error', () => { thumb.style.display = 'none'; });

    return el('div', { className: 'ytpip-ast-card' }, [
      thumb,
      el('div', { className: 'ytpip-ast-card-info' }, [
        el('div', { className: 'ytpip-ast-card-title', textContent: v.title || '' }),
        el('div', { className: 'ytpip-ast-card-channel', textContent: v.channel || '' }),
        v.views ? el('div', { className: 'ytpip-ast-card-meta', textContent: `${v.views}${v.age ? ' · ' + v.age : ''}` }) : null,
        el('div', { className: 'ytpip-ast-card-actions' }, [
          el('button', { className: 'ytpip-ast-card-action', 'data-url': v.url, 'data-action': 'play', textContent: '▶ Watch' }),
          el('button', { className: 'ytpip-ast-card-action ytpip-ast-card-action-sec', 'data-url': v.url, 'data-action': 'pip', textContent: '⧉ New Tab' }),
        ]),
      ].filter(Boolean)),
    ]);
  }

  // ─── Message helpers ───
  function addMessage(type, contentNodes) {
    const msgs = document.getElementById('ytpip-ast-msgs');
    if (!msgs) return;
    removeTyping();

    const msg = el('div', { className: `ytpip-ast-msg ytpip-ast-msg-${type}` });
    if (type === 'ai') {
      msg.appendChild(el('div', { className: 'ytpip-ast-msg-label', textContent: 'YouTube AI' }));
    }
    contentNodes.forEach(n => { if (n) msg.appendChild(n); });
    msgs.appendChild(msg);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function showTyping() {
    const msgs = document.getElementById('ytpip-ast-msgs');
    if (!msgs) return;
    const t = el('div', { className: 'ytpip-ast-msg ytpip-ast-msg-ai ytpip-ast-typing' }, [
      el('div', { className: 'ytpip-ast-msg-label', textContent: 'YouTube AI' }),
      el('div', { className: 'ytpip-ast-dots' }, [
        el('span', { className: 'ytpip-ast-dot' }),
        el('span', { className: 'ytpip-ast-dot' }),
        el('span', { className: 'ytpip-ast-dot' }),
      ]),
    ]);
    msgs.appendChild(t);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function removeTyping() {
    const msgs = document.getElementById('ytpip-ast-msgs');
    if (!msgs) return;
    const t = msgs.querySelector('.ytpip-ast-typing');
    if (t) t.remove();
  }

  function getTimeAgo(ts) {
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }



  // ═══════════════════════════════════════
  // 7. MESSAGE LISTENER
  // ═══════════════════════════════════════
  try {
    browser.runtime.onMessage.addListener((msg) => {
      if (msg.action === 'toggle-pip') togglePiP();
      else if (msg.action === 'toggle-assistant') toggleAssistant();
    });
  } catch (e) {
    // Message listener failed — not critical, floating button still works
    console.warn('[YT PiP Pro] Message listener setup failed:', e);
  }

  // ═══════════════════════════════════════
  // SPONSORBLOCK — Auto-skip sponsors
  // Uses the public SponsorBlock API
  // ═══════════════════════════════════════
  let sponsorSegments = [];
  let sponsorCheckInterval = null;
  let lastSponsorVideoId = '';

  function getVideoId() {
    const params = new URLSearchParams(location.search);
    return params.get('v') || '';
  }

  function fetchSponsorSegments() {
    if (!isYouTube() || location.pathname !== '/watch') return;
    const videoId = getVideoId();
    if (!videoId || videoId === lastSponsorVideoId) return;
    lastSponsorVideoId = videoId;
    sponsorSegments = [];

    // SponsorBlock API — fetch sponsor, intro, outro, selfpromo, interaction segments
    const categories = ['sponsor', 'intro', 'outro', 'selfpromo', 'interaction'];
    const url = `https://sponsor.ajay.app/api/skipSegments?videoID=${videoId}&categories=${JSON.stringify(categories)}`;

    fetch(url)
      .then(r => {
        if (!r.ok) return [];
        return r.json();
      })
      .then(segments => {
        if (!Array.isArray(segments)) return;
        sponsorSegments = segments.map(s => ({
          start: s.segment[0],
          end: s.segment[1],
          category: s.category,
          skipped: false,
        }));
        if (sponsorSegments.length > 0) {
          console.log(`[YT PiP Pro] Found ${sponsorSegments.length} sponsor segments to skip`);
          startSponsorSkipper();
        }
      })
      .catch(() => { /* SponsorBlock unavailable */ });
  }

  function startSponsorSkipper() {
    if (sponsorCheckInterval) clearInterval(sponsorCheckInterval);
    sponsorCheckInterval = setInterval(() => {
      const video = document.querySelector('video.html5-main-video') || document.querySelector('video');
      if (!video) return;
      const time = video.currentTime;

      for (const seg of sponsorSegments) {
        if (!seg.skipped && time >= seg.start && time < seg.end - 0.5) {
          video.currentTime = seg.end;
          seg.skipped = true;
          const label = seg.category === 'sponsor' ? '💰 Sponsor' :
                       seg.category === 'intro' ? '🎬 Intro' :
                       seg.category === 'outro' ? '👋 Outro' :
                       seg.category === 'selfpromo' ? '📢 Self-promo' : '⚙️ Interaction';
          showToast(`⏭ Skipped ${label} (${Math.round(seg.end - seg.start)}s)`);
          break;
        }
      }
    }, 500);
  }

  function stopSponsorSkipper() {
    if (sponsorCheckInterval) {
      clearInterval(sponsorCheckInterval);
      sponsorCheckInterval = null;
    }
  }

  // ═══════════════════════════════════════
  // 8. INIT
  // ═══════════════════════════════════════
  let lastUrl = location.href;

  function injectAll() {
    // YouTube-only: control bar buttons
    if (isYouTube()) {
      injectPiPButton();
      injectDiscordButton();
    }
  }

  function init() {
    console.log('[YT PiP Pro] v3 init on', location.hostname);
    injectAll();

    // SponsorBlock on YouTube video pages
    if (isYouTube() && location.pathname === '/watch') {
      setTimeout(fetchSponsorSegments, 1500);
    }

    // MutationObserver for SPA navigation and button persistence
    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        setTimeout(injectAll, 500);

        if (isYouTube()) {
          // Save to history on video pages
          if (location.pathname === '/watch') {
            setTimeout(() => {
              const title = getVideoTitle();
              const channel = getChannelName();
              if (title !== 'Unknown') {
                saveToHistory({ title, channel, url: location.href });
              }
            }, 2000);
            // Fetch new sponsor segments
            stopSponsorSkipper();
            sponsorSegments = [];
            lastSponsorVideoId = '';
            setTimeout(fetchSponsorSegments, 1500);
          }
        }
      }

    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Save current video to history on YouTube
    if (isYouTube() && location.pathname === '/watch') {
      setTimeout(() => {
        const title = getVideoTitle();
        const channel = getChannelName();
        if (title !== 'Unknown') {
          saveToHistory({ title, channel, url: location.href });
        }
      }, 2000);
    }
  }

  // Start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 1000));
  } else {
    setTimeout(init, 500);
  }
  setTimeout(init, 3000);
})();

