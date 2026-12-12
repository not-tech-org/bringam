"use client";

import Link from "next/link";
import { MdOutlineVerifiedUser } from "react-icons/md";
import { useUser } from "@/app/contexts/UserContext";

const VendorVerificationNotice = () => {
  const { isVendorView } = useUser();

  if (!isVendorView) return null;

  return (
    <aside
      aria-label="Business verification reminder"
      className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200/70 bg-amber-50/60 px-4 py-3 text-sm text-gray-700"
    >
      <MdOutlineVerifiedUser
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-lg text-amber-700"
      />
      <p className="min-w-0 flex-1 leading-5">
        <span className="font-semibold text-gray-900">Verify your business.</span>{" "}
        Complete CAC verification to keep your vendor profile up to date.
      </p>
      <Link
        href="/support"
        className="shrink-0 font-semibold text-primary underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
      >
        Get help
      </Link>
    </aside>
  );
};

export default VendorVerificationNotice;
