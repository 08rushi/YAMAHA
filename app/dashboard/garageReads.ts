import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { GarageVehicle, GarageReview } from './garageTypes';

export async function customerGarage(customerId: string, appointmentIds: string[]) {
  const links = new Map<string, string>();
  const unavailable = { vehicles: [], links, garageError: 'Garage unavailable. You can still enter a model manually.' };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.from('customer_vehicles')
      .select('id,model,nickname,status,revision').eq('customer_id', customerId).order('nickname');
    if (error || !data) return unavailable;
    // Look up every loaded visit, including those outside the recent appointment list.
    if (appointmentIds.length && data.length) {
      const visits = await client.from('service_appointments')
        .select('id,vehicle_id').eq('customer_id', customerId).in('id', appointmentIds);
      if (visits.error || !visits.data) return unavailable;
      for (const visit of visits.data) if (visit.vehicle_id) links.set(visit.id, visit.vehicle_id);
    }
    return { vehicles: data as GarageVehicle[], links, garageError: undefined };
  } catch { return unavailable; }
}

export async function advisorGarage() {
  const unavailable = { vehicles: [], garageError: 'Vehicle review is temporarily unavailable. Refresh to try again.' };
  try {
    const client = await createSupabaseServerClient();
    const { data, error } = await client.rpc('garage_review_queue');
    if (error || !Array.isArray(data)) return unavailable;
    return { vehicles: data as GarageReview[], garageError: undefined };
  } catch { return unavailable; }
}
