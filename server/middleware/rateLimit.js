const { fail } = require('../utils/response');

/** Small per-process limiter for public login routes; use a shared store when scaling to multiple workers. */
function rateLimit({ windowMs, max, message = '请求过于频繁，请稍后重试' }) {
  const buckets = new Map();
  let sweepAt = 0;

  return function limit(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    let item = buckets.get(key);
    if (!item || item.resetAt <= now) item = { count: 0, resetAt: now + windowMs };

    if (item.count >= max) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((item.resetAt - now) / 1000))));
      return fail(res, message, 429, 429);
    }

    item.count += 1;
    buckets.set(key, item);
    if (now >= sweepAt) {
      for (const [bucketKey, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(bucketKey);
      sweepAt = now + Math.min(windowMs, 60_000);
    }
    return next();
  };
}

module.exports = rateLimit;
