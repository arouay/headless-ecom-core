-- Up Migration
CREATE TABLE stock_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  inventory_item_id UUID NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT,
  adjusted_by UUID NOT NULL,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_inventory_item
    FOREIGN KEY (inventory_item_id)
    REFERENCES inventory_items(id)
    ON DELETE CASCADE
);

CREATE INDEX idx_stock_adjustments_inventory_item_id
  ON stock_adjustments(inventory_item_id);


-- Down Migration
DROP TABLE IF EXISTS stock_adjustments;