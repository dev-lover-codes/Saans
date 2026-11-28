import { connection } from "next/server";
import { SaansApp } from "@/components/SaansApp";
import { Benefits } from "@/components/sections/Benefits";
import { Footer } from "@/components/layout/Footer";

export default async function HomePage() {
  await connection();
  return <SaansApp benefitsSlot={<Benefits />} footerSlot={<Footer />} />;
}
