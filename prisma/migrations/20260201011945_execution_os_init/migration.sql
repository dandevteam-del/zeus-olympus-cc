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

-- CreateIndex
CREATE UNIQUE INDEX "Agent_name_key" ON "Agent"("name");

-- CreateIndex
CREATE INDEX "Card_status_createdAt_idx" ON "Card"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Card_objectiveTag_roiClass_idx" ON "Card"("objectiveTag", "roiClass");

-- CreateIndex
CREATE INDEX "Card_weeklyRollupId_idx" ON "Card"("weeklyRollupId");

-- CreateIndex
CREATE INDEX "Card_parentId_idx" ON "Card"("parentId");

-- CreateIndex
CREATE INDEX "Card_ownerType_idx" ON "Card"("ownerType");

-- CreateIndex
CREATE INDEX "Card_ownerUserId_idx" ON "Card"("ownerUserId");

-- CreateIndex
CREATE INDEX "Card_ownerAgentId_idx" ON "Card"("ownerAgentId");

-- CreateIndex
CREATE INDEX "AgentRun_cardId_createdAt_idx" ON "AgentRun"("cardId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentRun_status_createdAt_idx" ON "AgentRun"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AgentRun_agentType_mode_idx" ON "AgentRun"("agentType", "mode");

-- CreateIndex
CREATE INDEX "Artifact_cardId_createdAt_idx" ON "Artifact"("cardId", "createdAt");

-- CreateIndex
CREATE INDEX "Artifact_agentRunId_idx" ON "Artifact"("agentRunId");

-- CreateIndex
CREATE INDEX "Artifact_type_idx" ON "Artifact"("type");

-- CreateIndex
CREATE INDEX "Learning_promotedToMemory_createdAt_idx" ON "Learning"("promotedToMemory", "createdAt");

-- CreateIndex
CREATE INDEX "Learning_agentRunId_idx" ON "Learning"("agentRunId");

-- CreateIndex
CREATE INDEX "WeeklyRollup_weekStart_idx" ON "WeeklyRollup"("weekStart");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyRollup_weekStart_weekEnd_key" ON "WeeklyRollup"("weekStart", "weekEnd");

-- CreateIndex
CREATE INDEX "MetricEvent_type_timestamp_idx" ON "MetricEvent"("type", "timestamp");

-- CreateIndex
CREATE INDEX "MetricEvent_cardId_idx" ON "MetricEvent"("cardId");

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_weeklyRollupId_fkey" FOREIGN KEY ("weeklyRollupId") REFERENCES "WeeklyRollup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_ownerAgentId_fkey" FOREIGN KEY ("ownerAgentId") REFERENCES "Agent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentRun" ADD CONSTRAINT "AgentRun_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Artifact" ADD CONSTRAINT "Artifact_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Artifact" ADD CONSTRAINT "Artifact_agentRunId_fkey" FOREIGN KEY ("agentRunId") REFERENCES "AgentRun"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Learning" ADD CONSTRAINT "Learning_agentRunId_fkey" FOREIGN KEY ("agentRunId") REFERENCES "AgentRun"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MetricEvent" ADD CONSTRAINT "MetricEvent_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;
