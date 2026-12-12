"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { RxExit } from "react-icons/rx";
import AuthBrand from "../components/auth/AuthBrand";
import AuthVisualPanel from "../components/auth/AuthVisualPanel";
import Button from "../components/common/Button";
import Input from "../components/common/Input";
import { showToast } from "../components/utils/helperFunctions";
import { getServerMessage } from "../lib/apiFeedback";
import { safeLocalStorage, updateUserData } from "../lib/utils";
import { becomeVendorApi } from "../services/AuthService";

interface VendorFormData {
  businessName: string;
  rcNumber: string;
}

interface VendorFormErrors {
  businessName?: string;
}

const BUSINESS_NAME_PATTERN = /^[a-zA-Z0-9._\- ]*$/;

const VendorAuth = () => {
  const router = useRouter();
  const [formData, setFormData] = useState<VendorFormData>({
    businessName: "",
    rcNumber: "",
  });
  const [errors, setErrors] = useState<VendorFormErrors>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;

    setFormData((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const onBecomeAVendor = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const businessName = formData.businessName.trim();
    const rcNumber = formData.rcNumber.trim();

    if (!businessName) {
      const message = "Business name is required";
      setErrors({ businessName: message });
      showToast(message, "error");
      return;
    }

    if (!BUSINESS_NAME_PATTERN.test(businessName)) {
      const message =
        "Business name can only contain letters, numbers, spaces, dots, hyphens, and underscores";
      setErrors({ businessName: message });
      showToast(message, "error");
      return;
    }

    setIsLoading(true);

    try {
      const response = await becomeVendorApi({
        businessName,
        ...(rcNumber ? { rcNumber } : {}),
      });

      showToast(
        response.data?.message ||
          "Your vendor account has been created successfully",
        "success"
      );

      const currentUserData = JSON.parse(
        safeLocalStorage.getItem("userDetails", '{"scope": []}')
      );
      const currentScope = currentUserData.scope || [];
      const updatedScope = currentScope.includes("VENDOR")
        ? currentScope
        : [...currentScope, "VENDOR"];

      updateUserData("userDetails", {
        ...currentUserData,
        scope: updatedScope,
      });

      window.setTimeout(() => router.push("/dashboard"), 1500);
    } catch (error) {
      showToast(
        getServerMessage(
          error,
          "Failed to create vendor account. Please try again."
        ),
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="h-[100vh] min-h-[100vh] max-h-[100vh] w-[100vw] min-w-[100vw] max-w-[100vw] overflow-hidden bg-white text-black lg:grid lg:grid-cols-[2fr_3fr]">
      <AuthVisualPanel
        imageSrc="/images/vendor-signup.png"
        imageAlt="A vendor preparing a customer order in her store"
        eyebrow="Sell with Bringam"
        title="Turn your products into a growing online business."
        description="Set up your profile, list your products, and manage customer orders from one place."
      />

      <section className="flex h-full min-h-0 flex-col overflow-hidden bg-white">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-gray-100 px-5 py-5 sm:px-8 lg:border-b-0 lg:px-12 lg:py-7">
          <AuthBrand />
          <button
            type="button"
            onClick={() => router.push("/all")}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 sm:px-4"
          >
            <RxExit aria-hidden="true" />
            <span className="hidden sm:inline">Switch to customer</span>
            <span className="sm:hidden">Customer view</span>
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center px-5 py-10 sm:px-8 lg:px-12 lg:py-8">
            <div className="w-full max-w-[620px]">
              <div className="mb-8">
                <p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-[#586a65]">
                  Vendor onboarding
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl">
                  Create your vendor profile
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-6 text-gray-600 sm:text-base">
                  Add your business name to start listing products and managing
                  orders on Bringam.
                </p>
              </div>

              <form onSubmit={onBecomeAVendor} noValidate className="space-y-6">
                <Input
                  label="Business name"
                  type="text"
                  name="businessName"
                  id="businessName"
                  value={formData.businessName}
                  onChange={handleInputChange}
                  placeholder="Enter business name"
                  className="w-full rounded-lg border border-gray-300 bg-white transition-colors focus:border-gray-700 focus:ring-2 focus:ring-gray-200"
                  error={errors.businessName}
                  required
                  autoComplete="organization"
                />

                <Input
                  label="RC number (optional)"
                  helperText="Enter your Corporate Affairs Commission registration number, if available."
                  type="text"
                  name="rcNumber"
                  id="rcNumber"
                  value={formData.rcNumber}
                  onChange={handleInputChange}
                  placeholder="Enter RC number"
                  className="w-full rounded-lg border border-gray-300 bg-white uppercase transition-colors focus:border-gray-700 focus:ring-2 focus:ring-gray-200"
                  maxLength={64}
                  autoComplete="off"
                />

                <Button
                  type="submit"
                  primary
                  className="!mb-0 !mt-8 min-h-12 w-full rounded-lg text-base font-semibold focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                  isLoading={isLoading}
                  disabled={isLoading}
                >
                  Create vendor account
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};

export default VendorAuth;
