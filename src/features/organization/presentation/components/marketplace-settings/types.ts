export type MarketplaceSettingsStep =
  | 'identity'
  | 'tuition'
  | 'recruitment';

export interface MarketplaceFieldHandle {
  isDirty: () => boolean;
  save: () => Promise<boolean>;
}

export type RegisterMarketplaceField = (
  fieldKey: string,
  handle: MarketplaceFieldHandle | null,
) => void;
