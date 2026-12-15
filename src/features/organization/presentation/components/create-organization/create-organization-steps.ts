export interface OrganizationWizardStep {
  id: string;
  number: number;
  label: string;
  optional?: boolean;
}

export const INITIAL_ORG_WIZARD_STEPS: OrganizationWizardStep[] = [
  { id: "name", number: 1, label: "Name" },
  { id: "profile", number: 2, label: "Details" },
  { id: "team", number: 3, label: "Team", optional: true },
  { id: "plan", number: 4, label: "Plan", optional: true },
  { id: "billing", number: 5, label: "Billing", optional: true },
];
