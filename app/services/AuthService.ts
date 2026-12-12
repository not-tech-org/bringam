import axios from "axios";
import Cookies from "js-cookie";
import { rejectUnsuccessfulApiResponse } from "../lib/apiFeedback";
import type {
  GetStoreProductsByStoreParams,
  StoreProductPageResponse,
  StoreProductResponse,
} from "../types/storeProduct";
import type { CreateProductPayload } from "../types/product";
import type {
  AccountView,
  ApiResponse,
  BecomeVendorPayload,
  LoginResponseData,
  PreferredViewPayload,
  CreateStorePayload,
  StoreCategory,
  StoreData,
  UpdateStorePayload,
  UserProfileData,
  VendorDashboardData,
} from "../types";

const baseUrl = () => {
  return process.env.NEXT_PUBLIC_API_URL;
};

const secoundaryUrl = () => {
  return {
    auth: "auth-service",
    vendor: "vendor-service",
  };
};

const BACKEND_URL = `${process.env.NEXT_PUBLIC_API_URL}/auth-service/api/v1`;

// Create axios instance for auth service
const authApi = axios.create({
  baseURL: `${baseUrl()}/${secoundaryUrl().auth}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Create axios instance for vendor service
const vendorApi = axios.create({
  baseURL: `${baseUrl()}/${secoundaryUrl().vendor}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add request interceptor to automatically include auth token
const addAuthInterceptor = (apiInstance: any) => {
  apiInstance.interceptors.request.use(
    (config: any) => {
      const token = Cookies.get("bringAmToken");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error: any) => {
      return Promise.reject(error);
    }
  );
};

// Add auth interceptor to both instances
addAuthInterceptor(authApi);
addAuthInterceptor(vendorApi);
authApi.interceptors.response.use(rejectUnsuccessfulApiResponse);
vendorApi.interceptors.response.use(rejectUnsuccessfulApiResponse);

export const signupApi = async (data: object) => {
  const response = await authApi.post("/registration/customer-sign-up", data);
  return response;
};

export const signinApi = async (data: {
  username: string;
  password: string;
}) => {
  const response = await authApi.post<ApiResponse<LoginResponseData>>(
    "/login",
    data
  );
  return response;
};

export const otpApi = async (otp: string) => {
  const response = await authApi.post(`/otp/verify-otp-at-signup/${otp}`, null);
  return response;
};

export const resendOtpApi = async (otp: string) => {
  const response = await authApi.post(`/otp/resend-otp-at-signup/${otp}`, null);
  return response;
};

export const forgotPasswordApi = async (email: string) => {
  const response = await authApi.post(
    `/forgot-password/initiate-password-reset/${encodeURIComponent(email)}`,
    null
  );
  return response;
};

export const resetPasswordApi = async (data: {
  otp: string;
  password: string;
  confirmPassword: string;
}) => {
  const response = await authApi.put(
    "/forgot-password/reset-password-with-otp",
    data
  );
  return response;
};

export const createVendorStore = async (reqBody: CreateStorePayload) => {
  const response = await vendorApi.post<ApiResponse<StoreData>>(
    "/stores",
    reqBody
  );
  return response;
};

export const sendStoreEmailVerification = async (email: string) => {
  const response = await vendorApi.post<ApiResponse<void>>(
    "/stores/email-verification",
    { email }
  );
  return response;
};

export const getStoreCategories = async () => {
  const response = await vendorApi.get<ApiResponse<StoreCategory[]>>(
    "/registration/vendor-categories"
  );
  return response;
};

export const becomeVendorApi = async (data: BecomeVendorPayload) => {
  const response = await authApi.post<ApiResponse<string>>(
    "/customers/become-a-vendor",
    data
  );
  return response;
};

export const logoutApi = async () => {
  const response = await authApi.post("/logout", {});
  // Remove the bringAmToken cookie
  Cookies.remove("bringAmToken");
  // Remove the old authentication cookie (if it exists)
  document.cookie =
    "authentication=false; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
  // Clear localStorage
  localStorage.clear();
  // Redirect to home page
  window.location.href = "/";

  return response;
};

export const getUserProfile = async () => {
  const response = await authApi.get<ApiResponse<UserProfileData>>(
    "/users/get-user-profile"
  );
  return response;
};

export const updatePreferredView = async (view: AccountView) => {
  const payload: PreferredViewPayload = { view };
  const response = await authApi.put<ApiResponse<AccountView>>(
    "/users/preferred-view",
    payload
  );
  return response;
};

/** Vendor GET /stores — requires vendorUuid (lists that vendor’s stores only). */
export const getAllStores = async (vendorUuid: string) => {
  const response = await vendorApi.get<ApiResponse<StoreData[]>>("/stores", {
    params: { vendorUuid },
  });
  return response;
};

export const getStoreById = async (storeUuid: string) => {
  const response = await vendorApi.get<ApiResponse<StoreData>>(
    `/stores/${storeUuid}`
  );
  return response;
};

export const getStoreForEdit = async (storeUuid: string) => {
  const response = await vendorApi.get<ApiResponse<StoreData>>(
    `/stores/${storeUuid}/edit-details`
  );
  return response;
};

export const updateVendorStore = async (
  storeUuid: string,
  reqBody: UpdateStorePayload
) => {
  const response = await vendorApi.put<ApiResponse<StoreData>>(
    `/stores/${storeUuid}`,
    reqBody
  );
  return response;
};

export const deactivateVendorStore = async (storeUuid: string) => {
  const response = await vendorApi.delete(
    `/stores/deactivate-store/${storeUuid}`
  );
  return response;
};

export const getAllCountries = async () => {
  const response = await authApi.get("/country/get-all-countries");
  return response;
};

export const getStatesByCountryId = async (countryId: string | number) => {
  const response = await authApi.get(
    `/state/get-all-states-by-country-id/${countryId}`
  );
  return response;
};

export const getCitiesByStateId = async (stateId: string | number) => {
  const response = await authApi.get(
    `/city/get-all-cities-by-state-id/${stateId}`
  );
  return response;
};

export const getAllProducts = async () => {
  const response = await vendorApi.get("/products");
  return response;
};

/** Vendor GET /vendor-dashboard — summary data for the authenticated vendor. */
export const getVendorDashboard = async () => {
  const response = await vendorApi.get<ApiResponse<VendorDashboardData>>(
    "/vendor-dashboard"
  );
  return response;
};

export const getAllProductCategories = async () => {
  const response = await authApi.get(
    "/option-groups/get-option-group/product-category"
  );
  return response;
};

export const createProduct = async (reqBody: CreateProductPayload) => {
  const response = await vendorApi.post("/products/create-product", reqBody);
  return response;
};

export const addProductToStore = async (reqBody: object) => {
  const response = await vendorApi.put("/store-products/add-product-to-store", reqBody);
  return response;
};

/**
 * Store Products (Vendor Service)
 * Swagger tag: store-product-controller
 *
 * - GET `/store-products/get-all-by-store?storeUuid=...&pageNo=0&pageSize=50`
 * - GET `/store-products/get-one?uuid=...`
 */
export const getStoreProductsByStore = async (
  params: GetStoreProductsByStoreParams
): Promise<StoreProductPageResponse> => {
  const response = await vendorApi.get("/store-products/get-all-by-store", {
    params: {
      storeUuid: params.storeUuid,
      pageNo: params.pageNo ?? 0,
      pageSize: params.pageSize ?? 50,
    },
  });
  return response.data;
};

export const getSingleStoreProduct = async (
  uuid: string
): Promise<StoreProductResponse> => {
  const response = await vendorApi.get("/store-products/get-one", {
    params: { uuid },
  });
  return response.data;
};
