"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type Interest = {
  department: string;
  setDepartment: (id: string) => void;
  message: string;
  setMessage: (text: string) => void;
};

const Context = createContext<Interest | null>(null);

/** Shares the chosen department and the draft message between the cards, the join section and the form. */
export function InterestProvider({ children }: { children: ReactNode }) {
  const [department, setDepartment] = useState("");
  const [message, setMessage] = useState("");
  return <Context value={{ department, setDepartment, message, setMessage }}>{children}</Context>;
}

export function useInterest() {
  const value = useContext(Context);
  if (!value) throw new Error("useInterest needs an InterestProvider above it");
  return value;
}
