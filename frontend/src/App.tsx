import type { HealthResponse } from '@wikidocs/contracts';
import { useEffect, useState } from 'react';

// Proves frontend → backend → database end to end. Styling and the header are Story 1.1b.
export function App() {
  const [database, setDatabase] = useState('checking…');

  useEffect(() => {
    fetch('/v1/health')
      .then(async (res) => {
        const body: unknown = await res.json().catch(() => null);
        // Only the backend answers in JSON, success or error. Anything else came from the dev
        // proxy (a 502 with an empty body), which means the backend itself is down, not the database.
        if (body === null) return setDatabase('backend unreachable');
        setDatabase(res.ok ? (body as HealthResponse).database : `unavailable (${res.status})`);
      })
      .catch(() => setDatabase('backend unreachable'));
  }, []);

  return (
    <main>
      <h1>WikiDocs</h1>
      <p>Database: {database}</p>
    </main>
  );
}
