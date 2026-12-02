const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const securityImports = `import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import hpp from "hpp";
`;

code = code.replace('import dotenv from "dotenv";', securityImports + 'import dotenv from "dotenv";');

const securityMiddlewares = `  // SECURITY HARDENING MIDDLEWARES
  app.use(helmet({
    contentSecurityPolicy: false, // Disabled for Vite/iframe preview dev environment
    crossOriginEmbedderPolicy: false
  }));
  app.use(cors());
  
  // Rate limiting for API to prevent brute force / DDoS
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // Limit each IP to 200 requests per windowMs
    message: { error: "Too many requests from this IP, please try again after 15 minutes." },
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/", apiLimiter);

  app.use(express.json({ limit: "10mb" })); // Limit payload size to 10mb for image uploads
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));
  app.use(hpp()); // Prevent HTTP Parameter Pollution
`;

// Also need to find `app.use(express.json());` if it exists. Let's see if it's there.
