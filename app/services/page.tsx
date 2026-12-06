import type { Metadata } from "next";
import { ServicesClient } from "@/components/services/services-client";

export const metadata: Metadata = {
  title: "Services | Firewall 7 CRM",
  description:
    "Manage Firewall 7 cybersecurity service categories, catalog offerings, and pricing.",
};

export default function ServicesPage() {
  return <ServicesClient />;
}
