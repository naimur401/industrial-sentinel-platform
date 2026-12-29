-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "dateFormat" TEXT NOT NULL DEFAULT 'YYYY-MM-DD',
ADD COLUMN     "language" TEXT NOT NULL DEFAULT 'en';
