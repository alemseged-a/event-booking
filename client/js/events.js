(function () {
  const { api } = window.GS;

  function fetchList(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
    const qs = params.toString();
    return api(`/events${qs ? `?${qs}` : ''}`, { auth: false }).then((d) => d.events);
  }

  function fetchOne(id) {
    return api(`/events/${id}`, { auth: false }).then((d) => d.event);
  }

  function create(payload) {
    return api('/events', { method: 'POST', body: payload }).then((d) => d.event);
  }

  function update(id, payload) {
    return api(`/events/${id}`, { method: 'PUT', body: payload }).then((d) => d.event);
  }

  function remove(id) {
    return api(`/events/${id}`, { method: 'DELETE' });
  }

  function fetchCategories() {
    return api('/categories', { auth: false }).then((d) => d.categories);
  }

  function fetchVenues() {
    return api('/venues', { auth: false }).then((d) => d.venues);
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso.replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }

  function money(n) {
    const num = Number(n);
    return num === 0 ? 'Free' : `$${num.toFixed(2)}`;
  }

  function seatsBadge(event) {
    const left = event.seats_available;
    if (event.status !== 'published') return `<span class="badge badge-muted">${event.status}</span>`;
    if (left <= 0) return '<span class="badge badge-danger">Sold out</span>';
    if (left <= 10) return `<span class="badge badge-danger">${left} left</span>`;
    return `<span class="badge badge-success">${left} available</span>`;
  }

  function renderCard(event) {
    return `
      <article class="ticket" data-event-id="${event.id}">
        <div class="ticket-body">
          <span class="ticket-category">${event.category_name || 'General'}${event.venue_city ? ' · ' + event.venue_city : ''}</span>
          <h3 class="ticket-title">${escapeHtml(event.title)}</h3>
          <div class="ticket-meta">
            <span><strong>${formatDate(event.start_time)}</strong></span>
            <span>${event.venue_name || 'Venue TBA'}</span>
          </div>
          <p class="ticket-desc">${escapeHtml(event.description || 'No description provided.')}</p>
          <div class="ticket-foot">
            <span class="ticket-price">${money(event.price)}<br/><small>per seat</small></span>
            <button class="btn btn-outline btn-sm" data-action="view-event" data-id="${event.id}">Details</button>
          </div>
        </div>
        <div class="ticket-stub">
          <span class="stub-badge">Admit</span>
          ${seatsBadge(event)}
        </div>
      </article>`;
  }

  function renderGrid(events) {
    if (!events.length) {
      return `<div class="empty-state"><h3>No events match yet</h3><p>Try clearing filters or check back soon.</p></div>`;
    }
    return `<div class="event-grid">${events.map(renderCard).join('')}</div>`;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  window.GS.Events = {
    fetchList, fetchOne, create, update, remove,
    fetchCategories, fetchVenues,
    formatDate, money, seatsBadge, renderCard, renderGrid, escapeHtml,
  };
})();
