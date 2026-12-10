(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s = "") =>
    String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- Nav ---------------- */
  const nav = $("#nav");
  const toggle = $("#nav-toggle");
  const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 20);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const setMenu = open => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
  };
  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  $$("#nav-links a").forEach(a => a.addEventListener("click", () => setMenu(false)));

  // 表示中のセクションをナビでハイライト
  const navLinks = $$("#nav-links a");
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach(s => spy.observe(s));

  /* ---------------- Works ---------------- */
  const works = window.WORKS || [];
  const grid = $("#works-grid");
  const filtersEl = $("#filters");

  // 仮サムネイルの色（シアン〜紫の範囲に収めてテーマに合わせる）
  const hue = str => 180 + ([...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) % 100);
  const thumbHTML = w =>
    w.thumb
      ? `<img src="${esc(w.thumb)}" alt="" loading="lazy">`
      : `<div class="thumb-ph" style="--h:${hue(w.title)}">${esc(w.subtitle || w.title)}</div>`;
  const STAR = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.3l7.1-.7z"/></svg>`;
  const awardBadge = a => `<span class="award">${STAR}${esc(a.name)}</span>`;
  const tagsHTML = tags => `<div class="tags">${(tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>`;

  const cardHTML = (w, i) => `
    <article class="card reveal" tabindex="0" role="button" data-index="${i}" data-category="${esc(w.category)}"
             aria-label="${esc(w.title)} の詳細を開く">
      <div class="card__thumb">
        ${thumbHTML(w)}
        ${w.award ? awardBadge(w.award) : ""}
        ${w.video ? `<span class="card__play">VIDEO</span>` : ""}
      </div>
      <div class="card__body">
        <div class="card__meta"><span>${esc(w.category)}</span><span>${esc(w.year)}</span></div>
        <h3 class="card__title">${esc(w.title)}</h3>
        <p class="card__summary"><strong>${esc(w.problem || w.summary)}</strong></p>
        ${tagsHTML(w.tags)}
      </div>
    </article>`;

  // 学年ごとに分けて表示（year の「○年」から学年を読む。grade: 3 のように直接書いてもOK）
  const gradeOf = w => w.grade ?? +((String(w.year).match(/(\d)\s*年/) || [])[1] || 0);
  const GRADES = window.GRADES || [];
  const gradeIds = [...new Set([...GRADES.map(g => g.grade), ...works.map(gradeOf)])];
  grid.innerHTML = gradeIds.map(g => {
    const items = works.map((w, i) => [w, i]).filter(([w]) => gradeOf(w) === g);
    if (!items.length) return "";
    const info = GRADES.find(x => x.grade === g) || { label: g ? `${g}年次` : "その他", lead: "" };
    return `
      <section class="grade" data-grade="${g}" aria-labelledby="grade-${g}">
        <header class="grade__head reveal">
          <span class="grade__num">YEAR ${String(g).padStart(2, "0")}</span>
          <h3 class="grade__title" id="grade-${g}">${esc(info.label)}</h3>
          <span class="grade__count">${items.length} 作品</span>
          ${info.lead ? `<p class="grade__lead">${esc(info.lead)}</p>` : ""}
        </header>
        <div class="works">${items.map(([w, i]) => cardHTML(w, i)).join("")}</div>
      </section>`;
  }).join("");

  // 絞り込みボタン
  const ALL = "すべて";
  const cats = [ALL, ...new Set(works.map(w => w.category).filter(Boolean))];
  const countOf = c => (c === ALL ? works.length : works.filter(w => w.category === c).length);
  filtersEl.innerHTML = cats.map((c, i) => `
    <button class="filter${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-cat="${esc(c)}">
      ${esc(c)}<span class="filter__count">${countOf(c)}</span>
    </button>`).join("");

  filtersEl.addEventListener("click", e => {
    const btn = e.target.closest(".filter");
    if (!btn) return;
    const cat = btn.dataset.cat;
    $$(".filter", filtersEl).forEach(b => {
      const on = b === btn;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on);
    });
    $$(".card", grid).forEach(card => {
      const show = cat === ALL || card.dataset.category === cat;
      card.classList.toggle("is-hidden", !show);
      if (show && !reduceMotion) {
        card.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }],
          { duration: 400, easing: "cubic-bezier(.2,.8,.2,1)" });
      }
    });
    // 該当する作品が無い学年は見出しごと隠す
    $$(".grade", grid).forEach(sec => {
      sec.hidden = !sec.querySelector(".card:not(.is-hidden)");
    });
  });

  /* ---------------- 横スライド（作品の写真・趣味の写真で共通） ----------------
     root の中に .slider__track（横スクロール）を置き、前後ボタンと枚数表示を付ける。
     page=true なら1枚ずつ、false なら表示幅の8割ずつ送る。 */
  const ARROW = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const initSlider = (root, { page = true, counter = page } = {}) => {
    const track = root.querySelector(".slider__track");
    const slides = [...track.children];
    if (slides.length < 2) return;
    const prev = document.createElement("button");
    const next = document.createElement("button");
    prev.className = "slider__btn slider__btn--prev"; prev.setAttribute("aria-label", "前の写真"); prev.innerHTML = ARROW("M15 18l-6-6 6-6");
    next.className = "slider__btn slider__btn--next"; next.setAttribute("aria-label", "次の写真"); next.innerHTML = ARROW("M9 18l6-6-6-6");
    root.append(prev, next);
    const count = counter ? Object.assign(document.createElement("span"), { className: "slider__count" }) : null;
    if (count) root.append(count);
    const amount = () => track.clientWidth * (page ? 1 : 0.8);
    const index = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    prev.addEventListener("click", e => { e.stopPropagation(); track.scrollBy({ left: -amount(), behavior: "smooth" }); });
    next.addEventListener("click", e => { e.stopPropagation(); track.scrollBy({ left: amount(), behavior: "smooth" }); });
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
      if (count) count.textContent = `${Math.min(slides.length, index() + 1)} / ${slides.length}`;
      // 画面外に送った動画は止める
      if (page) slides.forEach((s, k) => { if (k !== index()) s.querySelector("video")?.pause(); });
    };
    let raf = 0;
    track.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener("resize", update);
    track.querySelectorAll("img").forEach(img => img.complete || img.addEventListener("load", update, { once: true }));
    update();
    root.sliderGo = dir => (dir < 0 ? prev : next).click();
  };

  /* ---------------- Modal ---------------- */
  const modal = $("#modal");
  const media = $("#modal-media");
  const body = $("#modal-body");
  let lastFocus = null;

  // 詳細画面の上部：動画（あれば）→ 写真の順に横スライド
  const mediaHTML = w => {
    const slides = [];
    const v = w.video || "";
    if (/youtube\.com|youtu\.be/.test(v)) {
      const src = v + (v.includes("?") ? "&" : "?") + "rel=0";
      slides.push(`<iframe src="${esc(src)}" title="${esc(w.title)}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`);
    } else if (v) {
      slides.push(`<video src="${esc(v)}" controls playsinline ${w.thumb ? `poster="${esc(w.thumb)}"` : ""}></video>`);
    }
    const images = w.images?.length ? w.images : (w.thumb ? [w.thumb] : []);
    images.forEach((src, k) => slides.push(`<img src="${esc(src)}" alt="${esc(w.title)} の画像 ${k + 1}" ${k ? 'loading="lazy"' : ""}>`));
    if (!slides.length) slides.push(thumbHTML(w));
    return `<div class="slider slider--media"><div class="slider__track">${slides.map(s => `<div class="slider__slide">${s}</div>`).join("")}</div></div>`;
  };

  // コードの見どころ：共通の字下げを取り、コメントだけ色を付ける
  const dedent = src => {
    const lines = String(src).replace(/^\n+|\s+$/g, "").split("\n");
    const pad = Math.min(...lines.filter(l => l.trim()).map(l => l.match(/^ */)[0].length));
    return lines.map(l => l.slice(pad)).join("\n");
  };
  const highlight = src => esc(src).replace(/(\/\/[^\n]*)/g, '<span class="tok-c">$1</span>');
  const codeHTML = list => !list.length ? "" : `
      <h4 class="modal__h">// コードの見どころ</h4>
      ${list.map(c => `
        <figure class="code">
          <figcaption><span class="code__title">${esc(c.title)}</span><span class="code__file">${esc(c.file)}</span></figcaption>
          ${c.note ? `<p class="code__note">${esc(c.note)}</p>` : ""}
          <pre><code>${highlight(dedent(c.src))}</code></pre>
        </figure>`).join("")}`;

  // OrbitEngineの詳細に実フレームと元の検証データを表示する。
  const engineEvidence = `<section class="engine-evidence" aria-labelledby="engine-evidence">
  <h4 id="engine-evidence">描画の最適化と検証</h4>
  <p>FeatureBenchで処理時間を計測し、RenderFeatureCheckで同じ視点の描画結果を比較しました。</p>
  <figure class="engine-panel">
    <figcaption><strong>LODで平均GPU時間を約76%短縮</strong><br>6,144三角形の球を1,000個配置。画面上で小さく見える球ほど、少ない三角形で描画します。</figcaption>
    <div class="bench-chart" role="group" aria-label="LODのGPU時間、単位ミリ秒">
      <div><span>平均・無効</span><span class="bench-bar" style="--value:86%"></span><b>3.58 ms</b></div>
      <div><span>平均・有効</span><span class="bench-bar bench-bar--on" style="--value:21%"></span><b>0.86 ms</b></div>
      <div><span>p95・無効</span><span class="bench-bar" style="--value:100%"></span><b>4.18 ms</b></div>
      <div><span>p95・有効</span><span class="bench-bar bench-bar--on" style="--value:29%"></span><b>1.20 ms</b></div>
    </div>
    <p>FeatureBench · 1920×1080 · Release · VSyncなし · 可変タイムステップ · 各300フレーム。p95は95%のフレームが収まる時間です。</p>
    <div class="engine-frames">
      <figure><a href="images/orbit-lod-off.png"><img src="images/orbit-lod-off.png" alt="LOD無効時に描画した4つの球" loading="lazy"></a><figcaption>無効 · 24,576三角形</figcaption></figure>
      <figure><a href="images/orbit-lod-on.png"><img src="images/orbit-lod-on.png" alt="遠くの3球にLODを適用した実際の描画" loading="lazy"></a><figcaption>有効 · 11,608三角形</figcaption></figure>
    </div>
    <p>比較画像は別の4球シーンで保存した実フレーム（30・60）。遠くの3球を差し替え、画像のPSNRは53.19 dB、差分は125画素でした。</p>
  </figure>
  <section class="engine-panel" aria-labelledby="engine-visibility">
    <h5 id="engine-visibility">遮蔽カリングで壁の裏の描画を省く</h5>
    <p>壁の後ろに立方体1万個を配置。平均CPU描画時間は2.79 → 2.28 ms、p95は4.09 → 3.89 msでした。</p>
    <div class="bench-chart" role="group" aria-label="描画メッシュ数の比較、単位は個">
      <div><span>無効</span><span class="bench-bar" style="--value:100%"></span><b>9,090個</b></div>
      <div><span>有効</span><span class="bench-bar bench-bar--on" style="--value:.87%"></span><b>79個</b></div>
    </div>
    <p>FeatureBench · 1920×1080 · Release · VSyncなし · 可変タイムステップ · 各300フレーム。平均GPU時間は0.51 → 0.43 ms、描画呼び出しは両方とも2回でした。</p>
  </section>
  <section class="engine-panel" aria-labelledby="engine-late-pass">
    <h5 id="engine-late-pass">2段階GPUカリングで、見え始めた物体を同じフレームで描く</h5>
    <ol class="engine-flow">
      <li><strong>前フレームの深度で判定</strong><span>見える物体をまとめ、最初の描画を実行。</span></li>
      <li><strong>現在フレームの深度を生成</strong><span>最初の描画結果から深度ピラミッドを作り直す。</span></li>
      <li><strong>隠れた候補だけ再判定</strong><span>見えるようになった物体を同じフレーム内で追加描画。</span></li>
    </ol>
    <div class="bench-chart" role="group" aria-label="カリング無効時との画像差分、30フレーム合計">
      <div><span>読み戻し方式</span><span class="bench-bar" style="--value:100%"></span><b>1,124画素</b></div>
      <div><span>2段階GPU方式</span><span class="bench-bar bench-bar--on" style="--value:0%"></span><b>0画素</b></div>
    </div>
    <div class="engine-frames">
      <figure><a href="images/orbit-culling-off.png"><img src="images/orbit-culling-off.png" alt="壁の横を移動中のカリング無効フレーム" loading="lazy"></a><figcaption>カリング無効 · フレーム115</figcaption></figure>
      <figure><a href="images/orbit-culling-on.png"><img src="images/orbit-culling-on.png" alt="同一視点を2段階GPUカリング有効で描いたフレーム" loading="lazy"></a><figcaption>2段階GPU方式 · フレーム145（同じカメラ位置）</figcaption></figure>
    </div>
    <p>RenderFeatureCheckで、無効時を基準に同じカメラ移動の30フレームを比較。固定視点でも判定対象204個のうち200個を除外し、画像差分は0画素でした。</p>
  </section>
  <details class="engine-panel">
    <summary>元の計測データと検証ログ</summary>
    <ul class="engine-sources">
      <li><a href="evidence/orbit-lod.csv" download>LODのフレーム別CSV</a> · <a href="evidence/orbit-lod-summary.md" download>計測サマリー</a> · <a href="evidence/orbit-lod-result.txt" download>画像検証ログ</a></li>
      <li><a href="evidence/orbit-occlusion.csv" download>遮蔽カリングのフレーム別CSV</a> · <a href="evidence/orbit-occlusion-summary.md" download>計測サマリー</a></li>
      <li><a href="evidence/orbit-occlusion-result.txt" download>読み戻し方式の検証ログ</a> · <a href="evidence/orbit-gpu-culling-result.txt" download>2段階GPU方式の検証ログ</a></li>
    </ul>
    <p>参照した計測サマリーにCPU・GPUの機種名の記載がないため、機種名は掲載していません。</p>
  </details>
</section>
`;

  const openWork = i => {
    const w = works[i];
    if (!w) return;
    lastFocus = document.activeElement;
    media.innerHTML = mediaHTML(w);

    const specs = Object.entries(w.specs || {});
    body.innerHTML = `
      ${w.logo ? `<img class="modal__logo" src="${esc(w.logo)}" alt="${esc(w.title)} ロゴ">` : ""}
      <p class="modal__meta">${esc(w.category)} · ${esc(w.year)}</p>
      <h3 class="modal__title" id="modal-title">${esc(w.title)}</h3>
      ${w.subtitle ? `<p class="modal__subtitle">${esc(w.subtitle)}</p>` : ""}
      ${w.award ? `<p class="modal__award">${awardBadge(w.award)}<span>${esc(w.award.event)}</span></p>` : ""}
      ${tagsHTML(w.tags)}
      ${w.problem ? `<section class="work-case" aria-label="解いた課題">
        <h4 class="modal__h">${esc(w.problem)}</h4>
        <p>${esc(w.solution)}</p>
      </section>` : ""}
      <div class="modal__desc">${(w.description || [w.summary]).map(p => `<p>${esc(p)}</p>`).join("")}</div>
      ${w.id === "orbit-engine" ? engineEvidence : ""}
      ${w.id !== "orbit-engine" && w.evidence?.length ? `<h4 class="modal__h">検証結果</h4>
        <ul class="points">${w.evidence.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      ${w.points?.length ? `<h4 class="modal__h">// 技術的なポイント</h4>
        <ul class="points">${w.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      ${codeHTML(window.WORK_CODE?.[w.title] || [])}
      ${specs.length ? `<dl class="specs">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
      ${w.links?.length ? `<div class="modal__links">${w.links.map(l =>
        `<a class="btn btn--ghost btn--sm" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join("")}</div>` : ""}
    `;
    modal.showModal();
    modal.scrollTop = 0;
    document.body.style.overflow = "hidden";
    initSlider(media.querySelector(".slider"), { page: true });
  };

  // 代表作は学年別一覧のフィルターに関係なく、同じ詳細画面を開く。
  const featured = $("#featured-works");
  const featuredIds = ["shu-pre", "material-editor", "orbit-break", "orbit-engine", "dolly-frame"];
  featured.innerHTML = featuredIds.map((id, order) => {
    const index = works.findIndex(work => work.id === id);
    if (index < 0) return "";
    const work = works[index];
    const label = work.video ? `${work.title} · 紹介動画` : work.title.split("（")[0];
    return `<button type="button" class="btn ${order === 0 ? "btn--primary" : "btn--ghost"}" data-index="${index}">${esc(label)}</button>`;
  }).join("");
  featured.addEventListener("click", event => {
    const button = event.target.closest("button[data-index]");
    if (button) openWork(Number(button.dataset.index));
  });

  // 詳細画面では ← → キーでも写真を送れる
  modal.addEventListener("keydown", e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.target.closest("input, textarea, video")) return;
    media.querySelector(".slider")?.sliderGo?.(e.key === "ArrowLeft" ? -1 : 1);
  });

  grid.addEventListener("click", e => {
    const card = e.target.closest(".card");
    if (card) openWork(+card.dataset.index);
  });
  grid.addEventListener("keydown", e => {
    const card = e.target.closest(".card");
    if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openWork(+card.dataset.index); }
  });

  $("#modal-close").addEventListener("click", () => modal.close());
  modal.addEventListener("click", e => { if (e.target === modal) modal.close(); }); // 背景クリックで閉じる
  modal.addEventListener("close", () => {
    media.innerHTML = ""; // 動画を停止
    document.body.style.overflow = "";
    lastFocus?.focus?.();
  });

  /* ---------------- Skills: レベル表示 ---------------- */
  $$(".lv[data-level]").forEach(el => {
    const lv = Math.max(0, Math.min(5, +el.dataset.level || 0));
    el.innerHTML = Array.from({ length: 5 }, (_, i) => `<i class="${i < lv ? "on" : ""}"></i>`).join("");
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", `5段階中 ${lv}`);
  });

  /* ---------------- Reveal on scroll ---------------- */
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); revealer.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  $$(".reveal").forEach((el, i) => {
    // 同じ行のカードを少しずつ遅らせる
    if (el.classList.contains("card")) el.style.transitionDelay = `${(i % 3) * 80}ms`;
    revealer.observe(el);
  });

  $("#year").textContent = new Date().getFullYear();

})();

