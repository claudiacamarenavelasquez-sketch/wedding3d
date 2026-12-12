const SEAT_ID = /^(?:M[1-6]-(?:0[1-9]|1[0-9]|2[0-4])|A[1-4]-0[1-6]|L[12]-(?:0[1-9]|1[0-6]))$/;

// Public endpoint: read-only seating data for anyone with the link.
// Deploy as "Execute as me" and access "Anyone", but never enable writes here.
function doGet(e) {
  if (e && e.parameter && e.parameter.mode === 'public') {
    const callback = String(e.parameter.callback || '');
    if (!/^wedding3dPublic_[A-Za-z0-9_]{1,64}$/.test(callback)) {
      return ContentService.createTextOutput('Invalid callback');
    }
    try {
      const spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
      if (!spreadsheetId) throw new Error('La hoja no está configurada.');
      const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName('Asientos');
      const seating = readRows_(sheet);
      const data = {ok:true, assignments:seating.assignments};
      return ContentService.createTextOutput(callback + '(' + JSON.stringify(data) + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    } catch (error) {
      const data = {ok:false, error:'No se pudo cargar la distribución.'};
      return ContentService.createTextOutput(callback + '(' + JSON.stringify(data) + ');')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
  }
  // The public /exec view is intentionally read-only. Editors use the
  // OAuth-protected Vercel page to make changes.
  return HtmlService.createHtmlOutput('<p>Abre el plano 3D desde <a href="https://layoutwedding.vercel.app">Wedding 3D</a>.</p>')
    .setTitle('Claudia & Jorge · Wedding 3D');
}

function openBook_() {
  const properties = PropertiesService.getScriptProperties();
  const allowed = (properties.getProperty('EDITOR_EMAILS') || '').toLowerCase().split(',').map(email => email.trim());
  const email = Session.getActiveUser().getEmail().toLowerCase();
  if (!email || !allowed.includes(email)) throw new Error('Cuenta no autorizada.');
  const id = properties.getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Falta configurar la hoja de asientos.');
  return SpreadsheetApp.openById(id);
}

function readSeating() {
  const book = openBook_();
  const state = readRows_(book.getSheetByName('Asientos'));
  return { revision: state.revision, assignments: state.assignments };
}

function readRows_(sheet) {
  if (!sheet || sheet.getLastRow() !== 201) throw new Error('La hoja debe contener los 200 puestos.');
  const rows = sheet.getRange('A1:G201').getValues();
  const assignments = {};
  const seen = new Set();
  for (const [id, table, number, type, guest] of rows.slice(1)) {
    if (!SEAT_ID.test(id) || seen.has(id) || table !== id.split('-')[0] ||
        number !== Number(id.slice(-2)) || type !== (id[0] === 'M' ? 'Curva' : id[0] === 'A' ? 'Alta' : 'Lounge') ||
        typeof guest !== 'string') throw new Error('La hoja contiene un asiento inválido.');
    seen.add(id);
    if (guest) assignments[id] = guest;
  }
  return { rows, assignments, revision: revision_(rows[1][6], assignments) };
}

function revision_(version, assignments) {
  const entries = Object.keys(assignments).sort().map(id => [id, assignments[id]]);
  const fingerprint = JSON.stringify([version, entries]);
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, fingerprint));
}

function saveSeating(revision, changes, onlyVacant) {
  const book = openBook_();
  if (!Array.isArray(changes) || !changes.length || changes.length > 200) throw new Error('Cambios inválidos.');
  const proposed = new Map();
  for (const change of changes) {
    if (!change || typeof change.id !== 'string' || !SEAT_ID.test(change.id) || proposed.has(change.id) ||
        typeof change.name !== 'string' || change.name.length > 120 || /[\x00-\x1F\x7F]/.test(change.name)) {
      throw new Error('Verifica los IDs y los nombres (máximo 120 caracteres).');
    }
    proposed.set(change.id, change.name.trim());
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sheet = book.getSheetByName('Asientos');
    const state = readRows_(sheet);
    if (state.revision !== revision) return { conflict: true };

    const requests = [];
    const next = { ...state.assignments };
    for (let row = 1; row < state.rows.length; row++) {
      const [id, , , , current] = state.rows[row];
      if (!proposed.has(id)) continue;
      const name = proposed.get(id);
      if (name === current) continue;
      if (onlyVacant && current) return { occupied: id };
      if (name) next[id] = name;
      else delete next[id];
      requests.push(update_(sheet.getSheetId(), row, 4, [name, name ? 'Asignado' : 'Libre']));
    }
    // Existing identical names in Hoja 5 may be different people.
    // Preserve them; only reject newly introduced duplicates.
    const keyOf = name => name.normalize('NFC').replace(/\s+/g, ' ').toLocaleLowerCase('es');
    for (const [id, name] of proposed) {
      if (!name || name === (state.assignments[id] || '')) continue;
      const other = Object.entries(next).find(([seatId, guest]) =>
        seatId !== id && keyOf(guest) === keyOf(name));
      if (other) return { duplicate: other[0] };
    }
    if (!requests.length) return { revision: state.revision, assignments: next };

    const version = Utilities.getUuid();
    const backup = book.getSheetByName('Respaldos');
    const snapshot = JSON.stringify({ assignments: state.assignments });
    if (snapshot.length > 50000 || !backup) throw new Error('No se pudo preparar el respaldo.');
    requests.push(update_(sheet.getSheetId(), 1, 6, [version]));
    requests.push({ appendCells: {
      sheetId: backup.getSheetId(), fields: 'userEnteredValue',
      rows: [{ values: [new Date().toISOString(), state.revision, snapshot, version].map(stringCell_) }]
    } });
    Sheets.Spreadsheets.batchUpdate({ requests }, book.getId());
    return { revision: revision_(version, next), assignments: next };
  } finally {
    lock.releaseLock();
  }
}

function stringCell_(value) {
  return { userEnteredValue: { stringValue: value } };
}

function update_(sheetId, rowIndex, columnIndex, values) {
  return { updateCells: {
    start: { sheetId, rowIndex, columnIndex },
    rows: [{ values: values.map(stringCell_) }],
    fields: 'userEnteredValue'
  } };
}
