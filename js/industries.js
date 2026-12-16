/* Industries page: category search, sort and detail pop-ups. */
(function () {
  var input = document.getElementById('category-search');
  var mainGrid = document.getElementById('category-grid-main');
  var countEl = document.getElementById('category-count');
  var emptyEl = document.getElementById('category-empty');
  var emptyQuery = document.getElementById('category-empty-query');
  var breadcrumb = document.getElementById('cat-breadcrumb');
  var breadcrumbName = document.getElementById('cat-breadcrumb-name');
  var backBtn = document.getElementById('cat-back-btn');
  if (!input || !mainGrid) return;

  var cards = Array.prototype.slice.call(mainGrid.querySelectorAll('.cat-card'));
  var subgrids = Array.prototype.slice.call(document.querySelectorAll('.cat-subgrid'));
  var details = Array.prototype.slice.call(document.querySelectorAll('.cat-detail'));
  var totalCats = cards.length;
  var totalSubs = subgrids.reduce(function (n, g) { return n + g.querySelectorAll('.cat-chip').length; }, 0);
  var defaultCountText = totalCats + ' categories · ' + totalSubs + ' subcategories';
  var backdrop = document.getElementById('cat-modal-backdrop');
  var openSlug = null;
  var openCategoryName = null;
  var openDetail = null;
  var detailTrigger = null;

  function subgridFor(slug) {
    return document.getElementById('cat-subgrid-' + slug);
  }

  function detailFor(slug) {
    return document.getElementById('cat-detail-' + slug);
  }

  function showEmpty(show, query) {
    emptyEl.style.display = show ? 'block' : 'none';
    if (show) emptyQuery.textContent = query;
  }

  function openCategory(slug) {
    var target = subgridFor(slug);
    var card = cards.filter(function (c) { return c.dataset.slug === slug; })[0];
    if (!target || !card) return;
    subgrids.forEach(function (g) { g.hidden = (g !== target); });
    target.querySelectorAll('.cat-chip').forEach(function (chip) { chip.hidden = false; });
    mainGrid.hidden = true;
    breadcrumb.hidden = false;
    openCategoryName = card.querySelector('.cat-card__name').textContent;
    breadcrumbName.textContent = openCategoryName;
    card.setAttribute('aria-expanded', 'true');
    openSlug = slug;
    input.value = '';
    showEmpty(false);
    countEl.textContent = target.querySelectorAll('.cat-chip').length + ' subcategories in ' + openCategoryName;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function closeCategory() {
    subgrids.forEach(function (g) { g.hidden = true; });
    mainGrid.hidden = false;
    breadcrumb.hidden = true;
    cards.forEach(function (c) {
      c.setAttribute('aria-expanded', 'false');
      c.hidden = false;
    });
    openSlug = null;
    openCategoryName = null;
    input.value = '';
    showEmpty(false);
    countEl.textContent = defaultCountText;
  }

  // Subcategory detail opens as a centered modal on top of whatever page
  // state is underneath (main grid or a category's subgrid) — it doesn't
  // touch that state, it just overlays it, so closing it needs no "which
  // level was I on" bookkeeping the way openCategory/closeCategory do.
  function openDetailModal(slug, trigger) {
    var detail = detailFor(slug);
    if (!detail) return;
    details.forEach(function (d) { if (d !== detail) d.hidden = true; });
    detail.hidden = false;
    backdrop.hidden = false;
    detailTrigger = trigger || null;
    openDetail = detail;
    document.body.style.overflow = 'hidden';
    // Force layout so the browser sees the pre-transition (scaled down,
    // transparent) state before we flip the class that animates it in.
    void detail.offsetWidth;
    requestAnimationFrame(function () {
      detail.classList.add('is-open');
      backdrop.classList.add('is-open');
    });
    detail.focus();
  }

  function closeDetailModal() {
    if (!openDetail) return;
    var detail = openDetail;
    detail.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    document.body.style.overflow = '';
    openDetail = null;
    window.setTimeout(function () {
      detail.hidden = true;
      backdrop.hidden = true;
    }, 220);
    if (detailTrigger) detailTrigger.focus();
    detailTrigger = null;
  }

  cards.forEach(function (card) {
    if (card.tagName !== 'BUTTON') return;
    card.addEventListener('click', function () {
      openCategory(card.dataset.slug);
    });
  });

  document.querySelectorAll('.cat-chip').forEach(function (chip) {
    if (chip.tagName !== 'BUTTON') return;
    chip.addEventListener('click', function () {
      openDetailModal(chip.dataset.slug, chip);
    });
  });

  document.querySelectorAll('.cat-detail__close').forEach(function (btn) {
    btn.addEventListener('click', closeDetailModal);
  });

  backdrop.addEventListener('click', closeDetailModal);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openDetail) closeDetailModal();
  });

  if (backBtn) backBtn.addEventListener('click', closeCategory);

  // Sort order applies to the category grid and to every subcategory list.
  // A-Z is the original DOM order; "Most companies" uses the real counts
  // stored in data-companies. Each list keeps its trailing CTA link last.
  var sortBtns = Array.prototype.slice.call(document.querySelectorAll('.cat-sort__btn'));
  var originalOrder = new Map();
  [mainGrid].concat(subgrids).forEach(function (list) {
    originalOrder.set(list, Array.prototype.slice.call(list.children));
  });

  function applySort(mode) {
    originalOrder.forEach(function (items, list) {
      var ordered = items.slice();
      if (mode === 'companies') {
        ordered.sort(function (a, b) {
          return (parseInt(b.dataset.companies, 10) || 0) - (parseInt(a.dataset.companies, 10) || 0);
        });
      }
      // Non-sortable trailing items (CTA link) stay at the end.
      var sortable = ordered.filter(function (el) { return el.dataset.companies !== undefined; });
      var rest = ordered.filter(function (el) { return el.dataset.companies === undefined; });
      sortable.concat(rest).forEach(function (el, i) {
        el.style.setProperty('--i', Math.min(i, 12));
        list.appendChild(el);
      });
      list.classList.remove('cat-list-refresh');
      void list.offsetWidth;
      list.classList.add('cat-list-refresh');
    });
    sortBtns.forEach(function (b) {
      var on = b.dataset.sort === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  sortBtns.forEach(function (b) {
    b.addEventListener('click', function () { applySort(b.dataset.sort); });
  });

  input.addEventListener('input', function () {
    var q = input.value.trim().toLowerCase();

    if (openSlug) {
      var subgrid = subgridFor(openSlug);
      var chips = Array.prototype.slice.call(subgrid.querySelectorAll('.cat-chip'));
      var visible = 0;
      chips.forEach(function (chip) {
        var match = chip.getAttribute('data-name').indexOf(q) !== -1;
        chip.hidden = !match;
        if (match) visible++;
      });
      countEl.textContent = q
        ? (visible + ' of ' + chips.length + ' subcategories')
        : (chips.length + ' subcategories in ' + openCategoryName);
      showEmpty(visible === 0 && !!q, input.value.trim());
      return;
    }

    var visibleCats = 0;
    cards.forEach(function (card) {
      var nameMatch = card.dataset.name.indexOf(q) !== -1;
      var subMatch = false;
      if (!nameMatch && q && card.dataset.slug) {
        var target = subgridFor(card.dataset.slug);
        if (target) {
          subMatch = Array.prototype.slice.call(target.querySelectorAll('.cat-chip')).some(function (chip) {
            return chip.getAttribute('data-name').indexOf(q) !== -1;
          });
        }
      }
      var match = !q || nameMatch || subMatch;
      card.hidden = !match;
      if (match) visibleCats++;
    });

    countEl.textContent = q ? (visibleCats + ' of ' + totalCats + ' categories') : defaultCountText;
    showEmpty(visibleCats === 0 && !!q, input.value.trim());
  });
})();
