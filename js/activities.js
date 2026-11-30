/* activities.html: 全活動を新しい順 / schedules.html: 今日以降の活動を日付順（同じactivities.jsonを利用）
   activities.html では、newsId を書いた活動のカード全体が対応するNews記事へのリンクになる */
Site.ready(async () => {
  const list = document.getElementById('activity-list'), B = window.Blog;
  // newsId の書き間違い・非公開の記事にはリンクを付けない（リンク切れ防止）
  let posts = null;
  if (list && B) { try { posts = (await B.getPosts()).byId; } catch (err) { console.error(err); } }
  const row = a => {
    const post = posts && a.newsId ? posts.get(a.newsId) : null;
    if (a.newsId && posts && !post) console.warn(`activities.json「${a.title}」: newsId "${a.newsId}" の記事がありません`);
    return `<article class="row${post ? ' activity-row' : ''}">${Site.img(a.image || (post && post.thumbnail) || 'images/placeholder.svg', a.title)}<div class="card-body"><div class="meta">
    <time datetime="${Site.esc(a.date)}">${Site.fmtDate(a.date)}</time><span class="tag">${Site.esc(a.category)}</span></div>
    <h3>${post ? `<a class="post-card-link" href="${B.postUrl(post.id)}">${Site.esc(a.title)}</a>` : Site.esc(a.title)}</h3><p>${Site.esc(a.description)}</p>
    ${post ? `<span class="read-more" aria-hidden="true">記事を読む ${B.ARROW}</span>` : ''}</div></article>`;
  };
  Site.render(list, 'data/activities.json', d => [...d].sort(Site.byDateDesc).map(row).join(''));
  const t = new Date(), today = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  Site.render(document.getElementById('schedule-list'), 'data/activities.json',
    d => d.filter(a => a.date >= today).sort((a, b) => a.date.localeCompare(b.date)).map(row).join(''), '現在、予定は準備中です。');
});
