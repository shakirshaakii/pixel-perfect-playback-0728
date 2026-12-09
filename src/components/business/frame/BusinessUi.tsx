/** Opens the shared Add enquiry / Add client panel from anywhere inside Business. */
import { createContext, useContext } from "react";

export type FormRequest = { mode: "enquiry"; clientId?: string } | { mode: "client" } | { mode: "edit-client"; clientId: string };
export type BusinessUi = { openForm: (request: FormRequest) => void };

export const BusinessUiContext = createContext<BusinessUi | null>(null);

export function useBusinessUi(): BusinessUi {
  const value = useContext(BusinessUiContext);
  if (!value) throw new Error("useBusinessUi must be used inside BusinessFrame");
  return value;
}
