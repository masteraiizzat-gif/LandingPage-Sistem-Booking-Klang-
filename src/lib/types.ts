export type Lang = 'ms' | 'en';
export type Audience = 'all' | 'men' | 'women' | 'child';
export type Gender = 'male' | 'female';
export type Pref = 'any' | Gender;

export interface Category { id: string; sort: number; name_ms: string; name_en: string; note_ms: string; note_en: string; sensitive: boolean }
export interface Service {
  id: string; category_id: string; sort: number; name_ms: string; name_en: string; desc_ms: string; desc_en: string;
  kind: 'service' | 'addon'; audience: Audience; guardian: boolean; featured: boolean; active: boolean; image_url: string | null; max_qty: number;
}
export interface Variant { id: string; service_id: string; sort: number; name_ms: string; name_en: string; price_sen: number; duration_min: number | null; active: boolean }
export interface AddonRule { service_id: string; addon_id: string; state: 'allowed' | 'blocked' }
export interface Achievement { id: string; year: number; sort: number; award: string; event: string; place: string; highlight: 'none' | 'main' | 'podium'; active: boolean }
export interface PublicTherapist { id: string; display_name: string; gender: Gender; services: string[] }
export interface Settings {
  open_min: number; close_min: number; slot_step_min: number; buffer_min: number; horizon_days: number;
  schedule_enabled: boolean; retention_months: number; hero_image: string | null; about_image: string | null;
}
export interface ClosedDate { date: string; label_ms: string; label_en: string }
export interface Catalog {
  categories: Category[]; services: Service[]; variants: Variant[]; addon_rules: AddonRule[];
  achievements: Achievement[]; therapists: PublicTherapist[]; settings: Settings; closed_dates: ClosedDate[];
}

export type Status = 'pending' | 'alt_proposed' | 'confirmed' | 'completed' | 'no_show' | 'cancelled';
export type CustGender = 'male' | 'female' | 'undisclosed';

export interface BookingInput {
  idempotency_key: string; variant_id: string; addons: { variant_id: string; qty: number }[];
  therapist_pref: Pref; therapist_id: string | null; date: string; time_min: number;
  name: string; phone: string; gender: CustGender; note: string; consent: boolean; lang: Lang; expected_total_sen: number;
}
export type Availability =
  | { mode: 'slots'; duration_min: number; times: number[] }
  | { mode: 'preferred'; duration_min: number | null; times: number[] }
  | { mode: 'closed'; label_ms: string; label_en: string };
export type SubmitResult = { ok: true; ref: string; total_sen: number; mode: 'slot' | 'preferred' } | { ok: false; code: string; total_sen?: number };

export interface BookingItem { service_id: string; variant_id: string; name_ms: string; name_en: string; variant_ms: string; variant_en: string; qty: number; unit_price_sen: number; duration_min: number | null; is_addon: boolean; needs_check: boolean }
export interface BookingEvent { id: number | string; at: string; actor_name: string; action: string; detail: Record<string, unknown> }
export interface Payment { id: string; amount_sen: number; method: string; received_at: string; recorded_by_name: string }
export interface Booking {
  id: string; ref: string; version: number; status: Status; source: 'web' | 'walk_in'; mode: 'slot' | 'preferred'; lang: Lang; created_at: string;
  customer_name: string; phone: string; gender: CustGender; note: string; is_guardian: boolean;
  therapist_pref: Pref; requested_therapist_id: string | null; requested_start: string;
  therapist_id: string | null; room_id: string | null; start_at: string | null; duration_min: number | null; block_until: string | null;
  alt_start: string | null; alt_therapist_id: string | null; list_total_sen: number; total_sen: number;
  items: BookingItem[]; payments: Payment[]; events: BookingEvent[];
}
export type Role = 'owner' | 'ops' | 'therapist';
export interface Therapist { id: string; display_name: string; gender: Gender; active: boolean; public: boolean; user_id: string | null }
export interface Shift { id: string; therapist_id: string; weekday: number; start_min: number; end_min: number; break_start: number | null; break_end: number | null }
export interface TimeOff { id: string; therapist_id: string; starts_at: string; ends_at: string; reason: string }
export interface Room { id: string; name: string; active: boolean }
export interface WaTemplate { key: string; body_ms: string; body_en: string }
export interface Profile { user_id: string; full_name: string; email: string; role: Role; active: boolean }
export interface AdminConfig {
  me: { user_id: string; full_name: string; role: Role };
  categories: Category[]; services: Service[]; variants: Variant[]; addon_rules: AddonRule[]; achievements: Achievement[];
  settings: Settings; closed_dates: ClosedDate[]; therapists: Therapist[]; therapist_skills: { therapist_id: string; service_id: string }[];
  shifts: Shift[]; time_off: TimeOff[]; rooms: Room[]; wa_templates: WaTemplate[]; profiles: Profile[];
}
export interface MyJob { ref: string; start_at: string; duration_min: number; customer_first_name: string; services_ms: string; room: string | null; status: Status }
