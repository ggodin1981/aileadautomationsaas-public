import { handleLeadSubmitRequest } from '../../server/lead-submit-core.mjs';

export async function handler(event) {
  return handleLeadSubmitRequest({
    method: event.httpMethod,
    path: event.path,
    headers: event.headers ?? {},
    bodyText: event.body ?? '',
  });
}
