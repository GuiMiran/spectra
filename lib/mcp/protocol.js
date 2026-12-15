'use strict';

// Minimal MCP server over newline-delimited JSON-RPC 2.0 on stdio (ADR-0027).
// Dependency-free. Declares only the `tools` capability.

const SUPPORTED_PROTOCOL_VERSIONS = Object.freeze(['2025-11-25', '2025-06-18', '2025-03-26']);
const LATEST_PROTOCOL_VERSION = SUPPORTED_PROTOCOL_VERSIONS[0];
const MAX_LINE_BYTES = 1024 * 1024;

const ERRORS = Object.freeze({
  PARSE: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL: -32603,
});

class ProtocolError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validId = id => typeof id === 'string' || (typeof id === 'number' && Number.isFinite(id));

/**
 * @param {{ input: NodeJS.ReadableStream, output: NodeJS.WritableStream,
 *   serverInfo: { name: string, version: string }, instructions: string,
 *   listTools: () => object[], callTool: (name: string, args: object) => object }} options
 */
function createServer({ input, output, serverInfo, instructions, listTools, callTool }) {
  // Lifecycle: new → initializing (initialize answered) → ready (notifications/initialized).
  let state = 'new';
  let buffer = Buffer.alloc(0);
  let discarding = false;
  // Backpressure: complete lines wait here while the client is not reading stdout.
  // Input is paused at the same time, so this queue holds at most one input chunk.
  const pending = [];
  let blocked = false;
  let closed = false;

  function send(message) {
    if (output.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`) === false) blocked = true;
  }
  function sendError(id, code, message) {
    send({ id: id === undefined ? null : id, error: { code, message } });
  }

  function dispatch(method, params) {
    if (method === 'initialize') {
      if (!isObject(params) || typeof params.protocolVersion !== 'string') {
        throw new ProtocolError(ERRORS.INVALID_PARAMS, 'initialize requires params.protocolVersion.');
      }
      if (state !== 'new') throw new ProtocolError(ERRORS.INVALID_REQUEST, 'Server already initialized.');
      state = 'initializing';
      const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(params.protocolVersion)
        ? params.protocolVersion
        : LATEST_PROTOCOL_VERSION;
      return { protocolVersion, capabilities: { tools: { listChanged: false } }, serverInfo, instructions };
    }
    if (method === 'ping') return {};
    if (state !== 'ready') throw new ProtocolError(ERRORS.INVALID_REQUEST, 'Server not initialized.');
    if (method === 'tools/list') return { tools: listTools() };
    if (method === 'tools/call') {
      if (!isObject(params) || typeof params.name !== 'string') {
        throw new ProtocolError(ERRORS.INVALID_PARAMS, 'tools/call requires params.name.');
      }
      if (params.arguments !== undefined && !isObject(params.arguments)) {
        throw new ProtocolError(ERRORS.INVALID_PARAMS, 'tools/call arguments must be an object.');
      }
      return callTool(params.name, params.arguments || {});
    }
    throw new ProtocolError(ERRORS.METHOD_NOT_FOUND, `Method not found: ${method}`);
  }

  function handleLine(line) {
    if (line.trim() === '') return;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      sendError(null, ERRORS.PARSE, 'Parse error.');
      return;
    }
    if (!isObject(message) || message.jsonrpc !== '2.0') {
      sendError(isObject(message) && validId(message.id) ? message.id : null, ERRORS.INVALID_REQUEST, 'Invalid JSON-RPC 2.0 message.');
      return;
    }
    const hasId = Object.prototype.hasOwnProperty.call(message, 'id');
    if (typeof message.method !== 'string') {
      // Responses from the client are not expected; malformed requests are rejected.
      if (hasId && !('result' in message) && !('error' in message)) {
        sendError(validId(message.id) ? message.id : null, ERRORS.INVALID_REQUEST, 'Missing method.');
      }
      return;
    }
    if (!hasId) {
      // Honoured only after initialize was answered; a premature notification is ignored.
      if (message.method === 'notifications/initialized' && state === 'initializing') state = 'ready';
      return; // notifications never receive a response
    }
    if (!validId(message.id)) {
      sendError(null, ERRORS.INVALID_REQUEST, 'Invalid request id.');
      return;
    }
    try {
      send({ id: message.id, result: dispatch(message.method, message.params) });
    } catch (error) {
      if (error instanceof ProtocolError) sendError(message.id, error.code, error.message);
      else sendError(message.id, ERRORS.INTERNAL, 'Internal error.');
    }
  }

  function processLine(line) {
    if (line === null) {
      sendError(null, ERRORS.INVALID_REQUEST, `Request exceeds ${MAX_LINE_BYTES} bytes.`);
      return;
    }
    handleLine(line.toString('utf8'));
  }

  function drainPending() {
    while (!blocked && !closed && pending.length) processLine(pending.shift());
    if (blocked && !closed) {
      if (typeof input.pause === 'function') input.pause();
      output.once('drain', onDrain);
    }
  }

  function onDrain() {
    blocked = false;
    drainPending();
    if (!blocked && !closed && typeof input.resume === 'function') input.resume();
  }

  function onData(chunk) {
    buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
    let index;
    while ((index = buffer.indexOf(0x0a)) !== -1) {
      const line = buffer.subarray(0, index);
      buffer = buffer.subarray(index + 1);
      if (discarding) { discarding = false; continue; }
      pending.push(line.length > MAX_LINE_BYTES ? null : line);
    }
    if (buffer.length > MAX_LINE_BYTES) {
      if (!discarding) pending.push(null);
      discarding = true;
      buffer = Buffer.alloc(0);
    }
    if (!blocked) drainPending();
  }

  input.on('data', onData);
  return {
    handleLine,
    close: () => {
      closed = true;
      pending.length = 0;
      input.off('data', onData);
      output.off('drain', onDrain);
    },
  };
}

module.exports = { ERRORS, LATEST_PROTOCOL_VERSION, MAX_LINE_BYTES, ProtocolError, SUPPORTED_PROTOCOL_VERSIONS, createServer };
