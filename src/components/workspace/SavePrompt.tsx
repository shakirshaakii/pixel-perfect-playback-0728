import { Btn, Modal } from "./kit";

/** Asked after a workflow collects studio name, Instagram or logo. Never saves silently. */
export function SavePrompt({ open, onOpenChange, onChoose }: { open: boolean; onOpenChange: (open: boolean) => void; onChoose: (choice: "profile" | "project") => void }) {
  const pick = (choice: "profile" | "project") => { onChoose(choice); onOpenChange(false); };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Use these details in future creations?" description="Saving updates My Studio Profile for new work. Published albums and invitations keep what guests already see."
      footer={<>
        <Btn variant="secondary" onClick={() => pick("project")}>Use for this project only</Btn>
        <Btn onClick={() => pick("profile")}>Save to My Studio Profile</Btn>
      </>} />
  );
}
