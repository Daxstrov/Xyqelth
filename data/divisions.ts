/* ==========================================================================
   REPUBLIC OF XYQELTH — divisions.ts + cities.ts
   Derived views over the preserved national geography: the Seven Divisions
   directory and the flat registry of all eighteen cities.
   ========================================================================== */

import { STATES, TOTAL_CITIES, findCity, type MapCity, type MapState } from './national-map';

export interface Division {
  id: string;
  name: string;
  type: string;
  capital: string;
  isCapital: boolean;
  cityCount: number;
  cityNames: string[];
}

/** The Seven Divisions — VAELORIA, QUENMAR, AURETH C.T., YSERIN,
 *  THALVENNE, ONDRISKA and NOVARTH — in their canonical map order. */
export const DIVISIONS: Division[] = STATES.map((st: MapState) => ({
  id: st.id,
  name: st.name,
  type: st.type,
  capital: st.capital,
  isCapital: Boolean(st.isCapital),
  cityCount: st.cities.length,
  cityNames: st.cities.map((c) => c.n),
}));

export const TOTAL_CITIES_COUNT = TOTAL_CITIES;
export const TOTAL_DIVISIONS = STATES.length;

export interface CityRecord extends MapCity {
  stateId: string;
  stateName: string;
  stateType: string;
}

/** All eighteen cities of the Republic, flattened, each carrying its state. */
export const CITIES: CityRecord[] = STATES.flatMap((st) =>
  st.cities.map((c) => ({
    ...c,
    stateId: st.id,
    stateName: st.name,
    stateType: st.type,
  }))
);

/** Full dossier lookup for a city by its exact name (e.g. "Aureth"). */
export function findCityDossier(name: string) {
  const found = findCity(name);
  if (!found) return null;
  return {
    city: found.c as CityRecord,
    state: {
      id: found.st.id,
      name: found.st.name,
      type: found.st.type,
      isCapital: Boolean(found.st.isCapital),
    },
  };
}
