import type { Metadata } from "next";
import CatalogCategoryPage from "@/components/CatalogCategoryPage";

export const metadata: Metadata = { title: "Batteries | Oltimo", description: "Enquire about battery options for your vehicle or application." };
export default function Page() { return <CatalogCategoryPage category="batteries" />; }
