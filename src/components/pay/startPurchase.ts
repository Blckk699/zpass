// TEMPORARY STUB from ticket #5 so the build stays green. Ticket #2 replaces this file with the real helper.
export async function startPurchase(offerId: string, amountKzt?: number): Promise<void> {
  throw new Error(`startPurchase not implemented yet (offer ${offerId}, amount ${amountKzt ?? "-"})`);
}
