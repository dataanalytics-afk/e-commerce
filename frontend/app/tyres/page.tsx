import type { Metadata } from "next";
import CatalogCategoryPage from "@/components/CatalogCategoryPage";

export const metadata: Metadata = { title: "Tyres | Oltimo", description: "Enquire about tyre options and sizes for your vehicle." };
export default function Page() { return <CatalogCategoryPage category="tyres" />; }
