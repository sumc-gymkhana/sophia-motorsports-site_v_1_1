/**
 * main.js — 全ページ共通
 *  1. 共通ヘッダー / フッター / ナビゲーション（メニュー変更は NAV だけ編集。並び順もここで決まる）
 *  2. 公式SNS（URL変更は SITE.sns だけ編集）
 *  3. ユーティリティ（JSON読込・描画・日付）
 *  4. トップページ自動更新（公式SNS）※ News・最新活動・最新アルバム・注目記事は blog.js
 *  5. お問い合わせフォーム（mailto方式）
 * ※ 部員が日常の更新でこのファイルを触る必要はありません。
 */
(() => {
  'use strict';

  /* ---------- 設定 ---------- */
  const ICONS = {
    // X（旧Twitter）。塗りつぶしアイコン
    x: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="none"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    // Instagram。線アイコン
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>'
  };
  const SITE = {
    name: '上智大学自動車部',
    en: 'Sophia Motorsports',
    address: 'Yotsuya, Tokyo',
    email: 'sumc.gymkhana@gmail.com', // お問い合わせの送信先
    message: '機械と向き合い、仲間と挑み、自分を越える。',
    logo: 'images/logos/上智ロゴ.jpg', // ロゴ画像。例 'images/logos/logo.svg'。空のままなら「S」マークを表示します
    gaId: '', // Google Analytics 4 の測定ID（例 'G-XXXXXXXXXX'）。空のままなら計測しません
    sns: [
      { id: 'x', label: 'X', handle: '@sumc_sophia', url: 'https://x.com/sumc_sophia?lang=ja' },
      { id: 'instagram', label: 'Instagram', handle: '@sumc.gymkhana', url: 'https://www.instagram.com/sumc.gymkhana/' }
    ]
  };
  const NAV = [
    ['index.html', 'Home'], ['about.html', 'About Us'], ['news.html', 'News'], ['album.html', 'Gallery'],
    ['activities.html', 'Activities'], ['track-event.html', 'Track Event'], ['cars.html', 'Cars'], ['members.html', 'Members'],
    ['results.html', 'Results'], ['schedules.html', 'Schedules'], ['contact.html', 'Contact']
  ];
  const PLACEHOLDER = 'images/placeholder.svg';

  /* ---------- ユーティリティ ---------- */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = d => String(d || '').replace(/-/g, '.');
  const byDateDesc = (a, b) => String(b.date).localeCompare(String(a.date));
  const img = (src, alt, cls = 'card-img') =>
    `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" width="800" height="600">`;
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn();

  // 画像ファイルが見つからないときは代替画像を表示（data-fallback があればそれを優先）
  document.addEventListener('error', e => {
    const t = e.target;
    if (t.tagName === 'IMG' && !t.dataset.fb) { t.dataset.fb = '1'; t.src = t.dataset.fallback || PLACEHOLDER; }
  }, true);

  async function loadJSON(path) {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${path} (${res.status})`);
    return res.json();
  }
  // JSONを読み込み fn(data) のHTMLを el に描画。失敗・空のときは案内文を表示。
  async function render(el, path, fn, emptyMsg = '現在、掲載できる情報はありません。') {
    if (!el) return;
    try {
      el.innerHTML = fn(await loadJSON(path)) || `<p class="notice">${emptyMsg}</p>`;
    } catch (err) {
      console.error(err);
      el.innerHTML = '<p class="notice">データを読み込めませんでした。JSONの書き方（カンマ・引用符）を確認してください。手元で確認する場合は簡易サーバー経由で開く必要があります。</p>';
    }
  }

  /* ---------- カード・リストのHTML ---------- */
  const activityCard = a => `<article class="card">${img(a.image, a.title)}
    <div class="card-body"><div class="meta"><time datetime="${esc(a.date)}">${fmtDate(a.date)}</time><span class="tag">${esc(a.category)}</span></div>
    <h3>${esc(a.title)}</h3><p>${esc(a.description)}</p></div></article>`;
  const snsLink = (s, cls, inner) =>
    `<a class="${cls}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.label)}">${inner}</a>`;

  window.Site = { SITE, esc, fmtDate, byDateDesc, img, ready, loadJSON, render, activityCard };

  // Google Analytics（SITE.gaId があるときだけ読み込む。HTMLの編集は不要）
  if (SITE.gaId) {
    const ga = document.createElement('script');
    ga.async = true; ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(SITE.gaId);
    document.head.appendChild(ga);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', SITE.gaId);
  }

  /* ---------- ページ描画 ---------- */
  ready(() => {
    // 記事詳細などは <body data-nav="news.html"> で、メニューのどこを選択中にするか指定
    const here = document.body.dataset.nav || location.pathname.split('/').pop() || 'index.html';
    // https:// で始まるリンクは外部リンクとして新しいタブで開く
    const navLinks = NAV.map(([h, l]) => /^https?:\/\//.test(h)
      ? `<a href="${h}" target="_blank" rel="noopener noreferrer">${l}</a>`
      : `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${l}</a>`).join('');
    const brand = `<a class="brand" href="index.html" aria-label="${SITE.name} ホーム"><span class="brand-mark" aria-hidden="true">${SITE.logo ? `<img class="brand-logo" src="${esc(SITE.logo)}" alt="">` : 'S'}</span>
      <span class="brand-copy"><strong>${SITE.en}</strong><span>${SITE.name}</span></span></a>`;

    // ヘッダー：PC・スマホ共通の「MENU」ボタン＋右からスライドするメニュー
    const header = document.getElementById('site-header');
    if (header) {
      header.className = 'site-header';
      const items = NAV.map(([h, l], i) => {
        const ext = /^https?:\/\//.test(h);
        return `<li style="--i:${i}"><a href="${h}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}${!ext && h === here ? ' aria-current="page"' : ''}>
          <span class="site-menu-no" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="site-menu-label">${l}</span></a></li>`;
      }).join('');
      header.innerHTML = `<div class="header-inner">${brand}<div class="header-right">
        <div class="header-sns">${SITE.sns.map(s => snsLink(s, 'sns-icon', ICONS[s.id])).join('')}</div>
        <button class="menu-toggle" type="button" aria-controls="site-menu" aria-expanded="false" aria-label="メニューを開く">
          <span class="menu-toggle-text" aria-hidden="true"><span>MENU</span><span>CLOSE</span></span>
          <span class="menu-toggle-icon" aria-hidden="true"><i></i><i></i><i></i></span></button></div></div>
        <div class="site-menu-backdrop" aria-hidden="true"></div>
        <nav class="site-menu" id="site-menu" aria-label="メインメニュー" hidden>
          <ul class="site-menu-list">${items}</ul>
          <div class="site-menu-foot" style="--i:${NAV.length}"><p>${SITE.name}</p><div class="site-menu-sns">${SITE.sns.map(s => snsLink(s, 'sns-icon', ICONS[s.id])).join('')}</div></div>
        </nav>`;

      const btn = header.querySelector('.menu-toggle'), menu = header.querySelector('.site-menu');
      const backdrop = header.querySelector('.site-menu-backdrop');
      const outside = () => [document.getElementById('main-content'), document.getElementById('site-footer'), header.querySelector('.brand'), header.querySelector('.header-sns')].filter(Boolean);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
      let closeTimer;
      const setMenu = open => {
        if (open === header.classList.contains('menu-is-open')) return;
        clearTimeout(closeTimer);
        btn.setAttribute('aria-expanded', open);
        btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
        // スクロールバーが消えた分の幅を補って、背景のガタつきを防ぐ
        document.documentElement.style.setProperty('--scrollbar', `${window.innerWidth - document.documentElement.clientWidth}px`);
        document.body.classList.toggle('menu-open', open);
        outside().forEach(el => (el.inert = open)); // メニューの外はキーボード操作の対象外に
        if (open) {
          menu.hidden = false;
          void menu.offsetWidth; // 表示してからクラスを付けると、スライドが確実に再生される
          header.classList.add('menu-is-open');
          (menu.querySelector('[aria-current]') || menu.querySelector('a')).focus({ preventScroll: true });
        } else {
          header.classList.remove('menu-is-open');
          closeTimer = setTimeout(() => (menu.hidden = true), reduce.matches ? 0 : 420);
          document.documentElement.style.removeProperty('--scrollbar');
        }
      };
      btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
      backdrop.addEventListener('click', () => setMenu(false));
      menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
      document.addEventListener('keydown', e => {
        if (!header.classList.contains('menu-is-open')) return;
        if (e.key === 'Escape') { setMenu(false); btn.focus(); }
        if (e.key === 'Tab') { // メニューとボタンの間だけでフォーカスを回す
          const f = [btn, ...menu.querySelectorAll('a')], i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      });
      window.addEventListener('pageshow', e => { if (e.persisted) setMenu(false); }); // 「戻る」で開いたまま復元されないように

      // スクロールしたらヘッダーを小さく・すりガラス風に
      // （クラスの付け外しだけなので軽い。状態が変わったときだけDOMに触れる）
      let scrolled = null;
      const onScroll = () => {
        const now = window.scrollY > 24;
        if (now !== scrolled) header.classList.toggle('is-scrolled', (scrolled = now));
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // フッター（SNSリンク付き）
    const footer = document.getElementById('site-footer');
    if (footer) {
      footer.className = 'site-footer';
      footer.innerHTML = `<div class="container"><div class="footer-main"><div>${brand}
        <p class="footer-message">${SITE.message}</p>
        <div class="footer-sns">${SITE.sns.map(s => snsLink(s, 'sns-icon', ICONS[s.id])).join('')}</div></div>
        <nav class="footer-nav" aria-label="フッターナビゲーション">${navLinks}</nav></div>
        <div class="footer-bottom"><p>${SITE.address}</p>
        <p class="footer-links"><span>© ${new Date().getFullYear()} ${SITE.name}</span></p></div></div>`;
    }

    // トップページ自動更新（要素がある場合のみ動作）
    // News・最新活動・最新アルバム・注目記事は blog.js が描画（news.json / gallery.json から自動）
    const snsBox = document.getElementById('sns-cards');
    if (snsBox) snsBox.innerHTML = SITE.sns.map(s => snsLink(s, 'sns-card',
      `<span class="sns-badge">${ICONS[s.id]}</span><span><strong>${esc(s.label)}</strong><span>${esc(s.handle)} をフォロー</span></span>`)).join('');

    // お問い合わせ（サーバー不要のmailto方式）
    const form = document.getElementById('contact-form');
    if (form) form.addEventListener('submit', e => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(form));
      const body = `お名前: ${v.name}\nメール: ${v.email}\n学年: ${v.year}\n\n${v.message}`;
      location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('【Webサイトより】お問い合わせ')}&body=${encodeURIComponent(body)}`;
    });
  });
})();
