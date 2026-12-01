/**
 * JSONL Event Logger + localStorage Persistence + .jsonl File Exporter
 */

const STORAGE_EVENTS_KEY = 'ihc_uxagent_events_jsonl_v1';
const STORAGE_RUNS_KEY = 'ihc_uxagent_completed_runs_v1';

function hasLocalStorage() {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

export function loadStoredEvents() {
  if (!hasLocalStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_EVENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function appendLogEvent(entry) {
  if (!entry) return;
  if (!hasLocalStorage()) return;
  try {
    const events = loadStoredEvents();
    events.push(entry);
    // Keep last 3000 events so localStorage never overflows during demos
    const trimmed = events.length > 3000 ? events.slice(events.length - 3000) : events;
    window.localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(trimmed));
  } catch (err) {
    console.warn('Falha ao gravar evento no localStorage:', err);
  }
}

export function loadStoredRuns() {
  if (!hasLocalStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_RUNS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function upsertCompletedRunSummary(summary) {
  if (!summary || !hasLocalStorage()) return;
  try {
    const runs = loadStoredRuns();
    const idx = runs.findIndex((r) => r.sessionId === summary.sessionId);
    if (idx >= 0) {
      runs[idx] = summary;
    } else {
      runs.push(summary);
    }
    window.localStorage.setItem(STORAGE_RUNS_KEY, JSON.stringify(runs));
  } catch (err) {
    console.warn('Falha ao salvar resumo da sessão:', err);
  }
}

export function clearAllStoredLogs() {
  if (!hasLocalStorage()) return;
  window.localStorage.removeItem(STORAGE_EVENTS_KEY);
  window.localStorage.removeItem(STORAGE_RUNS_KEY);
}

export function serializeEventsToJsonl(events) {
  return events.map((ev) => JSON.stringify(ev)).join('\n') + (events.length ? '\n' : '');
}

export function downloadJsonlFile(events, filenamePrefix = 'uxagent_ihc_log') {
  const list = events && events.length > 0 ? events : loadStoredEvents();
  const content = serializeEventsToJsonl(list);
  const blob = new Blob([content], { type: 'application/x-jsonlines;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  a.href = url;
  a.download = `${filenamePrefix}_${stamp}.jsonl`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
