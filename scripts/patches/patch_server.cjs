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

if (code.includes('app.use(express.json());')) {
    code = code.replace('app.use(express.json());', securityMiddlewares);
} else if (code.includes('app.use(express.json({ limit: "50mb" }));')) {
    code = code.replace('app.use(express.json({ limit: "50mb" }));', securityMiddlewares);
} else {
    // just insert it after PORT = 3000;
    code = code.replace('const PORT = 3000;', 'const PORT = 3000;\n' + securityMiddlewares);
}

fs.writeFileSync('server.ts', code);
