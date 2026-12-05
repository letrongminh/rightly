import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const EVENT_TYPES_PATH = join(HERE, '..', '..', '..', 'config', 'event_types.json');

export interface EventTypeInfo {
  evidenceClass: 'firsthand' | 'secondary' | string;
  freshness: 'occurred' | 'observed';
}

interface EventTypesFile {
  types?: Record<string, { evidence_class?: string; freshness?: string }>;
}

let cache: Map<string, EventTypeInfo> | null = null;

export function loadEventTypes(path: string = EVENT_TYPES_PATH): Map<string, EventTypeInfo> {
  if (cache && path === EVENT_TYPES_PATH) return cache;
  const raw = JSON.parse(readFileSync(path, 'utf8')) as EventTypesFile;
  const out = new Map<string, EventTypeInfo>();
  for (const [type, value] of Object.entries(raw.types ?? {})) {
    out.set(type, {
      evidenceClass: value.evidence_class ?? 'firsthand',
      freshness: value.freshness === 'observed' ? 'observed' : 'occurred',
    });
  }
  if (path === EVENT_TYPES_PATH) cache = out;
  return out;
}

export function eventTypeInfo(type: string | null | undefined): EventTypeInfo | null {
  if (!type) return null;
  return loadEventTypes().get(type) ?? null;
}

export function evidenceClassOf(type: string | null | undefined): string {
  return eventTypeInfo(type)?.evidenceClass ?? 'firsthand';
}

export function freshnessOf(type: string | null | undefined): 'occurred' | 'observed' {
  return eventTypeInfo(type)?.freshness ?? 'occurred';
}
