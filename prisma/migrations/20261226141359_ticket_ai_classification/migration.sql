-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Ticket" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "location" TEXT,
    "assetId" TEXT,
    "courseId" TEXT,
    "photoData" TEXT,
    "repairNote" TEXT,
    "repairPhotoData" TEXT,
    "repairCompletedAt" DATETIME,
    "repairCompletedById" TEXT,
    "aiCategory" TEXT,
    "aiConfidence" REAL,
    "aiReasoning" TEXT,
    "userCorrectedCategory" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT NOT NULL,
    "assignedToId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedAt" DATETIME,
    "resolvedAt" DATETIME,
    "slaHours" INTEGER NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Ticket_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Ticket_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Ticket_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Ticket_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Ticket" ("assetId", "assignedAt", "assignedToId", "category", "courseId", "createdAt", "createdById", "description", "id", "location", "photoData", "priority", "repairCompletedAt", "repairCompletedById", "repairNote", "repairPhotoData", "resolvedAt", "slaHours", "status", "title", "updatedAt") SELECT "assetId", "assignedAt", "assignedToId", "category", "courseId", "createdAt", "createdById", "description", "id", "location", "photoData", "priority", "repairCompletedAt", "repairCompletedById", "repairNote", "repairPhotoData", "resolvedAt", "slaHours", "status", "title", "updatedAt" FROM "Ticket";
DROP TABLE "Ticket";
ALTER TABLE "new_Ticket" RENAME TO "Ticket";
CREATE INDEX "Ticket_status_priority_idx" ON "Ticket"("status", "priority");
CREATE INDEX "Ticket_createdAt_idx" ON "Ticket"("createdAt");
CREATE INDEX "Ticket_assignedToId_idx" ON "Ticket"("assignedToId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
