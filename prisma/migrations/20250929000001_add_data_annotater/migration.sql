-- CreateTable
CREATE TABLE "DataAnnotater" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataAnnotater_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Product" ADD COLUMN "validatedBy" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "DataAnnotater_email_key" ON "DataAnnotater"("email");

-- CreateIndex
CREATE INDEX "DataAnnotater_email_idx" ON "DataAnnotater"("email");

-- CreateIndex
CREATE INDEX "Product_validatedBy_idx" ON "Product"("validatedBy");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_validatedBy_fkey" FOREIGN KEY ("validatedBy") REFERENCES "DataAnnotater"("id") ON DELETE SET NULL ON UPDATE CASCADE;