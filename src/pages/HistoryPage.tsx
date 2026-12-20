import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { exerciseById } from '../data/exercises';
import { getRoutine } from '../data/routines';
import { amountLabel, dayLabel, weightLabel } from '../components/format';
import {
  clearLog,
  deleteLogEntry,
  getPrefs,
  saveLogEntries,
  setPref,
  useLog,
  type LogEntry,
  type Prefs,
} from '../store/store';

type Backup = { app: 'workout'; version: 1; exportedAt: string; prefs: Prefs; log: LogEntry[] };

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

/** Group entries by day (newest first), then by exercise within the day. */
function groupByDay(log: LogEntry[]) {
  const days = new Map<string, Map<string, LogEntry[]>>();
  for (const e of [...log].reverse()) {
    const day = new Date(e.at).toDateString();
    if (!days.has(day)) days.set(day, new Map());
    const byEx = days.get(day)!;
    if (!byEx.has(e.exerciseId)) byEx.set(e.exerciseId, []);
    byEx.get(e.exerciseId)!.unshift(e);
  }
  return [...days.entries()];
}

export function HistoryPage() {
  const log = useLog();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  const exportAll = () => {
    const backup: Backup = { app: 'workout', version: 1, exportedAt: new Date().toISOString(), prefs: getPrefs(), log };
    download(`workout-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(backup, null, 2));
  };

  const importFile = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as Partial<Backup>;
      if (data.app !== 'workout' || !Array.isArray(data.log)) throw new Error('not a workout backup');
      const entries = data.log.filter((e) => e && typeof e.id === 'string' && exerciseById.has(e.exerciseId));
      saveLogEntries(entries);
      for (const [id, pref] of Object.entries(data.prefs ?? {})) if (exerciseById.has(id)) setPref(id, pref);
      setMessage(`Imported ${entries.length} log entries and your targets.`);
    } catch {
      setMessage('That file is not a backup exported from this app.');
    }
  };

  return (
    <>
      <header className="page-head">
        <h1>History</h1>
        <p className="muted">
          Every set you finish in a routine or log on an exercise page. It is stored in this browser only: export a
          backup to keep it safe or move it to another device.
        </p>
      </header>

      <div className="row row-start">
        <button className="btn btn-ghost" onClick={exportAll}>
          Export backup
        </button>
        <button className="btn btn-ghost" onClick={() => fileInput.current?.click()}>
          Import backup
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importFile(f);
            e.target.value = '';
          }}
        />
        {log.length > 0 && (
          <button
            className="btn btn-ghost btn-danger"
            onClick={() => window.confirm('Delete your whole history? This cannot be undone.') && clearLog()}
          >
            Clear history
          </button>
        )}
      </div>
      {message && <p className="small">{message}</p>}

      {log.length === 0 ? (
        <p className="muted">
          Nothing logged yet. Start a <Link to="/routines">routine</Link> or log a set from any exercise page.
        </p>
      ) : (
        groupByDay(log).map(([day, byEx]) => {
          const first = [...byEx.values()][0][0];
          const routines = new Set([...byEx.values()].flat().map((e) => e.routineId).filter(Boolean));
          return (
            <section key={day} className="history-day">
              <h2>
                {dayLabel(first.at)}
                {routines.size > 0 && (
                  <span className="muted small">
                    {' '}
                    · {[...routines].map((r) => getRoutine(r!)?.name ?? r).join(', ')}
                  </span>
                )}
              </h2>
              <ul className="history-list card">
                {[...byEx.entries()].map(([exId, entries]) => {
                  const ex = exerciseById.get(exId);
                  return (
                    <li key={exId}>
                      <Link to={`/exercise/${exId}`} className="history-ex">
                        {ex?.name ?? exId}
                      </Link>
                      <div className="history-sets">
                        {entries.map((e) => (
                          <span key={e.id} className="set-pill">
                            {amountLabel(e.mode, e.amount)} {weightLabel(e.weight)}
                            {e.side && <span className="muted"> {e.side === 'right' ? 'R' : 'L'}</span>}
                            <button className="icon-btn" aria-label="Delete entry" onClick={() => deleteLogEntry(e.id)}>
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })
      )}
    </>
  );
}
