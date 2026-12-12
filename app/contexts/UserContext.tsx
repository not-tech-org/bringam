"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  safeLocalStorage,
  updateUserData,
  getUserTypeInfo,
  getInitials,
  getDefaultAccountRoute,
} from "@/app/lib/utils";
import { updatePreferredView } from "@/app/services/AuthService";
import { getServerMessage } from "@/app/lib/apiFeedback";
import { showToast } from "@/app/components/utils/helperFunctions";
import type { AccountView, UserProfileData } from "@/app/types";

interface UserContextType {
  isVendorView: boolean;
  isVendorCapable: boolean;
  isSwitchingView: boolean;
  userName: string;
  userInitials: string;
  switchToCustomer: () => Promise<void>;
  switchToVendor: () => Promise<void>;
  getDefaultRoute: () => string;
  updateUserState: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [isVendorView, setIsVendorView] = useState(false);
  const [isVendorCapable, setIsVendorCapable] = useState(false);
  const [isSwitchingView, setIsSwitchingView] = useState(false);
  const [userName, setUserName] = useState("User");
  const [userInitials, setUserInitials] = useState("U");
  const router = useRouter();

  // Initialize and update user state
  const updateUserState = () => {
    const { vendorCapable, vendorView, profileData } = getUserTypeInfo();

    // Update vendor capability first
    setIsVendorCapable(vendorCapable);

    // Update vendor view status - only if user is vendor capable
    setIsVendorView(vendorView);

    // Update user name
    let displayName = "User";
    if (
      vendorView &&
      profileData?.customerResp?.firstName &&
      profileData?.vendorResp?.businessName
    ) {
      displayName = `${profileData.customerResp.firstName} - (${profileData.vendorResp.businessName})`;
    } else if (profileData?.customerResp?.firstName) {
      displayName = profileData.customerResp.firstName;
    } else if (profileData?.vendorResp?.businessName) {
      displayName = profileData.vendorResp.businessName;
    }
    setUserName(displayName);

    const ownerName = [
      profileData?.customerResp?.firstName,
      profileData?.customerResp?.lastName,
    ]
      .filter(Boolean)
      .join(" ");
    setUserInitials(
      getInitials(ownerName || profileData?.vendorResp?.businessName)
    );
  };

  // Get the appropriate default route based on user type
  const getDefaultRoute = () => {
    const { profileData } = getUserTypeInfo();
    return getDefaultAccountRoute(profileData);
  };

  const switchAccountView = async (view: AccountView) => {
    if (isSwitchingView || (view === "VENDOR" && !isVendorCapable)) return;

    setIsSwitchingView(true);

    try {
      const response = await updatePreferredView(view);
      const confirmedView =
        response.data.data === "CUSTOMER" || response.data.data === "VENDOR"
          ? response.data.data
          : view;
      const profileData = JSON.parse(
        safeLocalStorage.getItem("profileDetails", "{}")
      ) as UserProfileData;

      updateUserData("profileDetails", {
        ...profileData,
        preferredView: confirmedView,
      });
      router.push(confirmedView === "VENDOR" ? "/dashboard" : "/all");
    } catch (error) {
      showToast(
        getServerMessage(
          error,
          "Unable to switch account view. Please try again."
        ),
        "error"
      );
    } finally {
      setIsSwitchingView(false);
    }
  };

  const switchToCustomer = () => switchAccountView("CUSTOMER");
  const switchToVendor = () => switchAccountView("VENDOR");

  // Listen for localStorage changes to update state in real-time
  useEffect(() => {
    updateUserState();

    // Listen for storage changes (when localStorage is updated)
    const handleStorageChange = () => {
      updateUserState();
    };

    window.addEventListener("storage", handleStorageChange);

    // Also listen for custom events when localStorage is updated in the same tab
    window.addEventListener("userDataUpdated", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("userDataUpdated", handleStorageChange);
    };
  }, []);

  return (
    <UserContext.Provider
      value={{
        isVendorView,
        isVendorCapable,
        isSwitchingView,
        userName,
        userInitials,
        switchToCustomer,
        switchToVendor,
        getDefaultRoute,
        updateUserState,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};
