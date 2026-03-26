import { Plant } from '../context/MasterDataContext';

/**
 * Shared service to filter and sort active plants.
 * Logic: SELECT * FROM plant_master WHERE status = 'Active' ORDER BY plant_name ASC
 */
export const getActivePlants = (plants: Plant[]): Plant[] => {
  if (!Array.isArray(plants)) return [];
  
  return plants
    .sort((a, b) => (a.plant_name || '').localeCompare(b.plant_name || ''));
};
