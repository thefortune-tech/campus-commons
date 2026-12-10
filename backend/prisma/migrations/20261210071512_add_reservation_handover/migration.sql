-- AlterTable
ALTER TABLE "Reservation" ADD COLUMN     "handedOverAt" TIMESTAMP(3),
ADD COLUMN     "receivedAt" TIMESTAMP(3),
ADD COLUMN     "returnConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "returnInitiatedAt" TIMESTAMP(3);
