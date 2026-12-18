export interface GarageVehicle {
  id: string;
  model: string;
  nickname: string;
  status: 'pending' | 'approved' | 'archived';
  revision: number;
}

export interface GarageReview extends GarageVehicle {
  customer_name: string;
  customer_id: string;
  duplicate: boolean;
}
