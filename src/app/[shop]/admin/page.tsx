"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useShop } from "@/components/ShopProvider";

export default function AdminLoginPage() {
  const router = useRouter();
  const shop = useShop();
  const [status, setStatus] = useState<"checking" | "ok" | "denied">("checking");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setStatus("denied");
      return;
    }

    // Verify token server-side before storing
    fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ shop: shop.slug }),
    })
      .then((res) => {
        if (res.ok) {
          sessionStorage.setItem(`adminToken:${shop.slug}`, token);
          // Replacing the history entry also drops the token from the address bar.
          router.replace(`/${shop.slug}/admin/customer`);
        } else {
          setStatus("denied");
        }
      })
      .catch(() => setStatus("denied"));
  }, [router, shop.slug]);

  if (status === "checking") {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p style={{ color: "var(--brown-light)" }}>Verifying access…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <p className="text-sm font-medium text-red-600">Access denied.</p>
    </main>
  );
}
