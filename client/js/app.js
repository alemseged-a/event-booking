(function () {
  const { Store, Events, Bookings, Admin, Auth } = window.GS;
  const appEl = document.getElementById('app');

  // ---------------- Toast ----------------
  let toastTimer = null;
  function toast(message, type = '') {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.className = `toast ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  // ---------------- Modals ----------------
  function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', (e) => closeModal(e.target.closest('.modal-overlay').id));
  });
  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(overlay.id); });
  });

  // ---------------- Header / auth state ----------------
  function refreshHeaderState() {
    const loggedIn = Auth.isLoggedIn();
    const admin = Auth.isAdmin();
    document.querySelectorAll('.auth-only').forEach((el) => el.classList.toggle('hidden', !loggedIn));
    document.querySelectorAll('.guest-only').forEach((el) => el.classList.toggle('hidden', loggedIn));
    document.querySelectorAll('.admin-only').forEach((el) => el.classList.toggle('hidden', !admin));
    if (loggedIn) {
      document.getElementById('userChip').textContent = `${Store.user.full_name} · ${Store.user.role}`;
    }
    document.querySelectorAll('.main-nav a').forEach((a) => {
      a.classList.toggle('active', location.hash.startsWith(a.getAttribute('href')) && a.getAttribute('href') !== '#/' || (a.getAttribute('href') === '#/' && (location.hash === '' || location.hash === '#/')));
    });
  }

  // ---------------- Home / browse view ----------------
  async function renderHome() {
    appEl.innerHTML = `
      <section class="hero">
        <div class="wrap">
          <p class="hero-eyebrow">Capstone project — Web Programming II</p>
          <h1>Find your next night out, gate to gate.</h1>
          <p class="lead">Browse live events, grab a seat, and get a ticket you can actually show up with. Built end-to-end with a secured REST API behind it.</p>
          <form class="search-bar" id="searchForm">
            <input type="text" name="search" placeholder="Search events…" aria-label="Search events" />
            <select name="category"><option value="">All categories</option></select>
            <select name="city"><option value="">All cities</option></select>
            <label class="row" style="color:#F1EADA; font-size:0.85rem; gap:6px;">
              <input type="checkbox" name="upcomingOnly" style="width:auto;" checked /> Upcoming only
            </label>
            <button type="submit" class="btn btn-primary">Search</button>
          </form>
        </div>
      </section>
      <div class="section-heading">
        <h2 id="resultsHeading">Events</h2>
        <span class="muted" id="resultsCount"></span>
      </div>
      <div id="eventsContainer"><p class="muted">Loading events…</p></div>
    `;

    const [categories, venues] = await Promise.all([Events.fetchCategories(), Events.fetchVenues()]);
    const catSelect = document.querySelector('#searchForm select[name="category"]');
    categories.forEach((c) => catSelect.insertAdjacentHTML('beforeend', `<option value="${c.name}">${c.name}</option>`));
    const citySelect = document.querySelector('#searchForm select[name="city"]');
    const cities = [...new Set(venues.map((v) => v.city).filter(Boolean))];
    cities.forEach((c) => citySelect.insertAdjacentHTML('beforeend', `<option value="${c}">${c}</option>`));

    async function loadEvents(filters) {
      const container = document.getElementById('eventsContainer');
      container.innerHTML = '<p class="muted">Loading events…</p>';
      try {
        const events = await Events.fetchList(filters);
        container.innerHTML = Events.renderGrid(events);
        document.getElementById('resultsCount').textContent = `${events.length} found`;
      } catch (err) {
        container.innerHTML = `<div class="empty-state"><h3>Couldn't load events</h3><p>${err.message}</p></div>`;
      }
    }

    document.getElementById('searchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      loadEvents({
        search: fd.get('search'),
        category: fd.get('category'),
        city: fd.get('city'),
        upcomingOnly: fd.get('upcomingOnly') ? 'true' : '',
      });
    });

    loadEvents({ upcomingOnly: 'true' });
  }

  // ---------------- Event detail / booking modal ----------------
  async function showEventDetail(id) {
    const event = await Events.fetchOne(id);
    const loggedIn = Auth.isLoggedIn();
    document.getElementById('bookingModalBody').innerHTML = `
      <p class="eyebrow">${event.category_name || 'General'}${event.venue_city ? ' · ' + event.venue_city : ''}</p>
      <h2>${Events.escapeHtml(event.title)}</h2>
      <p style="color:var(--text-muted); line-height:1.5;">${Events.escapeHtml(event.description || 'No description provided.')}</p>
      <dl class="receipt" style="text-align:left;">
        <dt>When</dt><dd>${Events.formatDate(event.start_time)}</dd>
        <dt>Venue</dt><dd>${Events.escapeHtml(event.venue_name || 'TBA')}</dd>
        <dt>Price</dt><dd>${Events.money(event.price)} / seat</dd>
        <dt>Seats left</dt><dd>${event.seats_available}</dd>
      </dl>
      ${event.status !== 'published' || event.seats_available <= 0
        ? `<p class="form-error">${event.status !== 'published' ? 'This event is not open for booking.' : 'This event is sold out.'}</p>`
        : loggedIn
          ? `<form class="form" id="bookForm" data-event-id="${event.id}">
              <label>Seats
                <input type="number" name="seats" min="1" max="${event.seats_available}" value="1" required />
              </label>
              <p class="form-error hidden" id="bookError"></p>
              <button type="submit" class="btn btn-primary btn-block">Book now</button>
            </form>`
          : `<p class="muted">You need an account to book. <a href="#" id="bookLoginPrompt">Sign in</a> first.</p>`
      }
    `;
    openModal('bookingModal');

    const loginPrompt = document.getElementById('bookLoginPrompt');
    if (loginPrompt) {
      loginPrompt.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal('bookingModal');
        openModal('authModal');
      });
    }

    const bookForm = document.getElementById('bookForm');
    if (bookForm) {
      bookForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const seats = Number(new FormData(bookForm).get('seats'));
        const errEl = document.getElementById('bookError');
        errEl.classList.add('hidden');
        try {
          const booking = await Bookings.create(event.id, seats);
          showBookingReceipt(booking);
        } catch (err) {
          errEl.textContent = err.message;
          errEl.classList.remove('hidden');
        }
      });
    }
  }

  function showBookingReceipt(booking) {
    document.getElementById('bookingModalBody').innerHTML = `
      <div class="receipt">
        <p class="eyebrow">Booked</p>
        <h2>You're in! 🎟️</h2>
        <div class="receipt-ref">${booking.booking_reference}</div>
        <dl>
          <dt>Event</dt><dd>${Events.escapeHtml(booking.event_title)}</dd>
          <dt>When</dt><dd>${Events.formatDate(booking.start_time)}</dd>
          <dt>Seats</dt><dd>${booking.seats_booked}</dd>
          <dt>Total</dt><dd>${Events.money(booking.total_price)}</dd>
        </dl>
        <button class="btn btn-primary btn-block" data-close-modal>Done</button>
      </div>`;
    document.querySelectorAll('#bookingModal [data-close-modal]').forEach((btn) =>
      btn.addEventListener('click', () => closeModal('bookingModal'))
    );
    toast('Booking confirmed — see you there!', 'success');
  }

  // ---------------- My bookings view ----------------
  async function renderMyBookings() {
    if (!Auth.isLoggedIn()) { location.hash = '#/'; openModal('authModal'); return; }
    appEl.innerHTML = `
      <div class="section-heading"><h2>My tickets</h2></div>
      <div id="myBookingsContainer"><p class="muted">Loading your tickets…</p></div>`;
    try {
      const bookings = await Bookings.mine();
      document.getElementById('myBookingsContainer').innerHTML = Bookings.renderTable(bookings);
    } catch (err) {
      document.getElementById('myBookingsContainer').innerHTML = `<div class="empty-state"><h3>Couldn't load tickets</h3><p>${err.message}</p></div>`;
    }
  }

  // ---------------- Admin view ----------------
  let adminTab = 'events';
  async function renderAdmin() {
    if (!Auth.isAdmin()) { location.hash = '#/'; toast('Admin access required.', 'error'); return; }
    appEl.innerHTML = `
      <div class="section-heading"><h2>Admin desk</h2></div>
      <div class="tabs">
        <button class="tab-btn ${adminTab === 'events' ? 'active' : ''}" data-tab="events">Events</button>
        <button class="tab-btn ${adminTab === 'bookings' ? 'active' : ''}" data-tab="bookings">All bookings</button>
        <button class="tab-btn ${adminTab === 'catalog' ? 'active' : ''}" data-tab="catalog">Catalog</button>
      </div>
      <div id="adminContent"><p class="muted">Loading…</p></div>`;

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => { adminTab = btn.dataset.tab; renderAdmin(); });
    });

    const content = document.getElementById('adminContent');
    if (adminTab === 'events') {
      const [events, categories, venues] = await Promise.all([
        Events.fetchList({ includeAll: 'true' }), Events.fetchCategories(), Events.fetchVenues(),
      ]);
      content.innerHTML = `
        <div class="card" style="margin-bottom:24px;">
          <h3>Create a new event</h3>
          ${Admin.eventFormHtml(null, categories, venues)}
        </div>
        <div class="card">
          <h3>All events</h3>
          ${Admin.adminEventsTable(events)}
        </div>`;
      wireEventForm(categories, venues);
      wireEventTableActions(categories, venues);
    } else if (adminTab === 'bookings') {
      const bookings = await Bookings.all();
      content.innerHTML = `<div class="card">${Bookings.renderTable(bookings, { showUser: true })}</div>`;
    } else if (adminTab === 'catalog') {
      const [categories, venues] = await Promise.all([Events.fetchCategories(), Events.fetchVenues()]);
      content.innerHTML = Admin.catalogFormsHtml(categories, venues);
      wireCatalogForms();
    }
  }

  function wireEventForm(categories, venues) {
    const form = document.getElementById('eventForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = document.getElementById('eventFormError');
      errEl.classList.add('hidden');
      const id = form.dataset.eventId;
      try {
        const payload = Admin.readEventForm(form);
        if (id) await Events.update(id, payload); else await Events.create(payload);
        toast(id ? 'Event updated.' : 'Event created.', 'success');
        renderAdmin();
      } catch (err) {
        errEl.textContent = err.details ? err.details.map((d) => d.message).join(' ') : err.message;
        errEl.classList.remove('hidden');
      }
    });
  }

  function wireEventTableActions(categories, venues) {
    document.querySelectorAll('[data-action="edit-event"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const event = await Events.fetchOne(btn.dataset.id);
        document.querySelector('.card h3').scrollIntoView({ behavior: 'smooth' });
        document.querySelector('#adminContent .card').outerHTML = `
          <div class="card" style="margin-bottom:24px;">
            <h3>Edit event</h3>
            ${Admin.eventFormHtml(event, categories, venues)}
          </div>`;
        wireEventForm(categories, venues);
      });
    });
    document.querySelectorAll('[data-action="delete-event"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('Cancel this event? It will be marked cancelled and hidden from public browsing.')) return;
        try {
          await Events.remove(btn.dataset.id);
          toast('Event cancelled.', 'success');
          renderAdmin();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  function wireCatalogForms() {
    const catForm = document.getElementById('categoryForm');
    if (catForm) catForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await window.GS.api('/categories', { method: 'POST', body: { name: new FormData(catForm).get('name') } });
        toast('Category added.', 'success');
        renderAdmin();
      } catch (err) { toast(err.message, 'error'); }
    });
    const venueForm = document.getElementById('venueForm');
    if (venueForm) venueForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(venueForm);
      try {
        await window.GS.api('/venues', {
          method: 'POST',
          body: { name: fd.get('name'), city: fd.get('city'), address: fd.get('address'), capacity: Number(fd.get('capacity')) },
        });
        toast('Venue added.', 'success');
        renderAdmin();
      } catch (err) { toast(err.message, 'error'); }
    });
  }

  // ---------------- Global click delegation (view-event / cancel-booking) ----------------
  document.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-action="view-event"]');
    if (viewBtn) { showEventDetail(viewBtn.dataset.id); return; }

    const cancelBtn = e.target.closest('[data-action="cancel-booking"]');
    if (cancelBtn) {
      if (!confirm('Cancel this booking? Seats will be released back to the event.')) return;
      Bookings.cancel(cancelBtn.dataset.id)
        .then(() => { toast('Booking cancelled.', 'success'); router(); })
        .catch((err) => toast(err.message, 'error'));
    }
  });

  // ---------------- Auth modal wiring ----------------
  document.getElementById('openLoginBtn').addEventListener('click', () => { showPane('login'); openModal('authModal'); });
  document.getElementById('openRegisterBtn').addEventListener('click', () => { showPane('register'); openModal('authModal'); });
  document.getElementById('switchToRegister').addEventListener('click', (e) => { e.preventDefault(); showPane('register'); });
  document.getElementById('switchToLogin').addEventListener('click', (e) => { e.preventDefault(); showPane('login'); });

  function showPane(pane) {
    document.getElementById('loginPane').classList.toggle('hidden', pane !== 'login');
    document.getElementById('registerPane').classList.toggle('hidden', pane !== 'register');
  }

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const errEl = document.getElementById('loginError');
    errEl.classList.add('hidden');
    try {
      await Auth.login(fd.get('email'), fd.get('password'));
      closeModal('authModal');
      refreshHeaderState();
      toast('Welcome back!', 'success');
      router();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  });

  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const errEl = document.getElementById('registerError');
    errEl.classList.add('hidden');
    try {
      await Auth.register(fd.get('fullName'), fd.get('email'), fd.get('password'));
      closeModal('authModal');
      refreshHeaderState();
      toast('Account created — welcome!', 'success');
      router();
    } catch (err) {
      errEl.textContent = err.details ? err.details.map((d) => d.message).join(' ') : err.message;
      errEl.classList.remove('hidden');
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await Auth.logout();
    refreshHeaderState();
    toast('Signed out.');
    location.hash = '#/';
    router();
  });

  window.addEventListener('gs:session-expired', () => {
    refreshHeaderState();
    toast('Your session expired — please sign in again.', 'error');
    openModal('authModal');
  });

  // ---------------- Router ----------------
  function router() {
    refreshHeaderState();
    const hash = location.hash || '#/';
    if (hash.startsWith('#/my-bookings')) renderMyBookings();
    else if (hash.startsWith('#/admin')) renderAdmin();
    else renderHome();
  }

  window.addEventListener('hashchange', router);
  window.addEventListener('DOMContentLoaded', router);
})();
