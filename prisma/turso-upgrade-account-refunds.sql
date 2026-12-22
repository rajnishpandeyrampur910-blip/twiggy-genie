-- Apply once to a database on the Round 2 schema, after taking a backup.
ALTER TABLE "User" ADD COLUMN "phone" TEXT;
ALTER TABLE "User" ADD COLUMN "googleSub" TEXT;
ALTER TABLE "User" ADD COLUMN "profileComplete" BOOLEAN NOT NULL DEFAULT true;
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
CREATE UNIQUE INDEX "User_googleSub_key" ON "User"("googleSub");

CREATE TABLE "PhoneChallenge" (
  "id" TEXT NOT NULL PRIMARY KEY, "tokenHash" TEXT NOT NULL, "phone" TEXT NOT NULL,
  "userId" TEXT, "demo" BOOLEAN NOT NULL, "attempts" INTEGER NOT NULL DEFAULT 0,
  "used" BOOLEAN NOT NULL DEFAULT false, "expiresAt" DATETIME NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "PhoneChallenge_tokenHash_key" ON "PhoneChallenge"("tokenHash");
CREATE INDEX "PhoneChallenge_phone_createdAt_idx" ON "PhoneChallenge"("phone", "createdAt");
CREATE TABLE "SavedAddress" (
  "id" TEXT NOT NULL PRIMARY KEY, "userId" TEXT NOT NULL, "street" TEXT NOT NULL,
  "area" TEXT NOT NULL, "city" TEXT NOT NULL, "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "SavedAddress_userId_idx" ON "SavedAddress"("userId");
CREATE TABLE "WishlistItem" (
  "userId" TEXT NOT NULL, "dishId" TEXT NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("userId", "dishId"),
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("dishId") REFERENCES "Dish"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "OrderRefund" (
  "id" TEXT NOT NULL PRIMARY KEY, "orderId" TEXT NOT NULL, "scopeKey" TEXT NOT NULL DEFAULT 'ORDER',
  "userId" TEXT NOT NULL, "amountPaise" INTEGER NOT NULL, "feePaise" INTEGER NOT NULL,
  "reason" TEXT NOT NULL, "dishSummary" TEXT NOT NULL, "destination" TEXT NOT NULL DEFAULT 'GENIE_CASH',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "OrderRefund_orderId_scopeKey_key" ON "OrderRefund"("orderId", "scopeKey");
CREATE INDEX "OrderRefund_userId_createdAt_idx" ON "OrderRefund"("userId", "createdAt");
CREATE TABLE "SupportTicket" (
  "id" TEXT NOT NULL PRIMARY KEY, "userId" TEXT NOT NULL, "orderId" TEXT, "category" TEXT NOT NULL,
  "message" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'OPEN', "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "SupportTicket_userId_createdAt_idx" ON "SupportTicket"("userId", "createdAt");
