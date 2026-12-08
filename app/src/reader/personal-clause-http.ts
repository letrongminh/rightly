import type { Db } from '../db/connect.ts';
import type { Llm } from '../select/select.ts';
import { loadReaderProfile, profileIsEmpty } from './profile.ts';
import { personalClauseForProfile, personalProfileOf } from './personal-clause.ts';
import { readerOfSession, sameOrigin, SESSION_COOKIE } from './session.ts';
import { cookieOf } from './session-http.ts';

/**
 * `POST /api/personal-clause` — viết nền câu nối cho một tin, cùng luật phiên và
 * chống gửi chéo trang với `/api/follow` (sameOrigin). Trang tin không chờ API:
 * chưa có câu nối thì trang hiện như cũ, client gọi API rồi chèn câu khi có.
 */

export interface PersonalClauseHttpDeps {
  llm?: Llm;
  auditor?: Llm | null;
  maxTokensPerDay?: number;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function handlePersonalClausePost(
  db: Db,
  request: Request,
  now = new Date(),
  deps: PersonalClauseHttpDeps = {},
): Promise<Response> {
  if (!sameOrigin(request)) return json({ error: 'origin' }, 403);
  const reader = readerOfSession(db, cookieOf(request, SESSION_COOKIE), now);
  if (!reader) return json({ error: 'login' }, 401);
  const body = await readJson(request);
  if (!body) return json({ error: 'json' }, 400);
  const cardId = Number(body.card_id);
  if (!Number.isInteger(cardId) || cardId <= 0) return json({ error: 'card_id' }, 400);

  const profile = loadReaderProfile(db, reader.id);
  if (profileIsEmpty(profile)) {
    return json({ ok: true, card_id: cardId, clause: null, relevant: false, reason: 'no_profile' });
  }

  const result = await personalClauseForProfile(
    db,
    { cardId, profile: personalProfileOf(profile) },
    { now, llm: deps.llm, auditor: deps.auditor, maxTokensPerDay: deps.maxTokensPerDay },
  );
  if (result.status === 'missing_card') return json({ error: 'card' }, 404);
  return json({
    ok: true,
    card_id: cardId,
    clause: result.clause,
    relevant: result.relevant,
    reason: result.status,
  });
}