(() => {
  "use strict";
  const canvas = document.querySelector(".site-water");
  if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return;

  // Add the slopes of all active waves before calculating reflections.
  const vertex = `
    attribute vec2 position;
    void main() { gl_Position = vec4(position, 0., 1.); }
  `;
  const fragment = `
    precision mediump float;
    uniform vec2 resolution;
    uniform vec4 drops[8];
    uniform vec4 stains[10];
    void main() {
      vec2 uv = gl_FragCoord.xy / resolution;
      vec2 aspect = resolution / min(resolution.x, resolution.y);
      vec2 slope = vec2(0.);
      float ink = 0.;
      for (int i = 0; i < 8; i++) {
        float age = drops[i].z;
        float strength = drops[i].w;
        vec2 delta = (uv - drops[i].xy) * aspect;
        delta.y *= 1.15;
        float distance = length(delta);
        float behind = age * .43 - distance;
        float front = smoothstep(-.008, .019, behind);
        float tail = exp(-max(behind, 0.) * 20.);
        float life = 1. - smoothstep(.65, 2.4, age);
        float wave = sin(behind * 162. + .23 * sin(uv.x * 91. + uv.y * 63.));
        slope += delta / max(distance, .008) * wave * front * tail * life * strength
          * smoothstep(.0, .018, distance) / (1. + distance * 5.);
      }
      // Ink accumulates below the surface even after the wave is gone.
      for (int i = 0; i < 10; i++) {
        float age = stains[i].z;
        float strength = stains[i].w;
        vec2 delta = (uv - stains[i].xy) * aspect;
        float expansion = smoothstep(.10, 3.5, age);
        vec2 plume = delta + vec2(.036, .087) * expansion;
        float spread = mix(.016, .19, expansion);
        vec2 fringe = vec2(sin(plume.y * 27.), cos(plume.x * 23.)) * .019 * expansion;
        plume += fringe;
        plume.x *= .84;
        ink += exp(-dot(plume, plume) / (spread * spread))
          * smoothstep(.1, .9, age) * strength * .22;
      }

      vec3 normal = normalize(vec3(slope * 2.2, 1.));
      float face = dot(normal, normalize(vec3(-.52, .38, .77)));
      float dark = smoothstep(.045, .57, max(0., .78 - face)) * .54;
      float rim = smoothstep(.02, .45, length(slope)) * .16;
      float light = smoothstep(.83, .97, face);
      float stain = .81 * (1. - exp(-ink * 5.2));
      float alpha = clamp(stain + (dark + rim) * (1. - light * .86), 0., .87);
      gl_FragColor = vec4(.09, .09, .09, alpha);
    }
  `;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  };
  const shaders = [compile(gl.VERTEX_SHADER, vertex), compile(gl.FRAGMENT_SHADER, fragment)];
  if (shaders.some(shader => !shader)) return;
  const program = gl.createProgram();
  shaders.forEach(shader => gl.attachShader(program, shader));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "resolution");
  const dropUniform = gl.getUniformLocation(program, "drops[0]");
  const stainUniform = gl.getUniformLocation(program, "stains[0]");
  const samples = new Float32Array(32);
  const stainSamples = new Float32Array(40);
  const stains = [];
  let nextStain = 0;
  const events = [];
  let next = 0;
  let frame = 0;
  let visible = false;

  // Limit the backing buffer and render only while the tab is visible.
  const draw = ms => {
    const time = ms / 1000;
    if (time >= next) {
      const event = { x: Math.random(), y: Math.random(), time, strength: .55 + Math.random() * .55 };
      events.push(event);
      // Cap deposits to keep white space legible while waves continue.
      if (stains.length < 10 && time >= nextStain) {
        stains.push(event);
        nextStain = time + .65;
      }
      if (events.length > 8) events.shift();
      next = time + .19 + Math.random() * .28;
    }
    const scale = Math.min(1, 820 / Math.max(canvas.clientWidth, canvas.clientHeight));
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    samples.fill(0);
    events.forEach((event, i) => samples.set([event.x, event.y, time - event.time, event.strength], i * 4));
    gl.uniform2f(resolution, width, height);
    gl.uniform4fv(dropUniform, samples);
    stains.forEach((event, i) => stainSamples.set([event.x, event.y, Math.min(4, time - event.time), event.strength], i * 4));
    gl.uniform4fv(stainUniform, stainSamples);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = requestAnimationFrame(draw);
  };
  const update = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) frame = requestAnimationFrame(draw);
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
  document.addEventListener("visibilitychange", update);
})();

