-- AlterTable
ALTER TABLE "settings" ADD COLUMN     "restaurant_name" TEXT NOT NULL DEFAULT 'مطعمي';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[];
