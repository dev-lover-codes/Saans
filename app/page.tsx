import { connection } from "next/server";
import { Benefits } from "@/components/Benefits";
import { Footer } from "@/components/Footer";
import { SaansApp } from "@/components/SaansApp";

export default async function HomePage() {
  await connection();
  return <SaansApp benefitsSlot={<Benefits />} footerSlot={<Footer />} />;
}
