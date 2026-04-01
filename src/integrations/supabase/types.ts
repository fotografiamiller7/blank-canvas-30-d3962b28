export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_activity_logs: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_type: string
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      affiliate_milestones: {
        Row: {
          id: string
          key_id: string | null
          milestone: Database["public"]["Enums"]["affiliate_milestone"]
          rewarded_at: string
          user_id: string
        }
        Insert: {
          id?: string
          key_id?: string | null
          milestone: Database["public"]["Enums"]["affiliate_milestone"]
          rewarded_at?: string
          user_id: string
        }
        Update: {
          id?: string
          key_id?: string | null
          milestone?: Database["public"]["Enums"]["affiliate_milestone"]
          rewarded_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_milestones_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "keys"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          value?: string
        }
        Relationships: []
      }
      blocked_email_domains: {
        Row: {
          created_at: string
          domain: string
          id: string
        }
        Insert: {
          created_at?: string
          domain: string
          id?: string
        }
        Update: {
          created_at?: string
          domain?: string
          id?: string
        }
        Relationships: []
      }
      keys: {
        Row: {
          active_session_id: string | null
          command_count: number
          community_sent_at: string | null
          created_at: string | null
          credit_limit: number | null
          customer_name: string | null
          expires_at: string | null
          feedback_sent_at: string | null
          id: string
          is_active: boolean | null
          key: string
          reminder_sent_at: string | null
          retest_sent_at: string | null
          session_last_seen: string | null
          support_sent_at: string | null
          type: string
          use_count: number
          user_id: string
        }
        Insert: {
          active_session_id?: string | null
          command_count?: number
          community_sent_at?: string | null
          created_at?: string | null
          credit_limit?: number | null
          customer_name?: string | null
          expires_at?: string | null
          feedback_sent_at?: string | null
          id?: string
          is_active?: boolean | null
          key: string
          reminder_sent_at?: string | null
          retest_sent_at?: string | null
          session_last_seen?: string | null
          support_sent_at?: string | null
          type: string
          use_count?: number
          user_id: string
        }
        Update: {
          active_session_id?: string | null
          command_count?: number
          community_sent_at?: string | null
          created_at?: string | null
          credit_limit?: number | null
          customer_name?: string | null
          expires_at?: string | null
          feedback_sent_at?: string | null
          id?: string
          is_active?: boolean | null
          key?: string
          reminder_sent_at?: string | null
          retest_sent_at?: string | null
          session_last_seen?: string | null
          support_sent_at?: string | null
          type?: string
          use_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_email_logs: {
        Row: {
          admin_id: string | null
          error_message: string | null
          id: string
          sent_at: string
          status: string
          subject: string
          template_id: string | null
          user_id: string
        }
        Insert: {
          admin_id?: string | null
          error_message?: string | null
          id?: string
          sent_at?: string
          status?: string
          subject: string
          template_id?: string | null
          user_id: string
        }
        Update: {
          admin_id?: string | null
          error_message?: string | null
          id?: string
          sent_at?: string
          status?: string
          subject?: string
          template_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      marketing_whatsapp_logs: {
        Row: {
          admin_id: string
          error_message: string | null
          id: string
          media_type: string | null
          media_url: string | null
          message_content: string | null
          sent_at: string
          status: string | null
          template_name: string | null
          user_id: string
        }
        Insert: {
          admin_id: string
          error_message?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          message_content?: string | null
          sent_at?: string
          status?: string | null
          template_name?: string | null
          user_id: string
        }
        Update: {
          admin_id?: string
          error_message?: string | null
          id?: string
          media_type?: string | null
          media_url?: string | null
          message_content?: string | null
          sent_at?: string
          status?: string | null
          template_name?: string | null
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean
          ticket_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean
          ticket_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          ticket_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      page_views: {
        Row: {
          browser: string | null
          country: string | null
          created_at: string | null
          device_type: string | null
          id: string
          ip_hash: string | null
          is_bot: boolean | null
          os: string | null
          path: string
          referrer: string | null
          session_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          browser?: string | null
          country?: string | null
          created_at?: string | null
          device_type?: string | null
          id?: string
          ip_hash?: string | null
          is_bot?: boolean | null
          os?: string | null
          path: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          browser?: string | null
          country?: string | null
          created_at?: string | null
          device_type?: string | null
          id?: string
          ip_hash?: string | null
          is_bot?: boolean | null
          os?: string | null
          path?: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          order_id: string | null
          payment_gateway: string
          payment_method: string
          status: string
          token_type: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          order_id?: string | null
          payment_gateway?: string
          payment_method: string
          status?: string
          token_type?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          order_id?: string | null
          payment_gateway?: string
          payment_method?: string
          status?: string
          token_type?: string
          user_id?: string
        }
        Relationships: []
      }
      phone_verifications: {
        Row: {
          attempts: number
          created_at: string
          email: string
          expires_at: string
          id: string
          otp_hash: string
          phone: string
          verified: boolean
        }
        Insert: {
          attempts?: number
          created_at?: string
          email: string
          expires_at: string
          id?: string
          otp_hash: string
          phone: string
          verified?: boolean
        }
        Update: {
          attempts?: number
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          otp_hash?: string
          phone?: string
          verified?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          affiliate_code: string | null
          affiliate_email_sent_at: string | null
          afiliados_update_email_sent_at: string | null
          avatar_url: string | null
          banned: boolean
          banned_reason: string | null
          commission_balance: number | null
          cpf: string | null
          created_at: string | null
          full_name: string | null
          id: string
          is_admin: boolean | null
          last_login_at: string | null
          maintenance_email_sent_at: string | null
          meta_pixel_id: string | null
          news_email_sent_at: string | null
          phone: string | null
          phone_verified: boolean
          phone_verified_at: string | null
          pix_key: string | null
          pix_type: string | null
          promo_email_sent_at: string | null
          recovery_email_sent_at: string | null
          referred_by: string | null
          reward_blocked: boolean
          suspicion_reason: string | null
          total_earned_commissions: number | null
          total_withdrawn_commissions: number | null
          updated_at: string | null
          username: string | null
          whatsapp_afiliados_sent_at: string | null
          whatsapp_manutencao_sent_at: string | null
          whatsapp_marketing_sent_at: string | null
          whatsapp_news_sent_at: string | null
          whatsapp_promo_sent_at: string | null
          whatsapp_recovery_sent_at: string | null
          whatsapp_support_link_sent_at: string | null
          whatsapp_youtube_sent_at: string | null
          youtube_email_sent_at: string | null
        }
        Insert: {
          affiliate_code?: string | null
          affiliate_email_sent_at?: string | null
          afiliados_update_email_sent_at?: string | null
          avatar_url?: string | null
          banned?: boolean
          banned_reason?: string | null
          commission_balance?: number | null
          cpf?: string | null
          created_at?: string | null
          full_name?: string | null
          id: string
          is_admin?: boolean | null
          last_login_at?: string | null
          maintenance_email_sent_at?: string | null
          meta_pixel_id?: string | null
          news_email_sent_at?: string | null
          phone?: string | null
          phone_verified?: boolean
          phone_verified_at?: string | null
          pix_key?: string | null
          pix_type?: string | null
          promo_email_sent_at?: string | null
          recovery_email_sent_at?: string | null
          referred_by?: string | null
          reward_blocked?: boolean
          suspicion_reason?: string | null
          total_earned_commissions?: number | null
          total_withdrawn_commissions?: number | null
          updated_at?: string | null
          username?: string | null
          whatsapp_afiliados_sent_at?: string | null
          whatsapp_manutencao_sent_at?: string | null
          whatsapp_marketing_sent_at?: string | null
          whatsapp_news_sent_at?: string | null
          whatsapp_promo_sent_at?: string | null
          whatsapp_recovery_sent_at?: string | null
          whatsapp_support_link_sent_at?: string | null
          whatsapp_youtube_sent_at?: string | null
          youtube_email_sent_at?: string | null
        }
        Update: {
          affiliate_code?: string | null
          affiliate_email_sent_at?: string | null
          afiliados_update_email_sent_at?: string | null
          avatar_url?: string | null
          banned?: boolean
          banned_reason?: string | null
          commission_balance?: number | null
          cpf?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string
          is_admin?: boolean | null
          last_login_at?: string | null
          maintenance_email_sent_at?: string | null
          meta_pixel_id?: string | null
          news_email_sent_at?: string | null
          phone?: string | null
          phone_verified?: boolean
          phone_verified_at?: string | null
          pix_key?: string | null
          pix_type?: string | null
          promo_email_sent_at?: string | null
          recovery_email_sent_at?: string | null
          referred_by?: string | null
          reward_blocked?: boolean
          suspicion_reason?: string | null
          total_earned_commissions?: number | null
          total_withdrawn_commissions?: number | null
          updated_at?: string | null
          username?: string | null
          whatsapp_afiliados_sent_at?: string | null
          whatsapp_manutencao_sent_at?: string | null
          whatsapp_marketing_sent_at?: string | null
          whatsapp_news_sent_at?: string | null
          whatsapp_promo_sent_at?: string | null
          whatsapp_recovery_sent_at?: string | null
          whatsapp_support_link_sent_at?: string | null
          whatsapp_youtube_sent_at?: string | null
          youtube_email_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["affiliate_code"]
          },
        ]
      }
      reseller_customizations: {
        Row: {
          created_at: string
          custom_logo_url: string | null
          extension_name: string | null
          footer_text: string | null
          id: string
          primary_color: string | null
          support_email: string | null
          support_url: string | null
          support_whatsapp: string | null
          updated_at: string
          user_id: string
          welcome_message: string | null
        }
        Insert: {
          created_at?: string
          custom_logo_url?: string | null
          extension_name?: string | null
          footer_text?: string | null
          id?: string
          primary_color?: string | null
          support_email?: string | null
          support_url?: string | null
          support_whatsapp?: string | null
          updated_at?: string
          user_id: string
          welcome_message?: string | null
        }
        Update: {
          created_at?: string
          custom_logo_url?: string | null
          extension_name?: string | null
          footer_text?: string | null
          id?: string
          primary_color?: string | null
          support_email?: string | null
          support_url?: string | null
          support_whatsapp?: string | null
          updated_at?: string
          user_id?: string
          welcome_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reseller_customizations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reseller_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          started_at: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          started_at?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          started_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reseller_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          attachment_name: string | null
          attachment_type: string | null
          attachment_url: string | null
          content: string
          created_at: string
          id: string
          is_admin: boolean
          sender_id: string
          ticket_id: string
        }
        Insert: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          content: string
          created_at?: string
          id?: string
          is_admin?: boolean
          sender_id: string
          ticket_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_url?: string | null
          content?: string
          created_at?: string
          id?: string
          is_admin?: boolean
          sender_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          category: string | null
          created_at: string
          id: string
          is_pinned: boolean | null
          priority: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          is_pinned?: boolean | null
          priority?: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          is_pinned?: boolean | null
          priority?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      withdrawal_requests: {
        Row: {
          admin_notes: string | null
          amount: number
          commission_rate: number | null
          cpf: string | null
          created_at: string
          email: string | null
          fee_amount: number | null
          full_name: string | null
          id: string
          notes: string | null
          payment_id: string | null
          pix_key: string
          pix_type: string | null
          processed_by: string | null
          purchaser_id: string | null
          receipt_url: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          status: string
          type: string | null
          user_id: string
          username: string | null
        }
        Insert: {
          admin_notes?: string | null
          amount: number
          commission_rate?: number | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          fee_amount?: number | null
          full_name?: string | null
          id?: string
          notes?: string | null
          payment_id?: string | null
          pix_key: string
          pix_type?: string | null
          processed_by?: string | null
          purchaser_id?: string | null
          receipt_url?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          status?: string
          type?: string | null
          user_id: string
          username?: string | null
        }
        Update: {
          admin_notes?: string | null
          amount?: number
          commission_rate?: number | null
          cpf?: string | null
          created_at?: string
          email?: string | null
          fee_amount?: number | null
          full_name?: string | null
          id?: string
          notes?: string | null
          payment_id?: string | null
          pix_key?: string
          pix_type?: string | null
          processed_by?: string | null
          purchaser_id?: string | null
          receipt_url?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          status?: string
          type?: string | null
          user_id?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_requests_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "withdrawal_requests_purchaser_id_fkey"
            columns: ["purchaser_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "withdrawal_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ban_suspicious_users: { Args: never; Returns: Json }
      check_all_projects_fraud: { Args: { p_user_id: string }; Returns: Json }
      check_email_exists: { Args: { p_email: string }; Returns: boolean }
      generate_affiliate_code: { Args: never; Returns: string }
      generate_token_string: { Args: { prefix: string }; Returns: string }
      get_analytics_data: {
        Args: { p_exclude_bots?: boolean; p_period?: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_command_count: { Args: { chave_token: string }; Returns: Json }
      is_gibberish_username: { Args: { uname: string }; Returns: boolean }
      is_random_alphanumeric: { Args: { uname: string }; Returns: boolean }
      process_payment_approval: {
        Args: { p_order_id: string; p_user_id?: string }
        Returns: Json
      }
      purge_fraud_rewards: { Args: never; Returns: Json }
      track_project_usage: {
        Args: { chave_token: string; p_project_id: string }
        Returns: Json
      }
      update_profile_commission_balance_by_user: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      update_profile_commission_data_by_user: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      validar_licenca: {
        Args: { chave_token: string; session_id?: string }
        Returns: Json
      }
    }
    Enums: {
      affiliate_milestone:
        | "5_referrals"
        | "10_referrals"
        | "25_referrals"
        | "50_referrals"
        | "100_referrals"
        | "250_referrals"
        | "500_referrals"
        | "1000_referrals"
      affiliate_milestone_type:
        | "5_referrals"
        | "10_referrals"
        | "25_referrals"
        | "50_referrals"
        | "100_referrals"
        | "250_referrals"
        | "500_referrals"
        | "1000_referrals"
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      affiliate_milestone: [
        "5_referrals",
        "10_referrals",
        "25_referrals",
        "50_referrals",
        "100_referrals",
        "250_referrals",
        "500_referrals",
        "1000_referrals",
      ],
      affiliate_milestone_type: [
        "5_referrals",
        "10_referrals",
        "25_referrals",
        "50_referrals",
        "100_referrals",
        "250_referrals",
        "500_referrals",
        "1000_referrals",
      ],
      app_role: ["admin", "user"],
    },
  },
} as const
