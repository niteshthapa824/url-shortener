class RateLimiter {
  constructor() {
    this.requests = new Map(); // ip -> [{timestamp, count}]
  }

  isAllowed(ip, limit = 5, window = 60) {
    const currentTime = Date.now();
    
    if (!this.requests.has(ip)) {
      this.requests.set(ip, []);
    }

    const ipRequests = this.requests.get(ip);
    
    // Remove old requests outside the window
    const validRequests = ipRequests.filter(req => currentTime - req.timestamp < window * 1000);
    this.requests.set(ip, validRequests);

    // Count requests in current window
    const totalRequests = validRequests.reduce((sum, req) => sum + req.count, 0);

    if (totalRequests >= limit) {
      // Calculate time until reset
      const oldestRequest = validRequests[0];
      const resetTime = Math.ceil((oldestRequest.timestamp + window * 1000 - currentTime) / 1000) + 1;
      return { allowed: false, resetTime };
    }

    // Add this request
    validRequests.push({ timestamp: currentTime, count: 1 });
    this.requests.set(ip, validRequests);

    return { allowed: true, resetTime: 0 };
  }

  // Clean up old entries periodically
  cleanup(window = 60) {
    const currentTime = Date.now();
    for (const [ip, requests] of this.requests.entries()) {
      const validRequests = requests.filter(req => currentTime - req.timestamp < window * 1000);
      if (validRequests.length === 0) {
        this.requests.delete(ip);
      } else {
        this.requests.set(ip, validRequests);
      }
    }
  }
}

const rateLimiter = new RateLimiter();

// Clean up every 5 minutes
setInterval(() => rateLimiter.cleanup(), 5 * 60 * 1000);

const rateLimitMiddleware = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const result = rateLimiter.isAllowed(ip);

  if (!result.allowed) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      retry_after: result.resetTime
    });
  }

  next();
};

module.exports = rateLimitMiddleware;
