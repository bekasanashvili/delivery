import type { FeePayer, PaymentType, ZoneType } from "./constants";

export type Tariffs = { tbilisiTariff: number; regionTariff: number };

export type PriceInput = {
  destinationType: ZoneType;
  paymentType: PaymentType;
  codAmount: number; // goods amount the recipient owes; 0 when prepaid
  feePayer: FeePayer;
};

export type PriceBreakdown = {
  tariff: number;
  /** What the courier collects from the recipient. */
  recipientPays: number;
  /** Net effect on the sender's balance once delivered (can be negative: sender owes the fee). */
  senderReceives: number;
};

const round = (n: number) => Math.round(n * 100) / 100;

export function calculatePrice(input: PriceInput, t: Tariffs): PriceBreakdown {
  const tariff = input.destinationType === "tbilisi" ? t.tbilisiTariff : t.regionTariff;
  const cod = input.paymentType === "cod" ? Math.max(0, input.codAmount) : 0;
  const recipientPaysFee = input.feePayer === "recipient";
  return {
    tariff: round(tariff),
    recipientPays: round(cod + (recipientPaysFee ? tariff : 0)),
    senderReceives: round(cod - (recipientPaysFee ? 0 : tariff)),
  };
}