(() => {
  const viewer = document.querySelector("#photo-viewer");
  if (!viewer) return;
  const image = viewer.querySelector(".photo-viewer__image");
  const caption = viewer.querySelector("figcaption");
  const navigation = viewer.querySelector(".photo-viewer__nav");
  const count = viewer.querySelector(".photo-viewer__count");
  let opener;
  let previousOverflow;
  let photos = [];
  let index = 0;

  // Read the existing album links to keep captions and original image proportions.
  const renderPhoto = () => {
    const link = photos[index];
    const thumbnail = link.querySelector("img");
    image.src = link.href;
    image.alt = thumbnail.alt;
    caption.textContent = thumbnail.alt;
    count.textContent = (index + 1) + " / " + photos.length;
  };
  const step = amount => {
    index = (index + amount + photos.length) % photos.length;
    renderPhoto();
  };

  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="images/"]');
    const albumControl = event.target.closest(".hobby__album summary, .hobby__single-photo");
    const trigger = albumControl || link;
    if (!trigger || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hobby = trigger.closest(".hobby");
    photos = hobby ? [...hobby.querySelectorAll("a:has(img)")] : link?.querySelector("img") ? [link] : [];
    if (!photos.length) return;
    event.preventDefault();
    opener = trigger;
    previousOverflow = document.body.style.overflow;
    index = Math.max(0, photos.indexOf(link));
    navigation.hidden = photos.length < 2;
    renderPhoto();
    viewer.showModal();
    document.body.style.overflow = "hidden";
  });
  viewer.querySelector(".photo-viewer__close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
    const control = event.target.closest("[data-photo-step]");
    if (control) step(Number(control.dataset.photoStep));
  });
  viewer.addEventListener("keydown", event => {
    if (photos.length < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    step(event.key === "ArrowLeft" ? -1 : 1);
  });
  viewer.addEventListener("close", () => {
    document.body.style.overflow = previousOverflow;
    image.removeAttribute("src");
    opener?.focus({ preventScroll: true });
  });
})();
