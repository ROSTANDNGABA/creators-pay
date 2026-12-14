export type CreatorStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type ContentStatus = 'draft' | 'pending_review' | 'published' | 'rejected' | 'archived';
export type ContentAccess = 'free' | 'paid';
export type OfferStatus = 'draft' | 'active' | 'archived';
export type SubscriptionStatus = 'pending' | 'active' | 'expired' | 'cancelled';
export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'cancelled';
export type WithdrawalStatus = 'pending' | 'approved' | 'processing' | 'paid' | 'rejected';

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface Creator {
  id: string;
  user_id: string;
  username: string;
  description: string | null;
  banner_url: string | null;
  status: CreatorStatus;
  validated_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'display_name' | 'avatar_url' | 'bio'> | null;
}

export interface CreatorRequest {
  id: string;
  user_id: string;
  motivation: string | null;
  portfolio_url: string | null;
  status: CreatorStatus;
  rejection_reason: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
}

export interface Content {
  id: string;
  creator_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  youtube_video_id: string | null;
  thumbnail_url: string | null;
  access_type: ContentAccess;
  status: ContentStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  creators?: Pick<Creator, 'id' | 'username' | 'status' | 'profiles'> | null;
  categories?: Pick<Category, 'id' | 'name' | 'slug'> | null;
}

export interface Offer {
  id: string;
  creator_id: string;
  name: string;
  description: string | null;
  price_xaf: number;
  duration_days: number;
  status: OfferStatus;
  created_at: string;
  updated_at: string;
  creators?: Pick<Creator, 'id' | 'username' | 'profiles'> | null;
}

export interface Subscription {
  id: string;
  user_id: string;
  offer_id: string;
  status: SubscriptionStatus;
  starts_at: string | null;
  expires_at: string | null;
  auto_renew: boolean;
  created_at: string;
  offers?: Offer | null;
}

export interface Payment {
  id: string;
  user_id: string;
  subscription_id: string | null;
  provider: string;
  provider_reference: string | null;
  amount_xaf: number;
  status: PaymentStatus;
  paid_at: string | null;
  created_at: string;
}

export interface CreatorWallet {
  id: string;
  creator_id: string;
  currency: string;
  available_balance: number;
  pending_balance: number;
  updated_at: string;
}

export interface Transaction {
  id: string;
  creator_id: string | null;
  payment_id: string | null;
  transaction_type: string;
  amount_xaf: number;
  description: string | null;
  created_at: string;
}

export interface Withdrawal {
  id: string;
  creator_id: string;
  amount_xaf: number;
  payment_method: string;
  account_reference: string;
  status: WithdrawalStatus;
  rejection_reason: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string | null;
  data: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  content_id: string | null;
  creator_id: string | null;
  reason: string;
  description: string | null;
  status: string;
  created_at: string;
}
