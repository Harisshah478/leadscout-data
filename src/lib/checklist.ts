/** The onboarding checklist shown on the workspace home screen (`CHECK` in `js/app.js`). */

export interface CheckItem {
  key: string;
  text: string;
  go: string;
  reward: number;
}

export const CHECK: CheckItem[] = [
  { key: "search", text: "Run your first search", go: "/app/search", reward: 0 },
  { key: "unlock", text: "Unlock a contact", go: "/app/search", reward: 0 },
  { key: "list", text: "Save contacts to a list", go: "/app/search", reward: 10 },
  { key: "export", text: "Export a list", go: "/app/lists", reward: 10 },
  { key: "invite", text: "Invite a teammate", go: "/app/team", reward: 25 },
  {
    key: "integrate",
    text: "Connect your CRM or Google Sheets",
    go: "/app/integrations",
    reward: 25,
  },
];
