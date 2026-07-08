import type { Metadata } from "next";
import { WallClient } from "@/components/WallClient";

export const metadata: Metadata = {
  title: "The Wall | Say Goodbye",
};

export default function WallPage() {
  return <WallClient />;
}
