// 車両一覧：data/cars.json の nickname / year / engine / category のうち、書いてある項目だけ表示
const CAR_SPECS = [['愛称', 'nickname'], ['年式', 'year'], ['排気量', 'engine'], ['用途', 'category']];
Site.ready(() => Site.render(document.getElementById('car-list'), 'data/cars.json', list =>
  list.map(c => `<article class="card car-card">${Site.img(c.image, c.name)}
    <div class="card-body"><h3>${Site.esc(c.name)}</h3>
    <dl class="spec">${CAR_SPECS.filter(([, k]) => c[k]).map(([l, k]) => `<dt>${l}</dt><dd>${Site.esc(c[k])}</dd>`).join('')}</dl>
    <p>${Site.esc(c.description)}</p></div></article>`).join('')));
