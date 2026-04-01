export interface AdminUser {
  id: string;
  username: string | null;
  email: string;
  phone: string | null;
  created_at: string;
  last_login_at: string | null;
  keys_test: number;
  keys_pro: number;
  keys_pack: number;
  keys_basic: number;
  affiliate_code: string | null;
  banned: boolean;
  banned_reason: string | null;
  reward_blocked: boolean;
  suspicion_reason: string | null;
  recovery_email_sent_at: string | null;
  whatsapp_support_link_sent_at: string | null;
  afiliados_update_email_sent_at: string | null;
  affiliate_email_sent_at: string | null;
  youtube_email_sent_at: string | null;
  news_email_sent_at: string | null;
  promo_email_sent_at: string | null;
  maintenance_email_sent_at: string | null;
  commission_balance?: number;
  total_earned_commissions?: number;
  total_withdrawn_commissions?: number;
  is_admin?: boolean;
}

export interface AdminKey {
  id: string;
  key: string;
  type: string;
  expires_at: string | null;
  created_at: string;
  user_id: string;
  username: string;
  command_count: number;
  credit_limit: number | null;
  reminder_sent_at: string | null;
  feedback_sent_at: string | null;
  phone: string | null;
}

export interface AdminPayment {
  id: string;
  user_id: string;
  username: string;
  amount: number;
  payment_method: string;
  status: string;
  order_id: string | null;
  created_at: string;
}

export interface AdminAffiliate {
  id: string;
  username: string;
  email: string;
  affiliate_code: string;
  referrals_count: number;
  referrals: { username: string; email: string; created_at: string }[];
  afiliados_update_email_sent_at: string | null;
}

export interface AdminWithdrawal {
  id: string;
  user_id: string;
  username: string;
  email: string;
  amount: number;
  pix_key: string;
  status: string;
  created_at: string;
  reviewed_at: string | null;
  notes: string | null;
  rejection_reason: string | null;
}

export interface AdminTicket {
  id: string;
  user_id: string;
  username: string;
  email: string;
  subject: string;
  status: string;
  priority: string;
  category: string | null;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminTicketMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  content: string;
  is_admin: boolean;
  created_at: string;
  attachment_url: string | null;
  attachment_type: string | null;
  attachment_name: string | null;
}

export interface BulkProgress {
  current: number;
  total: number;
  results: { username: string; status: string; error?: string }[];
  done: boolean;
  sent: number;
  errors: number;
}

export interface EmailProgress {
  current: number;
  total: number;
  results: { username: string; email: string; status: string; error?: string }[];
  done: boolean;
  sent: number;
  errors: number;
}
