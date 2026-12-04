import { BoxStatus } from '../../generated/prisma/client.js';

export class ShippingStatusDto {
  boxId: number;
  status: BoxStatus;
  shippedAt: Date | null;
  returnedAt: Date | null;
  address: string | null;
}