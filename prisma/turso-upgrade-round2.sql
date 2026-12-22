-- Apply once to an existing Turso database created before Round 2.
ALTER TABLE "Dish" ADD COLUMN "description" TEXT;

CREATE TABLE IF NOT EXISTS "GroupCart" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "token" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "itemsSnapshot" JSONB NOT NULL,
  "baselineSnapshot" JSONB NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 0,
  "closed" BOOLEAN NOT NULL DEFAULT false,
  "expiresAt" DATETIME NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "GroupCart_token_key" ON "GroupCart"("token");
CREATE INDEX IF NOT EXISTS "GroupCart_ownerId_idx" ON "GroupCart"("ownerId");
