/**
 * track-event.js — 走行会（track-event.html 一覧 ／ track-event-detail.html?id=xxx ／ 静的ページ track-event/xxx.html）
 * データは data/track-events.json（走行会の追加はJSONだけでOK）
 * 値を書いた項目だけが表示されるので、走行会ごとに項目が違っても対応できます。
 */
Site.ready(async () => {
  'use strict';
  const { esc } = Site;
  const B = window.Blog;
  const $ = id => document.getElementById(id);
  const listEl = $('event-list'), hero = $('event-hero'), main = $('event-main');

  /* ---------- 表示用の整形 ---------- */
  // 締切・開催日は日本時間で判定
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
  const has = v => v !== undefined && v !== null && v !== '';
  const num = (v, unit) => typeof v === 'number' ? `${v.toLocaleString('ja-JP')}${unit}` : String(v ?? '');
  const yen = v => v === 0 ? '無料' : num(v, '円');
  const fmtDay = d => {
    const t = new Date(`${d}T00:00:00Z`);
    return isNaN(t) ? String(d || '') : `${d.replace(/-/g, '/')}（${'日月火水木金土'[t.getUTCDay()]}）`;
  };
  const when = e => !e.date ? '日程調整中' : fmtDay(e.date) + (e.endDate && e.endDate !== e.date ? ` 〜 ${fmtDay(e.endDate)}` : '');
  const venueName = e => typeof e.venue === 'string' ? e.venue : (e.venue && e.venue.name) || '';
  const httpUrl = u => /^https:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
  const multi = v => esc(v).replace(/\n/g, '<br>');
  const isPast = e => !!e.date && (e.endDate || e.date) < today;

  // 受付状態。status（full / closed / cancelled）を書けば優先、無ければ日付とフォームURLから自動判定
  const STATUS = {
    open: ['受付中', 'is-open'], soon: ['受付開始前', 'is-soon'], preparing: ['受付準備中', 'is-soon'],
    full: ['満員御礼', 'is-closed'], closed: ['受付終了', 'is-closed'], cancelled: ['中止', 'is-closed'], past: ['開催終了', 'is-closed']
  };
  const statusOf = e => {
    if (e.status === 'cancelled') return 'cancelled';
    if (isPast(e)) return 'past';
    if (e.status === 'full' || e.status === 'closed') return e.status;
    if (e.deadline && e.deadline < today) return 'closed';
    if (e.openDate && e.openDate > today) return 'soon';
    return httpUrl(e.formUrl) ? 'open' : 'preparing';
  };
  const badge = e => { const [l, c] = STATUS[statusOf(e)]; return `<span class="event-status ${c}">${l}</span>`; };

  const plansOf = e => (Array.isArray(e.plans) ? e.plans : []).filter(p => p && p.name);
  const feeText = e => {
    if (has(e.fee)) return yen(e.fee);
    const p = plansOf(e);
    if (p.length === 1 && has(p[0].fee)) return yen(p[0].fee) + (p[0].unit ? ` / ${p[0].unit}` : '');
    return p.some(x => has(x.fee)) ? '参加形式によって異なります' : '';
  };
  // 概要表。値がある行だけ表示。details: [{label, value}] で自由に行を追加できる
  const rowsOf = e => [
    ['日程', when(e)], ['時間', e.time], ['場所', venueName(e)], ['参加費用', feeText(e)],
    ['募集台数', has(e.cars) ? num(e.cars, '台') : ''], ['募集人数', has(e.people) ? num(e.people, '名') : ''],
    ['参加形式', plansOf(e).map(p => p.name).join('、')], ['参加対象', e.target],
    ['受付開始', e.openDate ? fmtDay(e.openDate) : ''], ['申込締切', e.deadline ? fmtDay(e.deadline) : ''],
    ...(Array.isArray(e.details) ? e.details : []).filter(d => d && d.label).map(d => [d.label, d.value])
  ].filter(([, v]) => has(v));

  let events;
  try {
    events = (await Site.loadJSON('data/track-events.json')).filter(e => e && e.id && e.title && !e.draft);
  } catch (err) {
    console.error(err); (listEl || main).innerHTML = B.loadError('track-events.json'); return;
  }
  const url = e => `track-event-detail.html?id=${encodeURIComponent(e.id)}`;

  /* ---------- 一覧ページ ---------- */
  if (listEl) {
    const bc = B.breadcrumb([['Track Event', null]]);
    $('event-breadcrumb').innerHTML = bc.html;
    B.setSEO({ title: 'Track Event（走行会）', description: document.querySelector('meta[name="description"]').content, canonicalPath: 'track-event.html', ld: [bc.ld] });
    const card = e => `<article class="card post-card event-card">${Site.img(e.image || 'images/placeholder.svg', '')}
      <div class="card-body"><div class="meta">${badge(e)}</div><h3><a class="post-card-link" href="${esc(url(e))}">${esc(e.title)}</a></h3>
      <dl class="event-mini">${rowsOf(e).filter(([l]) => ['日程', '場所', '参加費用', '募集台数', '募集人数'].includes(l)).map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      ${e.summary ? `<p>${esc(e.summary)}</p>` : ''}<span class="read-more" aria-hidden="true">詳細を見る ${B.ARROW}</span></div></article>`;
    const upcoming = events.filter(e => !isPast(e)).sort((a, b) => String(a.date || '9999').localeCompare(String(b.date || '9999')));
    const past = events.filter(isPast).sort((a, b) => b.date.localeCompare(a.date));
    listEl.innerHTML = `<h2 class="group-title">開催予定の走行会</h2>${upcoming.length ? `<div class="grid grid-3">${upcoming.map(card).join('')}</div>`
      : B.notice('現在、予定している走行会はありません。開催が決まり次第、このページと公式SNSでお知らせします。')}
      ${past.length ? `<h2 class="group-title">過去の走行会</h2><div class="grid grid-3">${past.map(card).join('')}</div>` : ''}`;
    return;
  }

  /* ---------- 詳細ページ ---------- */
  const id = B.currentId(), e = events.find(x => x.id === id);
  if (!e) {
    hero.innerHTML = `${B.breadcrumb([['Track Event', 'track-event.html'], ['見つかりません', null]]).html}<p class="eyebrow eyebrow-light">Track Event</p><h1>走行会が見つかりません</h1>`;
    main.innerHTML = B.notice(`指定された走行会は見つかりませんでした。<a class="text-link" href="track-event.html">走行会の一覧へ ${B.ARROW}</a>`);
    B.setSEO({ title: '走行会が見つかりません | Track Event', description: '指定された走行会は見つかりませんでした。', noindex: true });
    return;
  }
  const bc = B.breadcrumb([['Track Event', 'track-event.html'], [e.title, null]]);
  hero.innerHTML = `${bc.html}<div class="meta post-meta">${badge(e)}<span>${esc(when(e))}</span></div><h1>${esc(e.title)}</h1>${e.summary ? `<p>${esc(e.summary)}</p>` : ''}`;

  const v = e.venue && typeof e.venue === 'object' ? e.venue : { name: e.venue };
  const links = [[v.url, '会場の公式サイト'], [v.mapUrl, '地図を見る']].filter(([u]) => httpUrl(u))
    .map(([u, l]) => `<a class="text-link" href="${esc(httpUrl(u))}" target="_blank" rel="noopener noreferrer">${l} ${B.ARROW}</a>`).join('');
  const sec = (title, body) => body ? `<section class="event-section"><h2 class="post-section-title">${title}</h2>${body}</section>` : '';
  const plans = plansOf(e).map(p => `<div class="plan-card"><h3>${esc(p.name)}</h3>
    ${has(p.fee) ? `<p class="plan-fee">${esc(yen(p.fee))}${p.unit ? `<small> / ${esc(p.unit)}</small>` : ''}</p>` : ''}
    <dl class="event-mini">${[['人数', num(p.people, '名')], ['募集', num(p.limit, '台')]].filter(([, x]) => has(x)).map(([l, x]) => `<div><dt>${l}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
    ${p.note ? `<p>${multi(p.note)}</p>` : ''}</div>`).join('');
  const schedule = (Array.isArray(e.schedule) ? e.schedule : []).filter(s => s && s.text)
    .map(s => `<li><strong>${esc(s.time || '')}</strong><span>${esc(s.text)}</span></li>`).join('');
  const notes = (Array.isArray(e.notes) ? e.notes : [e.notes]).filter(has).map(n => `<li>${multi(n)}</li>`).join('');

  const st = statusOf(e);
  const MSG = {
    open: e.deadline ? `申込締切：${fmtDay(e.deadline)}` : '下のボタンから応募フォームへ進んでください。',
    soon: `受付は ${e.openDate ? fmtDay(e.openDate) : '近日'} に開始します。`, preparing: '応募フォームは準備中です。公開までお待ちください。',
    full: '定員に達したため、受付を終了しました。', closed: '応募の受付は終了しました。', cancelled: 'この走行会は中止になりました。', past: 'この走行会は終了しました。'
  };
  const entry = `<section class="event-entry" id="entry" aria-labelledby="entry-title"><div><p class="eyebrow eyebrow-light">Entry</p><h2 id="entry-title">応募フォーム</h2><p>${esc(MSG[st])}</p></div>
    ${st === 'open' ? `<a class="button button-light" href="${esc(httpUrl(e.formUrl))}" target="_blank" rel="noopener noreferrer"><span>${esc(e.formLabel || '応募フォームへ進む')}</span>${B.ARROW}</a>`
      : `<span class="event-entry-closed">${STATUS[st][0]}</span>`}</section>`;

  main.innerHTML = `<article class="post-article event-article">
    ${e.image ? `<figure class="post-lead">${Site.img(e.image, e.title, '')}</figure>` : ''}
    ${sec('開催概要', `<dl class="event-table">${rowsOf(e).map(([l, x]) => `<div><dt>${esc(l)}</dt><dd>${multi(x)}${l === '場所' ? `${v.address ? `<br><small>${esc(v.address)}</small>` : ''}${links ? `<span class="event-links">${links}</span>` : ''}` : ''}</dd></div>`).join('')}</dl>`)}
    ${sec('走行会について', e.content ? `<div class="post-content">${B.renderContent(e.content)}</div>` : '')}
    ${sec('参加形式・費用', plans ? `<div class="plan-grid">${plans}</div>` : '')}
    ${sec('タイムスケジュール', schedule ? `<ul class="event-schedule">${schedule}</ul>` : '')}
    ${sec('注意事項', notes ? `<ul class="event-notes">${notes}</ul>` : '')}
    </article><p class="back-link"><a class="text-link" href="track-event.html">走行会の一覧へ戻る ${B.ARROW}</a></p>${entry}`;

  const desc = e.summary || `${e.title}（${when(e)}${venueName(e) ? '・' + venueName(e) : ''}）。${Site.SITE.name}の走行会のご案内。`;
  const ld = [bc.ld];
  if (e.date) ld.push({ '@context': 'https://schema.org', '@type': 'Event', name: e.title, startDate: e.date, endDate: e.endDate || e.date, description: desc,
    eventStatus: `https://schema.org/${st === 'cancelled' ? 'EventCancelled' : 'EventScheduled'}`, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    ...(venueName(e) ? { location: { '@type': 'Place', name: venueName(e), address: v.address || venueName(e) } } : {}), organizer: { '@type': 'Organization', name: Site.SITE.name } });
  B.setSEO({ title: `${e.title} | Track Event`, description: desc, image: e.image, canonicalPath: await B.canonicalFor('track-event', e.id), ld });
});
