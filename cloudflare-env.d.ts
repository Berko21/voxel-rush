declare namespace Cloudflare {
  interface Env {
    ARENA?: DurableObjectNamespace;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
