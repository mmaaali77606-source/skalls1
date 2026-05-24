```sql
-- PostgreSQL Database Schema for Multi-Tenant POS and Accounting System

-- 1. Tenants Table
CREATE TABLE Tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    subscription_status VARCHAR(50) DEFAULT 'active',
    config JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Enable Row-Level Security for Tenants table (if needed for multi-tenancy management)
ALTER TABLE Tenants ENABLE ROW LEVEL SECURITY;

-- 2. Users Table
CREATE TABLE Users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES Tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role_id UUID NOT NULL, -- References Roles(id), will be added later
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Apply RLS to Users table
ALTER TABLE Users ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_users_policy ON Users
    USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- 3. Roles Table
CREATE TABLE Roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES Tenants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (tenant_id, name)
);

-- Apply RLS to Roles table
ALTER TABLE Roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_roles_policy ON Roles
    USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- 4. Permissions Table
CREATE TABLE Permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

-- Insert base permissions (example)
INSERT INTO Permissions (name, description) VALUES
('admin_access', 'Full administrative access'),
('accountant_access', 'Access to accounting features'),
('cashier_access', 'Access to POS invoicing'),
('waiter_access', 'Access to order taking');

-- 5. Role_Permissions Junction Table
CREATE TABLE Role_Permissions (
    role_id UUID NOT NULL REFERENCES Roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES Permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 6. Menu_Items Table
CREATE TABLE Menu_Items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES Tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    category VARCHAR(100),
    tax_rate NUMERIC(5, 2) DEFAULT 0.00 CHECK (tax_rate >= 0 AND tax_rate <= 100),
    stock_status VARCHAR(50) DEFAULT 'in_stock',
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Apply RLS to Menu_Items table
ALTER TABLE Menu_Items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_menu_items_policy ON Menu_Items
    USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- 7. Orders Table
CREATE TABLE Orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES Tenants(id) ON DELETE CASCADE,
    table_number VARCHAR(50), -- Can be NULL for takeout/delivery
    waiter_id UUID REFERENCES Users(id) ON DELETE SET NULL, -- Waiter who took the order
    cashier_id UUID REFERENCES Users(id) ON DELETE SET NULL, -- Cashier who processed payment
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
    tax NUMERIC(10, 2) NOT NULL CHECK (tax >= 0),
    discount NUMERIC(10, 2) DEFAULT 0.00 CHECK (discount >= 0),
    grand_total NUMERIC(10, 2) NOT NULL CHECK (grand_total >= 0),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'kitchen', 'paid', 'cancelled')),
    order_type VARCHAR(50) DEFAULT 'dine_in' CHECK (order_type IN ('dine_in', 'takeaway', 'delivery')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Apply RLS to Orders table
ALTER TABLE Orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_orders_policy ON Orders
    USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- 8. Order_Items Table
CREATE TABLE Order_Items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES Orders(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES Menu_Items(id) ON DELETE RESTRICT, -- RESTRICT to prevent deleting menu item if part of an order
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Apply RLS to Order_Items table
ALTER TABLE Order_Items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_order_items_policy ON Order_Items
    USING (EXISTS (SELECT 1 FROM Orders WHERE Orders.id = order_id AND Orders.tenant_id = current_setting('app.tenant_id')::uuid));

-- Indexing for performance
CREATE INDEX idx_users_tenant_id ON Users(tenant_id);
CREATE INDEX idx_roles_tenant_id ON Roles(tenant_id);
CREATE INDEX idx_menu_items_tenant_id ON Menu_Items(tenant_id);
CREATE INDEX idx_orders_tenant_id ON Orders(tenant_id);
CREATE INDEX idx_order_items_order_id ON Order_Items(order_id);
CREATE INDEX idx_order_items_item_id ON Order_Items(item_id);

-- Function to update updated_at column automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for automatic updated_at updates
CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON Tenants FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON Users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_roles_updated_at BEFORE UPDATE ON Roles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_menu_items_updated_at BEFORE UPDATE ON Menu_Items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON Orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_order_items_updated_at BEFORE UPDATE ON Order_Items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Note on Multi-Tenancy:
-- The RLS policies assume that 'app.tenant_id' is set in the session for each request.
-- This can be done in your application's backend when a user logs in, e.g., SET app.tenant_id = 'your_tenant_uuid';
-- For a schema-per-tenant approach, the application would connect to a specific schema based on the tenant.
```
