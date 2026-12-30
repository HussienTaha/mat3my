-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "name_translations" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "ingredients" ADD COLUMN     "name_translations" JSONB NOT NULL DEFAULT '{}';

-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "name_translations" JSONB NOT NULL DEFAULT '{}';
