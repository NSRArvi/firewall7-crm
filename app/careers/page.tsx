import type { Metadata } from "next";
import { CareersClient } from "@/components/careers/careers-client";

export const metadata: Metadata = {
  title: "Careers | Firewall 7 CRM",
  description:
    "Manage open career positions, departments, employment types, and job applications with CV downloads.",
};

export default function CareersPage() {
  return <CareersClient />;
}
