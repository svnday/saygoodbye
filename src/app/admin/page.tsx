import type { Metadata } from "next";
import { AdminClient } from "@/components/AdminClient";

export const metadata: Metadata = {
  title: "Admin | Say Goodbye",
};

export default function AdminPage() {
  return <AdminClient />;
}
