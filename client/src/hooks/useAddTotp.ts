import { useEffect, useState } from "react";
import useAuth from "./useAuth.ts";
import { addFirstTimeTOTP } from "../services/userService.ts";
import { type TotpUri, type ErrorMsg } from "@gamenite/shared";

export default function useAddTotp(): TotpUri | { message: string } {
  const [uri, setUri] = useState<TotpUri | ErrorMsg>();
  const userAuth = useAuth();

  useEffect(() => {
    addFirstTimeTOTP(userAuth).then(setUri);
  }, [userAuth]);

  if (!uri) return { message: "Loading..." };
  if ("error" in uri) return { message: `Error: ${uri.error}` };
  return uri;
}
