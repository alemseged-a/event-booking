(function () {
  const { api } = window.GS;

  function create(eventId, seats) {
    return api('/bookings', { method: 'POST', body: { eventId, seats } }).then((d) => d.booking);
  }

  function mine() {
    return api('/bookings/me').then((d) => d.bookings);
  }

  function all() {
    return api('/bookings').then((d) => d.bookings);
  }

  function cancel(id) {
    return api(`/bookings/${id}`, { method: 'DELETE' }).then((d) => d.booking);
  }

  function renderRow(booking, { showUser = false } = {}) {
    const { formatDate, money, escapeHtml } = window.GS.Events;
    const isCancelled = booking.status === 'cancelled';
    return `
      <tr data-booking-id="${booking.id}">
        <td><code>${booking.booking_reference}</code></td>
        <td>${escapeHtml(booking.event_title)}</td>
        ${showUser ? `<td>${escapeHtml(booking.user_name)}<br/><small>${escapeHtml(booking.user_email)}</small></td>` : ''}
        <td>${formatDate(booking.start_time)}</td>
        <td>${booking.seats_booked}</td>
        <td>${money(booking.total_price)}</td>
        <td><span class="badge ${isCancelled ? 'badge-muted' : 'badge-success'}">${booking.status}</span></td>
        <td>${isCancelled ? '—' : `<button class="btn btn-danger btn-sm" data-action="cancel-booking" data-id="${booking.id}">Cancel</button>`}</td>
      </tr>`;
  }

  function renderTable(bookings, { showUser = false } = {}) {
    if (!bookings.length) {
      return `<div class="empty-state"><h3>No tickets yet</h3><p>Once you book an event, it'll show up here.</p></div>`;
    }
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Reference</th><th>Event</th>${showUser ? '<th>Booked by</th>' : ''}<th>When</th><th>Seats</th><th>Total</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>${bookings.map((b) => renderRow(b, { showUser })).join('')}</tbody>
        </table>
      </div>`;
  }

  window.GS.Bookings = { create, mine, all, cancel, renderTable };
})();
