import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Payment submitted — Woods",
  description: "Confirmation of your Woods payment instruction",
};

export default function PaymentConfirmationLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
