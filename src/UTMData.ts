export type UTMData = {
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  /** Estado de resolução; não comprova instalação ou pagamento. */
  match_state?: string;
};
