-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "SkillStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "IngestStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED');

-- CreateEnum
CREATE TYPE "LogLevel" AS ENUM ('DEBUG', 'INFO', 'WARN', 'ERROR');

-- CreateEnum
CREATE TYPE "CardStatus" AS ENUM ('BACKLOG', 'NEXT', 'DOING', 'BLOCKED', 'REVIEW', 'DONE', 'UNLOCKED');

-- CreateEnum
CREATE TYPE "ObjectiveTag" AS ENUM ('$1->$10', '$10->$1K', '$1K->$100K', '$100K->$10M', '$10M->$100M');

-- CreateEnum
CREATE TYPE "RoiClass" AS ENUM ('DIRECT_REVENUE', 'INDIRECT_REVENUE', 'INFRASTRUCTURE', 'LEARNING', 'DISCARDABLE');

-- CreateEnum
CREATE TYPE "StrategicTag" AS ENUM ('REVENUE', 'MARKETING', 'INFRA', 'RISK', 'LEARNING', 'SPEED');

-- CreateEnum
CREATE TYPE "OwnerType" AS ENUM ('HUMAN', 'AGENT');

-- CreateEnum
CREATE TYPE "AgentType" AS ENUM ('RESEARCH', 'BUILD', 'CRITIQUE', 'AUTOMATE', 'AUDIT', 'GROWTH');

-- CreateEnum
CREATE TYPE "AgentMode" AS ENUM ('DECISION', 'BUILD');

