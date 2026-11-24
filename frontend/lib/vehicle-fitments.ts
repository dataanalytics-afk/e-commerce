import records from "@/data/vehicle-fitments.json";

export type VehicleFitment = {
  make: string; model: string; yearFrom: number; yearTo: number;
  oilGrade: string; batterySize: string; tyreSize: string; source: string;
};

const fitments = records as VehicleFitment[];
const clean = (value: string) => value.trim().toLocaleLowerCase("en-IN");
export function findVehicleFitment(make: string, model: string, year: number): VehicleFitment | null {
  return fitments.find(item => clean(item.make) === clean(make) && clean(item.model) === clean(model) && year >= item.yearFrom && year <= item.yearTo) ?? null;
}
