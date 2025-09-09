const helmet = require('helmet');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const mongoSanitize = require('express-mongo-sanitize');

// Set security headers
const setSecurityHeaders = (app) => {
  app.use(helmet());
  
  // Set security headers manually for more control
  app.use((req, res, next) => {
    // Prevent clickjacking
    res.setHeader('X-Frame-Options', 'DENY');
    
    // Enable XSS protection
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // Prevent MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // Referrer policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // Content Security Policy
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; " +
      "img-src 'self' data: https:; " +
      "connect-src 'self' https://api.example.com; "
    );
    
    next();
  });
};

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes'
});

// Prevent NoSQL injection and XSS
const sanitizeInput = (app) => {
  // Sanitize data
  app.use(mongoSanitize());
  
  // Prevent XSS attacks
  app.use(xss());
  
  // Prevent parameter pollution
  app.use(
    hpp({
      whitelist: [
        'select',
        'sort',
        'page',
        'limit',
        'status',
        'category',
        'search'
      ]
    })
  );
};

// CORS configuration
const configureCors = (app) => {
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5000',
    'https://yourdomain.com',
    'https://www.yourdomain.com'
  ];

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    
    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    
    next();
  });
};

// Logging middleware
const requestLogger = (req, res, next) => {
  console.log(`${req.method} ${req.protocol}://${req.get('host')}${req.originalUrl}`);
  next();
};

module.exports = {
  setSecurityHeaders,
  apiLimiter,
  sanitizeInput,
  configureCors,
  requestLogger
};
