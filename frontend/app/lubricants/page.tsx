import type { Metadata } from "next";
import CatalogCategoryPage from "@/components/CatalogCategoryPage";

export const metadata: Metadata = { title: "Oltimo Lubricants | Automotive & Industrial Oils", description: "Browse Oltimo automotive and industrial lubricants and request current prices.", alternates: { canonical: "/lubricants" } };
export default function Page() { return <CatalogCategoryPage category="lubricants" />; }
