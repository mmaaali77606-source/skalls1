```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface UserPayload {
  id: string;
  tenantId: string;
  roleId: string;
}

declare global {
  namespace Express {
    interface Request {
      currentUser?: UserPayload;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send({ message: 'No token provided or invalid token format.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as UserPayload;
    req.currentUser = payload;
    // Set tenant_id for Row-Level Security in PostgreSQL
    // This assumes you have a database connection available in the request context
    // For example, if using a custom db middleware that attaches a client:
    // req.dbClient.query(`SET app.tenant_id = '${payload.tenantId}'`);
    next();
  } catch (error) {
    return res.status(403).send({ message: 'Invalid or expired token.' });
  }
};
```
