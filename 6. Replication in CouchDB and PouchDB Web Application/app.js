const localDB = new PouchDB('pokemon');
let remoteDB = null;
let syncHandler = null;

function safe(v) { try { return JSON.stringify(v); } catch { return String(v); } }

function setStatus(msg) {
  document.getElementById('status').textContent = msg;
}

function newId() {
  if (crypto && crypto.randomUUID) return `${crypto.randomUUID()}`;
  return `${Date.now()}${Math.random().toString(16).slice(2)}`;
}

function row(doc) {
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="mono">${doc._id}</td>
    <td><input value="${doc.Name || ''}" data-field="Name" /></td>
    <td><input value="${doc.Number ?? ''}" data-field="Number" /></td>
    <td><input value="${doc['Type 1'] || ''}" data-field="Type 1" /></td>
    <td>
      <button data-action="save">Save</button>
      <button data-action="del">Delete</button>
    </td>
  `;
  tr.dataset.id = doc._id;
  return tr;
}

async function refresh() {
  const res = await localDB.allDocs({ include_docs: true });
  const tbody = document.getElementById('tbody');
  tbody.innerHTML = '';
  res.rows.map(r => r.doc).forEach(d => tbody.appendChild(row(d)));
}

localDB.changes({ since: 'now', live: true, include_docs: true })
  .on('change', refresh)
  .on('error', err => setStatus('changes error ' + err.message));

document.getElementById('createForm').addEventListener('submit', async e => {
  e.preventDefault();
  const Name = document.getElementById('name').value.trim();
  const NumberVal = Number(document.getElementById('number').value);
  const Type1 = document.getElementById('type1').value.trim();

  const doc = { _id: newId(), Name, Number: NumberVal, 'Type 1': Type1 };
  await localDB.put(doc);
  e.target.reset();
  await refresh();

  if (remoteDB) {
    try {
      const res = await localDB.replicate.to(remoteDB);
      console.log('push replicate ok', res);
      setStatus('pushed to remote');
    } catch (err) {
      console.error('push replicate error', err);
      setStatus('push failed: ' + (err && err.message ? err.message : String(err)));
    }
  }
});

document.getElementById('docsTable').addEventListener('click', async e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const tr = e.target.closest('tr');
  const id = tr.dataset.id;
  const old = await localDB.get(id);

  if (btn.dataset.action === 'del') {
    await localDB.remove(old);
    return;
  }

  if (btn.dataset.action === 'save') {
    const inputs = [...tr.querySelectorAll('input')];
    const updated = { ...old };
    inputs.forEach(inp => {
      const field = inp.dataset.field;
      updated[field] = field === 'Number' ? Number(inp.value) : inp.value;
    });
    await localDB.put(updated);
  }
});

function buildRemoteDB() {
  const baseUrl = document.getElementById('remoteUrl').value.trim();
  const user = document.getElementById('username').value.trim();
  const pass = document.getElementById('password').value;

  const opts = {
    skip_setup: false,
    fetch: function (u, opts) {
      opts = opts || {};
      opts.credentials = 'include';
      return PouchDB.fetch(u, opts);
    }
  };

  if (user.length > 0) {
    opts.auth = { username: user, password: pass || '' };
  }

  return new PouchDB(baseUrl, opts);
}

document.getElementById('connectBtn').addEventListener('click', async () => {
  try {
    if (syncHandler) syncHandler.cancel();
    remoteDB = buildRemoteDB();

    syncHandler = PouchDB.sync(localDB, remoteDB, { live: true, retry: true })
        .on('change', info => { console.log('sync change', info); setStatus('change'); })
        .on('paused', err => { console.log('sync paused', err); setStatus('paused ' + (err ? err.status : '')); })
        .on('active', () => { console.log('sync active'); setStatus('active'); })
        .on('denied', err => { console.warn('sync denied', err); setStatus('denied ' + (err && err.status)); })
        .on('error', err => { console.error('sync error', err); setStatus('error ' + (err && err.status)); })
        .on('complete', info => { console.log('sync complete', info); setStatus('complete'); });


    setStatus('syncing...');
    await refresh();
  } catch (err) {
    setStatus('connect error ' + err.message);
  }
});

refresh();
