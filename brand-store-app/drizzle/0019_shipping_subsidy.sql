-- PRC-005: free shipping cross subsidy per branch.
--
-- A plan names one target product that ships free plus the markups that pay for the shipping.
-- `applied_markups` is the accepted snapshot, so checkout applies stored percentages instead of
-- recomputing them. The events table is the only source for profit/loss monitoring.

CREATE TABLE IF NOT EXISTS shipping_subsidy_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid NOT NULL REFERENCES store_locations(id) ON DELETE CASCADE,
  name varchar(150) NOT NULL,
  target_product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  mode varchar(20) NOT NULL DEFAULT 'cross_subsidy',
  shipping_cost decimal(12, 2) NOT NULL DEFAULT 0,
  max_markup_percent decimal(5, 2) NOT NULL DEFAULT 15,
  applied_markups jsonb NOT NULL DEFAULT '[]'::jsonb,
  expected_recovery decimal(12, 2) NOT NULL DEFAULT 0,
  unallocated_amount decimal(12, 2) NOT NULL DEFAULT 0,
  verdict varchar(20) NOT NULL DEFAULT 'break_even',
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS shipping_subsidy_plans_branch_target_uidx
  ON shipping_subsidy_plans (branch_id, target_product_id);

CREATE INDEX IF NOT EXISTS shipping_subsidy_plans_branch_active_idx
  ON shipping_subsidy_plans (branch_id, is_active);

CREATE TABLE IF NOT EXISTS shipping_subsidy_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid REFERENCES shipping_subsidy_plans(id) ON DELETE SET NULL,
  branch_id uuid REFERENCES store_locations(id) ON DELETE SET NULL,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  target_product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  mode varchar(20) NOT NULL,
  shipping_absorbed decimal(12, 2) NOT NULL DEFAULT 0,
  markup_collected decimal(12, 2) NOT NULL DEFAULT 0,
  net_amount decimal(12, 2) NOT NULL DEFAULT 0,
  markup_snapshot jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shipping_subsidy_events_branch_created_idx
  ON shipping_subsidy_events (branch_id, created_at);

CREATE INDEX IF NOT EXISTS shipping_subsidy_events_order_idx
  ON shipping_subsidy_events (order_id);

CREATE INDEX IF NOT EXISTS shipping_subsidy_events_plan_idx
  ON shipping_subsidy_events (plan_id);
