/* ==========================================================================
   REPUBLIC OF XYQELTH — cities.ts
   Convenience re-export of the eighteen-city registry (kept as its own
   module so route handlers and pages can import city data directly).
   ========================================================================== */

export { CITIES, TOTAL_CITIES_COUNT, findCityDossier, type CityRecord } from './divisions';
export { STATES, TOTAL_CITIES, findCity, type MapCity, type MapState } from './national-map';
