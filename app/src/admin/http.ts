import type { Db } from '../db/connect.ts';
import { restoreCard, removeCard } from '../cards/lifecycle.ts';
import { sameOrigin } from '../reader/session.ts';
import { setSourceCadence } from '../worker/admin.ts';
import { splitEntityFromParent } from '../company/lineage.ts';
import { adminActor, adminReaderOf, notFoundResponse } from './access.ts';
import { adminWorkerConfig } from './config.ts';

/**
 * POST dưới /api/admin/*: chỉ CPO, kiểm Origin cùng host, rồi gọi các hàm đã có
 * audit (`removeCard`, `restoreCard`, `setSourceCadence`) với actor CPO_ACTOR.
 * Form chạy không cần JS: xong thì redirect về /admin#go kèm thông báo.
 */

function redirect(location: string): Response {
  return new Response(null, {
    status: 303,
    headers: { location, 'cache-control': 'no-store' },
  });
}

function backError(message: string): Response {
  return redirect(`/admin?go=error&msg=${encodeURIComponent(message)}#go`);
}

function badOrigin(): Response {
  return new Response('Sai nguồn yêu cầu.', {
    status: 403,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/** Nhận `12`, `/news/12`, `https://…/news/12?ref=abc`; trả null khi không đọc được. */
export function parseCardRef(raw: string): number | null {
  const text = raw.trim();
  if (text.length === 0) return null;
  const direct = /^(\d{1,12})$/.exec(text);
  if (direct) return Number(direct[1]);
  const link = /(?:^|\/)news\/(\d{1,12})(?:$|[/?#\s])/.exec(text);
  return link ? Number(link[1]) : null;
}

export function handleAdminCards(
  db: Db,
  request: Request,
  now = new Date(),
): Promise<Response> | Response {
  if (request.method.toUpperCase() !== 'POST') return notFoundResponse();
  if (!adminReaderOf(db, request, now)) return notFoundResponse();
  if (!sameOrigin(request)) return badOrigin();
  return cardsAction(db, request, now);
}

async function cardsAction(db: Db, request: Request, now: Date): Promise<Response> {
  const cfg = adminWorkerConfig();
  let actor: string;
  try {
    actor = adminActor(cfg);
  } catch (error) {
    return backError(error instanceof Error ? error.message : String(error));
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return backError('Không đọc được biểu mẫu.');
  }
  const action = String(form.get('action') ?? 'remove');
  const cardId = parseCardRef(String(form.get('card') ?? ''));
  if (cardId === null) {
    return backError('Không đọc được mã tin. Nhập số hoặc dán link /news/<id>.');
  }

  try {
    if (action === 'restore') {
      restoreCard(db, cardId, { actor, now });
      return redirect('/admin?go=restored#go');
    }
    const reason = String(form.get('reason') ?? '').trim();
    if (reason.length === 0) return backError('Gỡ tin cần lý do.');
    removeCard(db, cardId, { actor, reason, now });
    return redirect('/admin?go=removed#go');
  } catch (error) {
    return backError(error instanceof Error ? error.message : String(error));
  }
}

export function handleAdminEntities(
  db: Db,
  request: Request,
  now = new Date(),
): Promise<Response> | Response {
  if (request.method.toUpperCase() !== 'POST') return notFoundResponse();
  if (!adminReaderOf(db, request, now)) return notFoundResponse();
  if (!sameOrigin(request)) return badOrigin();
  return entitiesAction(db, request, now);
}

async function entitiesAction(db: Db, request: Request, now: Date): Promise<Response> {
  const cfg = adminWorkerConfig();
  let actor: string;
  try {
    actor = adminActor(cfg);
  } catch (error) {
    return backError(error instanceof Error ? error.message : String(error));
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return backError('Không đọc được biểu mẫu.');
  }
  const action = String(form.get('action') ?? 'split');
  const entityId = String(form.get('entity_id') ?? '').trim();
  if (entityId.length === 0) return backError('Thiếu mã sản phẩm.');
  try {
    if (action !== 'split') return backError('Thao tác không hợp lệ.');
    splitEntityFromParent(db, entityId, actor, now);
    return redirect('/admin?go=split#go');
  } catch (error) {
    return backError(error instanceof Error ? error.message : String(error));
  }
}

export function handleAdminSources(
  db: Db,
  request: Request,
  now = new Date(),
): Promise<Response> | Response {
  if (request.method.toUpperCase() !== 'POST') return notFoundResponse();
  if (!adminReaderOf(db, request, now)) return notFoundResponse();
  if (!sameOrigin(request)) return badOrigin();
  return sourcesAction(db, request, now);
}

async function sourcesAction(db: Db, request: Request, now: Date): Promise<Response> {
  const cfg = adminWorkerConfig();
  let actor: string;
  try {
    actor = adminActor(cfg);
  } catch (error) {
    return backError(error instanceof Error ? error.message : String(error));
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return backError('Không đọc được biểu mẫu.');
  }
  const sourceId = String(form.get('source_id') ?? '').trim();
  const cadence = String(form.get('cadence') ?? '').trim();
  const rawCap = String(form.get('month_cap_usd') ?? '').trim();
  let monthCapUsd: number | null = null;
  if (rawCap.length > 0) {
    const parsed = Number(rawCap.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed < 0) {
      return backError('Trần tháng phải là số USD >= 0 hoặc để trống.');
    }
    monthCapUsd = parsed;
  }

  try {
    setSourceCadence(db, sourceId, { by: actor, cadence, monthCapUsd }, now, cfg);
    return redirect('/admin?go=cadence#go');
  } catch (error) {
    return backError(error instanceof Error ? error.message : String(error));
  }
}
