-- AlterTable
ALTER TABLE "ingredients" ADD COLUMN     "cost_cents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "min_qty" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "stock_qty" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "unit" TEXT NOT NULL DEFAULT 'piece';

-- AlterTable
ALTER TABLE "menu_item_ingredients" ADD COLUMN     "recipe_qty" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" SERIAL NOT NULL,
    "ingredient_id" INTEGER NOT NULL,
    "delta_qty" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "order_id" INTEGER,
    "note" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_movements_ingredient_id_created_at_idx" ON "stock_movements"("ingredient_id", "created_at");
