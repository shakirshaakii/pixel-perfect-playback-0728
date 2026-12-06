import { useState } from "react";

import { Btn, Card, Chip, Field, inputStyles, textareaStyles } from "@/components/workspace/kit";
import { HELP, SUPPORT_FORMS, supportMailto, type SupportForm } from "@/lib/help.config";

/** A form that opens an email to the configured support address, or says Not connected. */
export function SupportFormCard({ form }: { form: SupportForm }) {
  const f = SUPPORT_FORMS[form];
  const connected = Boolean(HELP.supportEmail);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  return (
    <Card className="p-5" >
      <div id={`form-${form}`} className="flex items-center justify-between gap-3">
        <h3 className="text-[17px] font-medium text-foreground">{f.title}</h3>
        {connected ? null : <Chip tone="soon">Not connected</Chip>}
      </div>
      <p className="mt-1 text-sm text-text-secondary">{connected ? f.intro : `${f.intro} No support email address has been set up yet, so this can’t be sent.`}</p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const link = supportMailto(HELP.supportEmail, form, { name, email, message, page: document.referrer || undefined });
          if (link) window.location.href = link;
        }}
      >
        <Field label="Your name"><input className={inputStyles} value={name} onChange={(e) => setName(e.target.value)} disabled={!connected} /></Field>
        <Field label="Your email"><input type="email" required className={inputStyles} value={email} onChange={(e) => setEmail(e.target.value)} disabled={!connected} /></Field>
        <div className="sm:col-span-2"><Field label="Message"><textarea required className={textareaStyles} value={message} onChange={(e) => setMessage(e.target.value)} disabled={!connected} /></Field></div>
        <div className="sm:col-span-2"><Btn type="submit" disabled={!connected}>Open email</Btn></div>
      </form>
    </Card>
  );
}
