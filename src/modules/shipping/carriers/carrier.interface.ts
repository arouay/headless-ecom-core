import type { TrackingInfo } from '../shipping.model';

export interface IShippingCarrier {
  readonly name: string;
  getTrackingInfo(trackingNumber: string): Promise<TrackingInfo | null>;
}
