"use client";

import React, { ChangeEvent, useEffect, useState } from "react";
import Wrapper from "../components/wrapper/Wrapper";
import { FaPlus } from "react-icons/fa";
import Modal from "../components/common/Modal";
import EditStore from "../components/store/forms/EditStore";
import ConfirmationModal from "../components/common/ConfirmationModal";
import {
  getUserProfile,
  getAllStores,
  getStoreForEdit,
  updateVendorStore,
  deactivateVendorStore,
  getAllCountries,
  getStatesByCountryId,
  getCitiesByStateId,
} from "../services/AuthService";
import Image from "next/image";
import Link from "next/link";
import StoreCardMenu from "../components/common/StoreCardMenu";
import { StoreFormData, StoreData, Country, State, City } from "../types";
import { SkeletonCard } from "../components/common/Skeleton";
import { showToast } from "../components/utils/helperFunctions";
import { getServerMessage } from "../lib/apiFeedback";

const createEmptyEditState = (): StoreFormData => ({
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
  address: {
    city: 0,
    country: 0,
    landmark: "",
    lga: "",
    state: 0,
    street: "",
    longitude: 0,
    latitude: 0,
  },
  profilePhotoUrl: "",
  coverPhotoUrl: "",
  active: true,
});

const VendorStore = () => {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false);
  const [editingStoreId, setEditingStoreId] = useState<string>("");
  const [deactivatingStoreId, setDeactivatingStoreId] = useState<string>("");
  const [deactivatingStoreName, setDeactivatingStoreName] =
    useState<string>("");
  const [vendorUuid, setVendorUuid] = useState<string>("");
  const [stores, setStores] = useState<StoreData[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [states, setStates] = useState<State[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasFetched, setHasFetched] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [deactivateLoading, setDeactivateLoading] = useState(false);

  const openEditModal = () => setIsEditOpen(true);
  const closeEditModal = () => {
    setIsEditOpen(false);
    setEditingStoreId("");
    setEditState(createEmptyEditState());
    setStates([]);
    setCities([]);
  };

  const openDeactivateModal = () => setIsDeactivateOpen(true);
  const closeDeactivateModal = () => {
    setIsDeactivateOpen(false);
    setDeactivatingStoreId("");
    setDeactivatingStoreName("");
  };

  const [editState, setEditState] = useState<StoreFormData>(
    createEmptyEditState
  );

  const onEditChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setEditState((prevState) => ({
      ...prevState,
      [e.target.name]: e.target.value,
    }));
  };

  const onUpdateVendorStore = async () => {
    if (!editingStoreId) return;

    const reqBody = {
      vendorUuid: vendorUuid,
      name: editState.name,
      description: editState.description,
      phoneNumber: editState.phoneNumber,
      email: editState.email,
      website: editState.website,
      address: {
        ...editState.address,
        city: Number(editState.city),
        country: Number(editState.country),
        landmark: editState.landmark,
        lga: editState.lga,
        state: Number(editState.state),
        street: editState.street,
        longitude: editState.address?.longitude ?? 0,
        latitude: editState.address?.latitude ?? 0,
      },
      profilePhotoUrl: editState.profilePhotoUrl,
      coverPhotoUrl: editState.coverPhotoUrl,
      active: editState.active,
    };

    try {
      setEditLoading(true);
      const response = await updateVendorStore(editingStoreId, reqBody);

      // Refresh stores list after updating
      if (vendorUuid) {
        await fetchVendorStores(vendorUuid);
      }

      return response.data.message;
    } catch (error) {
      console.error("Error updating vendor store:", error);
      throw error; // Re-throw to let the EditStore component handle the error
    } finally {
      setEditLoading(false);
    }
  };

  const handleEditStore = async (storeId: string) => {
    try {
      setEditingStoreId(storeId);
      const response = await getStoreForEdit(storeId);
      const storeData = response.data.data;
      const address = storeData.address;

      setEditState({
        name: storeData.name || "",
        description: storeData.description || "",
        phoneNumber: storeData.phoneNumber || "",
        email: storeData.email || "",
        website: storeData.website || "",
        category: storeData.category || "",
        country: address?.country?.toString() || "",
        street: address?.street || "",
        city: address?.city?.toString() || "",
        lga: address?.lga || "",
        state: address?.state?.toString() || "",
        landmark: address?.landmark || "",
        address: {
          uuid: address?.uuid,
          entityUuid: address?.entityUuid,
          city: address?.city || 0,
          country: address?.country || 0,
          landmark: address?.landmark || "",
          lga: address?.lga || "",
          state: address?.state || 0,
          street: address?.street || "",
          longitude: address?.longitude ?? 0,
          latitude: address?.latitude ?? 0,
        },
        profilePhotoUrl: storeData.profilePhotoUrl || "",
        coverPhotoUrl: storeData.coverPhotoUrl || "",
        active: storeData.active !== undefined ? storeData.active : true,
      });

      if (address?.country) {
        await fetchStates(address.country);
      }

      if (address?.state) {
        await fetchCities(address.state);
      }

      openEditModal();
    } catch (error) {
      console.error("Error fetching store details for edit:", error);
      setEditingStoreId("");
      showToast(
        getServerMessage(error, "Could not load the store details."),
        "error"
      );
    }
  };

  const handleAddMember = (storeId: string) => {
    // TODO: Implement add member functionality
  };

  const handleDeactivateStore = (storeId: string) => {
    if (!storeId) {
      console.error("No store ID provided for deactivation");
      return;
    }

    // Find the store name for the confirmation message
    const store = stores.find((s) => (s.id || s.uuid) === storeId);

    if (!store) {
      console.error("Store not found for deactivation:", storeId);
      // Show error feedback if store is not found
      import("../components/utils/helperFunctions").then(({ showToast }) => {
        showToast(
          "Store not found. Please refresh the page and try again.",
          "error"
        );
      });
      return;
    }

    setDeactivatingStoreId(storeId);
    setDeactivatingStoreName(store?.name || "this store");
    openDeactivateModal();
  };

  const confirmDeactivateStore = async () => {
    if (!deactivatingStoreId) return;

    try {
      setDeactivateLoading(true);
      const response = await deactivateVendorStore(deactivatingStoreId);

      // Show success feedback to user
      const { showToast } = await import("../components/utils/helperFunctions");
      showToast(
        `"${deactivatingStoreName}" has been deactivated successfully!`,
        "success"
      );

      closeDeactivateModal();
      // Refresh stores list after deactivating
      if (vendorUuid) {
        await fetchVendorStores(vendorUuid);
      }
    } catch (error: any) {
      console.error("Error deactivating vendor store:", error);

      // Show error feedback to user
      const { showToast } = await import("../components/utils/helperFunctions");

      // Extract error message for user feedback
      let errorMessage = `Failed to deactivate "${deactivatingStoreName}". Please try again.`;
      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.message) {
        errorMessage = error.message;
      }

      showToast(errorMessage, "error");
    } finally {
      setDeactivateLoading(false);
    }
  };

  const fetchUserProfile = async () => {
    try {
      const response = await getUserProfile();

      // Extract vendorUuid from the response
      if (response.data.data.vendorResp && response.data.data.vendorResp.uuid) {
        const uuid = response.data.data.vendorResp.uuid;
        setVendorUuid(uuid);
        // Fetch stores for this vendor
        await fetchVendorStores(uuid);
      }
    } catch (error) {
      console.error("Error fetching user profile:", error);
    }
  };

  const fetchVendorStores = async (uuid: string) => {
    try {
      setLoading(true);
      const response = await getAllStores(uuid);
      setStores(response.data.data || []);
    } catch (error) {
      console.error("Error fetching vendor stores:", error);
      setStores([]);
    } finally {
      setLoading(false);
      setHasFetched(true);
    }
  };

  const fetchCountries = async () => {
    try {
      const response = await getAllCountries();
      setCountries(response.data.data || []);
    } catch (error) {
      console.error("Error fetching countries:", error);
      setCountries([]);
    }
  };

  const fetchStates = async (countryId: string | number) => {
    try {
      const response = await getStatesByCountryId(countryId);
      setStates(response.data.data || []);
    } catch (error) {
      console.error("Error fetching states:", error);
      setStates([]);
    }
  };

  const fetchCities = async (stateId: string | number) => {
    try {
      const response = await getCitiesByStateId(stateId);
      setCities(response.data.data || []);
    } catch (error) {
      console.error("Error fetching cities:", error);
      setCities([]);
    }
  };

  const handleEditCountryChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const countryId = e.target.value;
    setEditState((prevState) => ({
      ...prevState,
      country: countryId,
      state: "", // Reset state when country changes
      city: "", // Reset city when country changes
    }));

    // Fetch states for the selected country
    if (countryId) {
      fetchStates(countryId);
    } else {
      setStates([]);
    }
    // Clear cities when country changes
    setCities([]);
  };

  const handleEditStateChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const stateId = e.target.value;
    setEditState((prevState) => ({
      ...prevState,
      state: stateId,
      city: "", // Reset city when state changes
    }));

    // Fetch cities for the selected state
    if (stateId) {
      fetchCities(stateId);
    } else {
      setCities([]);
    }
  };

  useEffect(() => {
    fetchUserProfile();
    fetchCountries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Modal isOpen={isEditOpen} onClose={closeEditModal}>
        <div className="text-black">
          <EditStore
            handleSubmit={onUpdateVendorStore}
            state={editState}
            onChange={onEditChange}
            onClose={closeEditModal}
            loading={editLoading}
            countries={countries}
            states={states}
            cities={cities}
            onCountryChange={handleEditCountryChange}
            onStateChange={handleEditStateChange}
          />
        </div>
      </Modal>

      <ConfirmationModal
        isOpen={isDeactivateOpen}
        onClose={closeDeactivateModal}
        onConfirm={confirmDeactivateStore}
        title="Deactivate Store"
        message={`Are you sure you want to deactivate "${deactivatingStoreName}"? This action will make the store unavailable to customers.`}
        confirmText="Deactivate"
        cancelText="Cancel"
        loading={deactivateLoading}
        type="danger"
      />

      <Wrapper title="My Stores">
        <div className="block">
          <div className="flex items-center justify-between mb-6">
            <p className="font-semibold text-lg">My stores</p>
            <div>
              <Link
                href="/vendor-store/create"
                className="btn-primary my-8 inline-flex w-fit items-center justify-center gap-2 px-[1.3em] py-[.9em] text-sm"
              >
                Create Store
                <FaPlus className="ml-2" />
              </Link>
            </div>
          </div>

          {/* Store Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              <>
                {Array.from({ length: 6 }).map((_, index) => (
                  <SkeletonCard key={index} />
                ))}
              </>
            ) : stores.length > 0 ? (
              stores.map((store) => (
                <div key={store.id || store.uuid} className="relative">
                  <Link href={`/vendor-store/${store.id || store.uuid}`}>
                    <div className="bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                      <div className="flex items-start gap-3">
                        <div className="bg-[#F8F9FB] rounded-lg p-3">
                          <Image
                            src="/icons/store.svg"
                            alt="Store"
                            width={24}
                            height={24}
                          />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-[15px] text-[#1A1C1E]">
                            {store.name}
                          </h3>
                          <p className="text-sm text-[#666668] mt-1">
                            {store.description || store.type || "Store"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-8">
                        <p className="text-sm text-[#666668] mb-2">
                          Store members
                        </p>
                        <div className="flex items-center">
                          {store.members && store.members.length > 0 ? (
                            <>
                              {store.members
                                .slice(0, 3)
                                .map((member, index: number) => (
                                  <div
                                    key={member.id || index}
                                    className="relative"
                                    style={{
                                      marginLeft: index > 0 ? "-8px" : "0",
                                      zIndex:
                                        (store.members?.length || 0) - index,
                                    }}
                                  >
                                    <Image
                                      src={
                                        member.avatar || "/images/avatar1.svg"
                                      }
                                      alt="Member"
                                      width={24}
                                      height={24}
                                      className="rounded-full border-2 border-white"
                                    />
                                  </div>
                                ))}
                              {store.members.length > 3 && (
                                <div className="relative ml-[-8px] flex items-center justify-center w-6 h-6 rounded-full bg-[#F0F1F3] text-[11px] text-[#666668] border-2 border-white">
                                  +{store.members.length - 3}
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="text-sm text-[#666668]">
                              No members yet
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                  <div className="absolute top-4 right-4 z-10">
                    <StoreCardMenu
                      onEdit={() =>
                        handleEditStore(store.id || store.uuid || "")
                      }
                      onAddMember={() =>
                        handleAddMember(store.id || store.uuid || "")
                      }
                      onDeactivate={() =>
                        handleDeactivateStore(store.id || store.uuid || "")
                      }
                    />
                  </div>
                </div>
              ))
            ) : hasFetched ? (
              <div className="col-span-full flex flex-col justify-center items-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12">
                <Image
                  src="/icons/store.svg"
                  alt=""
                  width={48}
                  height={48}
                  className="opacity-50 mb-4"
                />
                <p className="font-semibold text-gray-900">Create your first store</p>
                <p className="mt-1 max-w-md text-center text-sm leading-6 text-[#666668]">
                  Your store holds the contact, location, and catalogue details customers need before they can buy from you.
                </p>
                <Link
                  href="/vendor-store/create"
                  className="btn-primary mt-5 inline-flex w-fit items-center justify-center gap-2 px-[1.3em] py-[.9em] text-sm"
                >
                  Create Store
                  <FaPlus className="ml-2" />
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </Wrapper>
    </>
  );
};

export default VendorStore;
