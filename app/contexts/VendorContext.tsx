import React, { ChangeEvent, createContext, ReactNode, useState } from "react";

interface VendorContextType {
  onSignUpVendor: (e: React.FormEvent) => any;
  state: StateType;
}

interface StateType {
  email: string;
  businessName: string;
  rcNumber: string;
}

export const VendorContext = createContext<VendorContextType | undefined>(
  undefined
);

export const OnVendorProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<StateType>({
    email: "",
    businessName: "",
    rcNumber: "",
  });

  const { email, businessName, rcNumber } = state;

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    setState((prevState) => ({
      ...prevState,
      [e.target.name]: e.target.value,
    }));
  };
};
