/*
 * A loose stand-in for Fastify's types, for the local typecheck only (see CLAUDE.md): no sibling
 * project has Fastify installed. Render's build checks against the real types.
 */
declare module 'fastify' {
  export interface FastifyRequest {
    body: unknown;
    params: unknown;
    headers: Record<string, string | string[] | undefined> & { authorization?: string };
    log: { error(value: unknown): void; info(value: unknown, message?: string): void };
  }
  export interface FastifyReply {
    code(status: number): FastifyReply;
    send(payload?: unknown): FastifyReply;
  }
  type Handler = (request: FastifyRequest, reply: FastifyReply) => unknown;
  type Method = { (path: string, handler: Handler): void; (path: string, options: object, handler: Handler): void };
  export interface FastifyInstance {
    get: Method;
    post: Method;
    put: Method;
    patch: Method;
    register(plugin: unknown, options?: object): Promise<void>;
    setErrorHandler(handler: (error: unknown, request: FastifyRequest, reply: FastifyReply) => void): void;
    inject(options: { method: string; url: string; headers?: Record<string, string>; payload?: unknown }): Promise<{ statusCode: number; json(): any; body: string; headers: Record<string, string | string[] | number | undefined> }>;
    ready(): Promise<unknown>;
    listen(options: { port: number; host: string }): Promise<string>;
    close(): Promise<void>;
    log: { info(value: unknown, message?: string): void; error(value: unknown): void };
  }
  export type FastifyPluginAsync = (app: FastifyInstance) => Promise<void>;
  export default function Fastify(options?: object): FastifyInstance;
}
declare module '@fastify/cors' {
  const cors: unknown;
  export default cors;
}
declare module '@fastify/rate-limit' {
  const rateLimit: unknown;
  export default rateLimit;
}
