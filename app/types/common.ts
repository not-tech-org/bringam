// Common types and interfaces shared across the application

export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  status?: number;
  success?: boolean;
}

export interface User {
  id: string;
  uuid: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  isVendor?: boolean;
  vendorResp?: VendorData;
}

export interface VendorData {
  id: string;
  uuid: string;
  businessName?: string;
  businessType?: string;
  isActive: boolean;
}

export type AccountView = "CUSTOMER" | "VENDOR";

export interface CustomerProfileData {
  uuid?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
}

export interface UserProfileData {
  customerResp?: CustomerProfileData;
  vendorResp?: VendorData | null;
  preferredView?: AccountView;
  verifiedEmail?: string;
}

export interface LoginResponseData {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  scope?: string[];
}

export interface PreferredViewPayload {
  view: AccountView;
}

export interface BecomeVendorPayload {
  businessName: string;
  rcNumber?: string;
}

export interface LoadingState {
  isLoading: boolean;
  message?: string;
}

export interface FormError {
  field: string;
  message: string;
}

// Toast types
export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}
