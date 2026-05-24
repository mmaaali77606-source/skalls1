```typescript
import { Request, Response, NextFunction } from 'express';
import { Pool } from 'pg'; // Assuming pg is used for database interaction

// This should be initialized once in your application setup
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const authorize = (requiredPermission: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.currentUser) {
      return res.status(401).send({ message: 'Authentication required.' });
    }

    try {
      const client = await pool.connect();
      try {
        const result = await client.query(
          `SELECT p.name FROM Roles r
           JOIN Role_Permissions rp ON r.id = rp.role_id
           JOIN Permissions p ON rp.permission_id = p.id
           WHERE r.id = $1 AND r.tenant_id = $2 AND p.name = $3`,
          [req.currentUser.roleId, req.currentUser.tenantId, requiredPermission]
        );

        if (result.rows.length === 0) {
          return res.status(403).send({ message: 'Insufficient permissions.' });
        }

        next();
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('RBAC authorization error:', error);
      return res.status(500).send({ message: 'Internal server error during authorization.' });
    }
  };
};
```
