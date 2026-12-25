-- AlterTable
ALTER TABLE "threat_events" ADD COLUMN     "network_event_id" UUID,
ADD COLUMN     "probability" DOUBLE PRECISION,
ADD COLUMN     "threat_class" TEXT;

-- CreateTable
CREATE TABLE "NetworkEvent" (
    "id" UUID NOT NULL,
    "srcPort" INTEGER NOT NULL,
    "dstPort" INTEGER NOT NULL,
    "proto" TEXT NOT NULL,
    "service" TEXT,
    "duration" DOUBLE PRECISION,
    "srcBytes" DOUBLE PRECISION,
    "dstBytes" DOUBLE PRECISION,
    "connState" TEXT,
    "missedBytes" DOUBLE PRECISION,
    "srcPkts" DOUBLE PRECISION,
    "srcIpBytes" DOUBLE PRECISION,
    "dstPkts" DOUBLE PRECISION,
    "dstIpBytes" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NetworkEvent_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "threat_events" ADD CONSTRAINT "threat_events_network_event_id_fkey" FOREIGN KEY ("network_event_id") REFERENCES "NetworkEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
