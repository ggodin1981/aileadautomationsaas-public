import http from 'node:http';
import { handleLeadSubmitRequest } from './lead-submit-core.mjs';

const PORT = Number(process.env.API_PORT || '8787');

const server = http.createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }

  const result = await handleLeadSubmitRequest({
    method: request.method,
    path: request.url,
    headers: request.headers,
    bodyText: Buffer.concat(chunks).toString('utf8'),
  });

  response.writeHead(result.statusCode, result.headers);
  response.end(result.body);
});

server.listen(PORT, () => {
  console.log(`[lead-submit] API listening on http://localhost:${PORT}`);
});
