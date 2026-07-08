(function () {
  const { Events } = window.GS;

  function eventFormHtml(event, categories, venues) {
    const e = event || {};
    const catOptions = categories.map((c) => `<option value="${c.id}" ${e.category_id === c.id ? 'selected' : ''}>${c.name}</option>`).join('');
    const venueOptions = venues.map((v) => `<option value="${v.id}" ${e.venue_id === v.id ? 'selected' : ''}>${v.name} (${v.city || 'n/a'})</option>`).join('');
    const toLocalInput = (iso) => {
      if (!iso) return '';
      const d = new Date(iso.replace(' ', 'T'));
      if (Number.isNaN(d.getTime())) return '';
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    return `
      <form class="form" id="eventForm" data-event-id="${e.id || ''}">
        <label>Title
          <input type="text" name="title" required value="${e.title ? Events.escapeHtml(e.title) : ''}" />
        </label>
        <label>Description
          <textarea name="description" rows="3">${e.description ? Events.escapeHtml(e.description) : ''}</textarea>
        </label>
        <div class="form-row">
          <label>Category
            <select name="categoryId"><option value="">— None —</option>${catOptions}</select>
          </label>
          <label>Venue
            <select name="venueId"><option value="">— None —</option>${venueOptions}</select>
          </label>
        </div>
        <div class="form-row">
          <label>Starts
            <input type="datetime-local" name="startTime" required value="${toLocalInput(e.start_time)}" />
          </label>
          <label>Ends
            <input type="datetime-local" name="endTime" value="${toLocalInput(e.end_time)}" />
          </label>
        </div>
        <div class="form-row">
          <label>Price (USD)
            <input type="number" name="price" min="0" step="0.01" required value="${e.price != null ? e.price : '0'}" />
          </label>
          <label>Total seats
            <input type="number" name="totalSeats" min="1" required value="${e.total_seats != null ? e.total_seats : ''}" />
          </label>
        </div>
        <label>Status
          <select name="status">
            <option value="draft" ${e.status === 'draft' ? 'selected' : ''}>Draft</option>
            <option value="published" ${!e.status || e.status === 'published' ? 'selected' : ''}>Published</option>
            <option value="cancelled" ${e.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </label>
        <p class="form-error hidden" id="eventFormError"></p>
        <button type="submit" class="btn btn-primary btn-block">${e.id ? 'Save changes' : 'Create event'}</button>
      </form>`;
  }

  function readEventForm(formEl) {
    const fd = new FormData(formEl);
    const toIso = (val) => (val ? new Date(val).toISOString() : undefined);
    return {
      title: fd.get('title').trim(),
      description: fd.get('description').trim() || undefined,
      categoryId: fd.get('categoryId') ? Number(fd.get('categoryId')) : undefined,
      venueId: fd.get('venueId') ? Number(fd.get('venueId')) : undefined,
      startTime: toIso(fd.get('startTime')),
      endTime: fd.get('endTime') ? toIso(fd.get('endTime')) : undefined,
      price: Number(fd.get('price')),
      totalSeats: Number(fd.get('totalSeats')),
      status: fd.get('status'),
    };
  }

  function adminEventRow(event) {
    return `
      <tr data-event-id="${event.id}">
        <td>${Events.escapeHtml(event.title)}</td>
        <td>${Events.formatDate(event.start_time)}</td>
        <td>${event.seats_booked}/${event.total_seats}</td>
        <td>${Events.money(event.price)}</td>
        <td><span class="badge ${event.status === 'published' ? 'badge-success' : 'badge-muted'}">${event.status}</span></td>
        <td class="row">
          <button class="btn btn-outline btn-sm" data-action="edit-event" data-id="${event.id}">Edit</button>
          <button class="btn btn-danger btn-sm" data-action="delete-event" data-id="${event.id}">Cancel</button>
        </td>
      </tr>`;
  }

  function adminEventsTable(events) {
    if (!events.length) return `<div class="empty-state"><h3>No events yet</h3><p>Create your first event above.</p></div>`;
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Title</th><th>Starts</th><th>Seats</th><th>Price</th><th>Status</th><th></th></tr></thead>
          <tbody>${events.map(adminEventRow).join('')}</tbody>
        </table>
      </div>`;
  }

  function catalogFormsHtml(categories, venues) {
    return `
      <div class="form-row" style="align-items:start;">
        <div class="card stack">
          <h3>Categories</h3>
          <ul>${categories.map((c) => `<li>${Events.escapeHtml(c.name)}</li>`).join('') || '<li>None yet</li>'}</ul>
          <form class="form" id="categoryForm">
            <label>New category name<input type="text" name="name" required /></label>
            <button type="submit" class="btn btn-outline btn-sm">Add category</button>
          </form>
        </div>
        <div class="card stack">
          <h3>Venues</h3>
          <ul>${venues.map((v) => `<li>${Events.escapeHtml(v.name)} — ${Events.escapeHtml(v.city || 'n/a')} (cap. ${v.capacity})</li>`).join('') || '<li>None yet</li>'}</ul>
          <form class="form" id="venueForm">
            <label>Name<input type="text" name="name" required /></label>
            <label>City<input type="text" name="city" /></label>
            <label>Address<input type="text" name="address" /></label>
            <label>Capacity<input type="number" name="capacity" min="1" required /></label>
            <button type="submit" class="btn btn-outline btn-sm">Add venue</button>
          </form>
        </div>
      </div>`;
  }

  window.GS.Admin = { eventFormHtml, readEventForm, adminEventsTable, catalogFormsHtml };
})();
