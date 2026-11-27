import { Benefits } from "@/components/Benefits";
import { Footer } from "@/components/Footer";
import { SaansApp } from "@/components/SaansApp";

export default function HomePage() {
  return <SaansApp benefitsSlot={<Benefits />} footerSlot={<Footer />} />;
}
