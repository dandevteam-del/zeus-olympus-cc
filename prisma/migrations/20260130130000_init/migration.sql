-- Zeus Control Center initial schema

DO $$ BEGIN
  CREATE TYPE "Role" AS ENUM ('ADMIN','USER');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "SkillStatus" AS ENUM ('DRAFT','ACTIVE','ARCHIVED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "IngestStatus" AS ENUM ('PENDING','RUNNING','SUCCEEDED','FAILED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE "LogLevel" AS ENUM ('DEBUG','INFO','WARN','ERROR');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'USER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Skill" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "description" TEXT NOT NULL,
  "status" "SkillStatus" NOT NULL DEFAULT 'DRAFT',
  "currentVersionId" TEXT UNIQUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "SkillVersion" (
  "id" TEXT PRIMARY KEY,
  "skillId" TEXT NOT NULL,
  "versionNumber" INTEGER NOT NULL,
  "notes" TEXT,
  "zipSha256" TEXT NOT NULL,
  "storagePath" TEXT NOT NULL,
  "fileCount" INTEGER NOT NULL,
  "totalSize" BIGINT NOT NULL,
  "metadataJson" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdBy" TEXT NOT NULL,
  CONSTRAINT "SkillVersion_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SkillVersion_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "SkillVersion_skillId_versionNumber_key" ON "SkillVersion" ("skillId", "versionNumber");
CREATE INDEX IF NOT EXISTS "SkillVersion_skillId_createdAt_idx" ON "SkillVersion" ("skillId", "createdAt");
CREATE INDEX IF NOT EXISTS "SkillVersion_zipSha256_idx" ON "SkillVersion" ("zipSha256");

ALTER TABLE "Skill" ADD CONSTRAINT "Skill_currentVersionId_fkey" FOREIGN KEY ("currentVersionId") REFERENCES "SkillVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "SkillFile" (
  "id" TEXT PRIMARY KEY,
  "skillVersionId" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "sha256" TEXT NOT NULL,
  "size" BIGINT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SkillFile_skillVersionId_fkey" FOREIGN KEY ("skillVersionId") REFERENCES "SkillVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "SkillFile_skillVersionId_path_key" ON "SkillFile" ("skillVersionId", "path");
CREATE INDEX IF NOT EXISTS "SkillFile_skillVersionId_idx" ON "SkillFile" ("skillVersionId");

CREATE TABLE IF NOT EXISTS "IngestJob" (
  "id" TEXT PRIMARY KEY,
  "skillId" TEXT NOT NULL,
  "skillVersionId" TEXT NOT NULL,
  "status" "IngestStatus" NOT NULL DEFAULT 'PENDING',
  "startedAt" TIMESTAMP(3),
  "finishedAt" TIMESTAMP(3),
  "errorText" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "IngestJob_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "IngestJob_skillVersionId_fkey" FOREIGN KEY ("skillVersionId") REFERENCES "SkillVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "IngestJob_skillId_createdAt_idx" ON "IngestJob" ("skillId", "createdAt");
CREATE INDEX IF NOT EXISTS "IngestJob_skillVersionId_idx" ON "IngestJob" ("skillVersionId");

CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" TEXT PRIMARY KEY,
  "actorId" TEXT,
  "actionType" TEXT NOT NULL,
  "skillId" TEXT,
  "skillVersionId" TEXT,
  "detailsJson" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "AuditLog_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "AuditLog_skillVersionId_fkey" FOREIGN KEY ("skillVersionId") REFERENCES "SkillVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog" ("createdAt");
CREATE INDEX IF NOT EXISTS "AuditLog_skillId_idx" ON "AuditLog" ("skillId");

CREATE TABLE IF NOT EXISTS "AppLog" (
  "id" TEXT PRIMARY KEY,
  "level" "LogLevel" NOT NULL DEFAULT 'INFO',
  "message" TEXT NOT NULL,
  "metaJson" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "AppLog_createdAt_idx" ON "AppLog" ("createdAt");
CREATE INDEX IF NOT EXISTS "AppLog_level_idx" ON "AppLog" ("level");
