declare namespace Cloudflare {
  interface Env {
    INNOLAB_INITIAL?: string;
    SCHOOL_PEPPER?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
