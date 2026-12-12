"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MdArrowBack } from "react-icons/md";
import CreateStore from "@/app/components/store/forms/CreateStore";
import Wrapper from "@/app/components/wrapper/Wrapper";
import {
  showToast,
  validateEmail,
} from "@/app/components/utils/helperFunctions";
import { getServerMessage } from "@/app/lib/apiFeedback";
import {
  createVendorStore,
  getAllCountries,
  getCitiesByStateId,
  getStoreCategories,
  getStatesByCountryId,
  getUserProfile,
  sendStoreEmailVerification,
} from "@/app/services/AuthService";
import type {
  City,
  Country,
  State,
  StoreCategory,
  StoreFormData,
} from "@/app/types";

const initialState: StoreFormData = {
  name: "",
  description: "",
  phoneNumber: "",
  email: "",
  website: "",
  category: "",
  country: "",
  street: "",
  city: "",
  lga: "",
  state: "",
  landmark: "",
  profilePhotoUrl: "",
  coverPhotoUrl: "",
  active: true,
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export default function CreateStorePage() {
  const router = useRouter();
  const [formData, setFormData] = useState<StoreFormData>(initialState);
  const [vendorUuid, setVendorUuid] = useState("");
  const [countries, setCountries] = useState<Country[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingVerificationCode, setSendingVerificationCode] = useState(false);
  const [verifiedAccountEmail, setVerifiedAccountEmail] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");

  const normalizedEmail = normalizeEmail(formData.email);
  const usesAccountEmail = Boolean(
    verifiedAccountEmail &&
      normalizedEmail === normalizeEmail(verifiedAccountEmail)
  );
  const requiresEmailVerification = Boolean(normalizedEmail && !usesAccountEmail);
  const verificationCodeSent = Boolean(
    requiresEmailVerification && verificationEmail === normalizedEmail
  );

  useEffect(() => {
    const loadFormData = async () => {
      const [profileResult, countriesResult, categoriesResult] =
        await Promise.allSettled([
          getUserProfile(),
          getAllCountries(),
          getStoreCategories(),
        ]);

      if (profileResult.status === "fulfilled") {
        const profile = profileResult.value.data?.data;
        const accountEmail = profile?.verifiedEmail?.trim() || "";

        setVendorUuid(profile?.vendorResp?.uuid || "");

        if (accountEmail && validateEmail(accountEmail)) {
          setVerifiedAccountEmail(accountEmail);
          setFormData((current) =>
            current.email ? current : { ...current, email: accountEmail }
          );
        }
      } else {
        showToast(
          getServerMessage(profileResult.reason, "Could not load your vendor profile."),
          "error"
        );
      }

      if (countriesResult.status === "fulfilled") {
        setCountries(countriesResult.value.data?.data || []);
      } else {
        showToast(
          getServerMessage(countriesResult.reason, "Could not load countries."),
          "error"
        );
      }

      if (categoriesResult.status === "fulfilled") {
        setCategories(categoriesResult.value.data?.data || []);
      } else {
        showToast(
          getServerMessage(categoriesResult.reason, "Could not load store categories."),
          "error"
        );
      }
    };

    loadFormData();
  }, []);

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    if (name === "email" && normalizeEmail(value) !== verificationEmail) {
      setVerificationEmail("");
      setVerificationCode("");
    }

    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleUseAccountEmail = () => {
    if (!verifiedAccountEmail) return;

    setFormData((current) => ({ ...current, email: verifiedAccountEmail }));
    setVerificationEmail("");
    setVerificationCode("");
  };

  const handleSendVerificationCode = async () => {
    if (!validateEmail(formData.email)) {
      showToast("Enter a valid store email address first.", "error");
      return;
    }

    try {
      setSendingVerificationCode(true);
      const response = await sendStoreEmailVerification(formData.email.trim());
      setVerificationEmail(normalizedEmail);
      setVerificationCode("");
      showToast(
        response.data?.message || "Verification code sent to the store email.",
        "success"
      );
    } catch (error) {
      showToast(
        getServerMessage(error, "Could not send the verification code."),
        "error"
      );
    } finally {
      setSendingVerificationCode(false);
    }
  };

  const handleCountryChange = async (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const country = event.target.value;
    setFormData((current) => ({ ...current, country, state: "", city: "" }));
    setStates([]);
    setCities([]);

    if (!country) return;

    try {
      const response = await getStatesByCountryId(country);
      setStates(response.data?.data || []);
    } catch (error) {
      showToast(getServerMessage(error, "Could not load states."), "error");
    }
  };

  const handleStateChange = async (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const state = event.target.value;
    setFormData((current) => ({ ...current, state, city: "" }));
    setCities([]);

    if (!state) return;

    try {
      const response = await getCitiesByStateId(state);
      setCities(response.data?.data || []);
    } catch (error) {
      showToast(getServerMessage(error, "Could not load cities."), "error");
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!vendorUuid) {
      showToast("We could not find a vendor profile for this account.", "error");
      return;
    }

    if (!formData.category) {
      showToast("Select a store category.", "error");
      return;
    }

    if (requiresEmailVerification && !verificationCodeSent) {
      showToast("Send a verification code to the store email first.", "error");
      return;
    }

    if (requiresEmailVerification && !verificationCode.trim()) {
      showToast("Enter the verification code sent to the store email.", "error");
      return;
    }

    try {
      setLoading(true);
      const response = await createVendorStore({
        vendorUuid,
        name: formData.name,
        description: formData.description,
        phoneNumber: formData.phoneNumber,
        email: formData.email.trim(),
        ...(requiresEmailVerification
          ? { emailVerificationCode: verificationCode.trim() }
          : {}),
        website: formData.website,
        category: formData.category,
        address: {
          city: Number(formData.city),
          country: Number(formData.country),
          landmark: formData.landmark,
          lga: formData.lga,
          state: Number(formData.state),
          street: formData.street,
          longitude: 0,
          latitude: 0,
        },
        profilePhotoUrl: "",
        coverPhotoUrl: "",
        active: true,
      });

      showToast(response.data?.message || "Store created successfully!", "success");
      router.push("/vendor-store");
    } catch (error) {
      showToast(getServerMessage(error, "Failed to create store. Please try again."), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Wrapper title="Create Store">
      <div className="max-w-3xl pb-10 pt-2 md:pt-4">
        <button
          type="button"
          onClick={() => router.push("/vendor-store")}
          className="mb-6 inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          <MdArrowBack aria-hidden="true" className="text-lg" />
          Back to stores
        </button>

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-950">Create a new store</h2>
          <p className="mt-2 text-sm leading-6 text-gray-500">
            Add your store details and location. You can update them later.
          </p>
        </div>

        <CreateStore
          handleSubmit={handleSubmit}
          state={formData}
          onChange={handleChange}
          onCancel={() => router.push("/vendor-store")}
          loading={loading}
          categories={categories}
          countries={countries}
          states={states}
          cities={cities}
          onCountryChange={handleCountryChange}
          onStateChange={handleStateChange}
          verifiedAccountEmail={verifiedAccountEmail}
          requiresEmailVerification={requiresEmailVerification}
          verificationCode={verificationCode}
          verificationCodeSent={verificationCodeSent}
          sendingVerificationCode={sendingVerificationCode}
          onVerificationCodeChange={(event) =>
            setVerificationCode(event.target.value)
          }
          onSendVerificationCode={handleSendVerificationCode}
          onUseAccountEmail={handleUseAccountEmail}
        />
      </div>
    </Wrapper>
  );
}