-- CreateEnum
CREATE TYPE "AgentRunStatus" AS ENUM ('QUEUED', 'RUNNING', 'FAILED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ArtifactType" AS ENUM ('DOC', 'CODE', 'LINK', 'FILE', 'SCREENSHOT', 'DATASET');

-- CreateEnum
CREATE TYPE "LearningSource" AS ENUM ('AGENT_RUN', 'HUMAN');

-- CreateEnum
CREATE TYPE "MetricEventType" AS ENUM ('REVENUE', 'LEAD', 'CALL_BOOKED', 'CONVERSION', 'SYSTEM_VELOCITY');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Skill" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "SkillStatus" NOT NULL DEFAULT 'DRAFT',
    "currentVersionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillVersion" (
    "id" TEXT NOT NULL,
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

    CONSTRAINT "SkillVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillFile" (
    "id" TEXT NOT NULL,
    "skillVersionId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "size" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngestJob" (
    "id" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "skillVersionId" TEXT NOT NULL,
    "status" "IngestStatus" NOT NULL DEFAULT 'PENDING',
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "errorText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IngestJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actionType" TEXT NOT NULL,
    "skillId" TEXT,
    "skillVersionId" TEXT,
    "detailsJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillInstall" (
    "id" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "skillVersionId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "installPath" TEXT NOT NULL,
    "installedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillInstall_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppLog" (
    "id" TEXT NOT NULL,
    "level" "LogLevel" NOT NULL DEFAULT 'INFO',
    "message" TEXT NOT NULL,
    "metaJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agent" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Agent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Card" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "CardStatus" NOT NULL DEFAULT 'BACKLOG',
    "ownerType" "OwnerType" NOT NULL DEFAULT 'HUMAN',
    "ownerUserId" TEXT,
    "ownerAgentId" TEXT,
    "objectiveTag" "ObjectiveTag" NOT NULL,
    "roiClass" "RoiClass" NOT NULL,
    "acceptanceCriteria" JSONB,
    "strategicTags" "StrategicTag"[],
    "timeEstimateMin" INTEGER,
    "timeSpentHumanMin" INTEGER NOT NULL DEFAULT 0,
    "timeSpentAgentMin" INTEGER NOT NULL DEFAULT 0,
    "xpValue" INTEGER NOT NULL DEFAULT 0,
    "dueDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "weeklyRollupId" TEXT,
    "parentId" TEXT,
    "systemDiscardable" BOOLEAN NOT NULL DEFAULT false,
    "systemDiscardReason" TEXT,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentRun" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "agentType" "AgentType" NOT NULL,
    "mode" "AgentMode" NOT NULL,
    "status" "AgentRunStatus" NOT NULL DEFAULT 'QUEUED',
    "constraints" JSONB,
    "assumptions" JSONB,
    "logs" TEXT,
    "outputSummary" TEXT,
    "tokensUsed" INTEGER,
    "computeCost" DECIMAL(18,6),
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Artifact" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "agentRunId" TEXT,
    "type" "ArtifactType" NOT NULL,
    "pathOrUrl" TEXT NOT NULL,
    "summary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Artifact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Learning" (
    "id" TEXT NOT NULL,
    "agentRunId" TEXT,
    "source" "LearningSource" NOT NULL,
    "content" TEXT NOT NULL,
    "promotedToMemory" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Learning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyRollup" (
    "id" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "weekEnd" TIMESTAMP(3) NOT NULL,
    "revenueImpact" DECIMAL(18,2),
    "velocityScore" INTEGER,
    "blockedReasons" JSONB,
    "unlocksAchieved" JSONB,
    "discardedItems" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeeklyRollup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MetricEvent" (
    "id" TEXT NOT NULL,
    "type" "MetricEventType" NOT NULL,
    "value" DECIMAL(18,4) NOT NULL,
    "source" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cardId" TEXT,

    CONSTRAINT "MetricEvent_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX "Skill_name_key" ON "Skill"("name");
CREATE UNIQUE INDEX "Skill_currentVersionId_key" ON "Skill"("currentVersionId");
CREATE INDEX "SkillVersion_skillId_createdAt_idx" ON "SkillVersion"("skillId", "createdAt");
CREATE INDEX "SkillVersion_zipSha256_idx" ON "SkillVersion"("zipSha256");
CREATE UNIQUE INDEX "SkillVersion_skillId_versionNumber_key" ON "SkillVersion"("skillId", "versionNumber");
CREATE INDEX "SkillFile_skillVersionId_idx" ON "SkillFile"("skillVersionId");
CREATE UNIQUE INDEX "SkillFile_skillVersionId_path_key" ON "SkillFile"("skillVersionId", "path");
CREATE INDEX "IngestJob_skillId_createdAt_idx" ON "IngestJob"("skillId", "createdAt");
CREATE INDEX "IngestJob_skillVersionId_idx" ON "IngestJob"("skillVersionId");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX "AuditLog_skillId_idx" ON "AuditLog"("skillId");
CREATE UNIQUE INDEX "SkillInstall_skillVersionId_key" ON "SkillInstall"("skillVersionId");
CREATE INDEX "SkillInstall_skillId_installedAt_idx" ON "SkillInstall"("skillId", "installedAt");
CREATE INDEX "AppLog_createdAt_idx" ON "AppLog"("createdAt");
CREATE INDEX "AppLog_level_idx" ON "AppLog"("level");
CREATE UNIQUE INDEX "Agent_name_key" ON "Agent"("name");
CREATE INDEX "Card_status_createdAt_idx" ON "Card"("status", "createdAt");
CREATE INDEX "Card_objectiveTag_roiClass_idx" ON "Card"("objectiveTag", "roiClass");
CREATE INDEX "Card_weeklyRollupId_idx" ON "Card"("weeklyRollupId");
CREATE INDEX "Card_parentId_idx" ON "Card"("parentId");
CREATE INDEX "Card_ownerType_idx" ON "Card"("ownerType");
CREATE INDEX "Card_ownerUserId_idx" ON "Card"("ownerUserId");
CREATE INDEX "Card_ownerAgentId_idx" ON "Card"("ownerAgentId");
CREATE INDEX "AgentRun_cardId_createdAt_idx" ON "AgentRun"("cardId", "createdAt");
CREATE INDEX "AgentRun_status_createdAt_idx" ON "AgentRun"("status", "createdAt");
CREATE INDEX "AgentRun_agentType_mode_idx" ON "AgentRun"("agentType", "mode");
CREATE INDEX "Artifact_cardId_createdAt_idx" ON "Artifact"("cardId", "createdAt");
CREATE INDEX "Artifact_agentRunId_idx" ON "Artifact"("agentRunId");
CREATE INDEX "Artifact_type_idx" ON "Artifact"("type");
CREATE INDEX "Learning_promotedToMemory_createdAt_idx" ON "Learning"("promotedToMemory", "createdAt");
CREATE INDEX "Learning_agentRunId_idx" ON "Learning"("agentRunId");
CREATE INDEX "WeeklyRollup_weekStart_idx" ON "WeeklyRollup"("weekStart");
CREATE UNIQUE INDEX "WeeklyRollup_weekStart_weekEnd_key" ON "WeeklyRollup"("weekStart", "weekEnd");
CREATE INDEX "MetricEvent_type_timestamp_idx" ON "MetricEvent"("type", "timestamp");
CREATE INDEX "MetricEvent_cardId_idx" ON "MetricEvent"("cardId");

-- Foreign Keys
ALTER TABLE "Skill" ADD CONSTRAINT "Skill_currentVersionId_fkey" FOREIGN KEY ("currentVersionId") REFERENCES "SkillVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SkillVersion" ADD CONSTRAINT "SkillVersion_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SkillVersion" ADD CONSTRAINT "SkillVersion_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SkillFile" ADD CONSTRAINT "SkillFile_skillVersionId_fkey" FOREIGN KEY ("skillVersionId") REFERENCES "SkillVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IngestJob" ADD CONSTRAINT "IngestJob_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IngestJob" ADD CONSTRAINT "IngestJob_skillVersionId_fkey" FOREIGN KEY ("skillVersionId") REFERENCES "SkillVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_skillVersionId_fkey" FOREIGN KEY ("skillVersionId") REFERENCES "SkillVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SkillInstall" ADD CONSTRAINT "SkillInstall_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SkillInstall" ADD CONSTRAINT "SkillInstall_skillVersionId_fkey" FOREIGN KEY ("skillVersionId") REFERENCES "SkillVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Card" ADD CONSTRAINT "Card_weeklyRollupId_fkey" FOREIGN KEY ("weeklyRollupId") REFERENCES "WeeklyRollup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Card" ADD CONSTRAINT "Card_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Card" ADD CONSTRAINT "Card_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Card" ADD CONSTRAINT "Card_ownerAgentId_fkey" FOREIGN KEY ("ownerAgentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AgentRun" ADD CONSTRAINT "AgentRun_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Artifact" ADD CONSTRAINT "Artifact_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Artifact" ADD CONSTRAINT "Artifact_agentRunId_fkey" FOREIGN KEY ("agentRunId") REFERENCES "AgentRun"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Learning" ADD CONSTRAINT "Learning_agentRunId_fkey" FOREIGN KEY ("agentRunId") REFERENCES "AgentRun"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MetricEvent" ADD CONSTRAINT "MetricEvent_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;
