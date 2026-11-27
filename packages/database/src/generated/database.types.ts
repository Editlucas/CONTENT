// Arquivo gerado por packages/database/scripts/gen-types.ts — não edite manualmente.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      ai_generations: {
        Row: {
          id: string;
          workspace_id: string;
          brand_id: string | null;
          content_id: string | null;
          task: Database['public']['Enums']['ai_task'];
          provider: string;
          model: string;
          input: Json;
          output: Json | null;
          status: string;
          error_code: string | null;
          input_tokens: number;
          output_tokens: number;
          latency_ms: number | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          brand_id?: string | null;
          content_id?: string | null;
          task: Database['public']['Enums']['ai_task'];
          provider: string;
          model: string;
          input: Json;
          output?: Json | null;
          status: string;
          error_code?: string | null;
          input_tokens?: number;
          output_tokens?: number;
          latency_ms?: number | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          brand_id?: string | null;
          content_id?: string | null;
          task?: Database['public']['Enums']['ai_task'];
          provider?: string;
          model?: string;
          input?: Json;
          output?: Json | null;
          status?: string;
          error_code?: string | null;
          input_tokens?: number;
          output_tokens?: number;
          latency_ms?: number | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      ai_usage: {
        Row: {
          workspace_id: string;
          period_month: string;
          provider: string;
          task: Database['public']['Enums']['ai_task'];
          generations: number;
          input_tokens: number;
          output_tokens: number;
          updated_at: string;
        };
        Insert: {
          workspace_id: string;
          period_month: string;
          provider: string;
          task: Database['public']['Enums']['ai_task'];
          generations?: number;
          input_tokens?: number;
          output_tokens?: number;
          updated_at?: string;
        };
        Update: {
          workspace_id?: string;
          period_month?: string;
          provider?: string;
          task?: Database['public']['Enums']['ai_task'];
          generations?: number;
          input_tokens?: number;
          output_tokens?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      analytics_snapshots: {
        Row: {
          id: string;
          workspace_id: string;
          social_account_id: string;
          publication_id: string | null;
          captured_at: string;
          period_start: string | null;
          period_end: string | null;
          metrics: Json;
          source: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          social_account_id: string;
          publication_id?: string | null;
          captured_at?: string;
          period_start?: string | null;
          period_end?: string | null;
          metrics: Json;
          source: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          social_account_id?: string;
          publication_id?: string | null;
          captured_at?: string;
          period_start?: string | null;
          period_end?: string | null;
          metrics?: Json;
          source?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      approvals: {
        Row: {
          id: string;
          workspace_id: string;
          content_id: string;
          content_version: number;
          requested_by: string | null;
          reviewer_id: string | null;
          status: Database['public']['Enums']['approval_status'];
          request_note: string | null;
          decision_comment: string | null;
          decided_by: string | null;
          decided_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          content_id: string;
          content_version: number;
          requested_by?: string | null;
          reviewer_id?: string | null;
          status?: Database['public']['Enums']['approval_status'];
          request_note?: string | null;
          decision_comment?: string | null;
          decided_by?: string | null;
          decided_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          content_id?: string;
          content_version?: number;
          requested_by?: string | null;
          reviewer_id?: string | null;
          status?: Database['public']['Enums']['approval_status'];
          request_note?: string | null;
          decision_comment?: string | null;
          decided_by?: string | null;
          decided_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: number;
          workspace_id: string | null;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: number;
          workspace_id?: string | null;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: number;
          workspace_id?: string | null;
          actor_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      brand_assets: {
        Row: {
          id: string;
          workspace_id: string;
          brand_id: string;
          media_asset_id: string;
          kind: string;
          label: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          brand_id: string;
          media_asset_id: string;
          kind: string;
          label?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          brand_id?: string;
          media_asset_id?: string;
          kind?: string;
          label?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      brand_guidelines: {
        Row: {
          id: string;
          workspace_id: string;
          brand_id: string;
          voice_tone: string | null;
          audience: string | null;
          pillars: string[];
          do_list: string[];
          dont_list: string[];
          hashtags: string[];
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          brand_id: string;
          voice_tone?: string | null;
          audience?: string | null;
          pillars?: string[];
          do_list?: string[];
          dont_list?: string[];
          hashtags?: string[];
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          brand_id?: string;
          voice_tone?: string | null;
          audience?: string | null;
          pillars?: string[];
          do_list?: string[];
          dont_list?: string[];
          hashtags?: string[];
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      brands: {
        Row: {
          id: string;
          workspace_id: string;
          name: string;
          slug: string;
          description: string | null;
          primary_color: string | null;
          website: string | null;
          created_by: string | null;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          name: string;
          slug: string;
          description?: string | null;
          primary_color?: string | null;
          website?: string | null;
          created_by?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          primary_color?: string | null;
          website?: string | null;
          created_by?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      campaign_contents: {
        Row: {
          workspace_id: string;
          campaign_id: string;
          content_id: string;
          created_at: string;
        };
        Insert: {
          workspace_id: string;
          campaign_id: string;
          content_id: string;
          created_at?: string;
        };
        Update: {
          workspace_id?: string;
          campaign_id?: string;
          content_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      campaigns: {
        Row: {
          id: string;
          workspace_id: string;
          brand_id: string;
          name: string;
          objective: string | null;
          status: Database['public']['Enums']['campaign_status'];
          starts_on: string | null;
          ends_on: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          brand_id: string;
          name: string;
          objective?: string | null;
          status?: Database['public']['Enums']['campaign_status'];
          starts_on?: string | null;
          ends_on?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          brand_id?: string;
          name?: string;
          objective?: string | null;
          status?: Database['public']['Enums']['campaign_status'];
          starts_on?: string | null;
          ends_on?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      content_media: {
        Row: {
          workspace_id: string;
          content_id: string;
          media_asset_id: string;
          position: number;
          created_at: string;
        };
        Insert: {
          workspace_id: string;
          content_id: string;
          media_asset_id: string;
          position?: number;
          created_at?: string;
        };
        Update: {
          workspace_id?: string;
          content_id?: string;
          media_asset_id?: string;
          position?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      content_versions: {
        Row: {
          id: string;
          workspace_id: string;
          content_id: string;
          version: number;
          title: string;
          body: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          content_id: string;
          version: number;
          title: string;
          body?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          content_id?: string;
          version?: number;
          title?: string;
          body?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      contents: {
        Row: {
          id: string;
          workspace_id: string;
          brand_id: string;
          title: string;
          body: string | null;
          format: Database['public']['Enums']['content_format'];
          status: Database['public']['Enums']['content_status'];
          platforms: Database['public']['Enums']['social_platform'][];
          planned_for: string | null;
          author_id: string | null;
          current_version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          brand_id: string;
          title: string;
          body?: string | null;
          format?: Database['public']['Enums']['content_format'];
          status?: Database['public']['Enums']['content_status'];
          platforms?: Database['public']['Enums']['social_platform'][];
          planned_for?: string | null;
          author_id?: string | null;
          current_version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          brand_id?: string;
          title?: string;
          body?: string | null;
          format?: Database['public']['Enums']['content_format'];
          status?: Database['public']['Enums']['content_status'];
          platforms?: Database['public']['Enums']['social_platform'][];
          planned_for?: string | null;
          author_id?: string | null;
          current_version?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      invitations: {
        Row: {
          id: string;
          workspace_id: string;
          email: string;
          role: Database['public']['Enums']['workspace_role'];
          token_hash: string;
          status: Database['public']['Enums']['invitation_status'];
          invited_by: string | null;
          expires_at: string;
          accepted_at: string | null;
          accepted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          email: string;
          role: Database['public']['Enums']['workspace_role'];
          token_hash: string;
          status?: Database['public']['Enums']['invitation_status'];
          invited_by?: string | null;
          expires_at?: string;
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          email?: string;
          role?: Database['public']['Enums']['workspace_role'];
          token_hash?: string;
          status?: Database['public']['Enums']['invitation_status'];
          invited_by?: string | null;
          expires_at?: string;
          accepted_at?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      media_assets: {
        Row: {
          id: string;
          workspace_id: string;
          brand_id: string | null;
          bucket: string;
          storage_path: string;
          kind: Database['public']['Enums']['media_kind'];
          mime_type: string;
          size_bytes: number;
          width: number | null;
          height: number | null;
          duration_ms: number | null;
          checksum_sha256: string | null;
          alt_text: string | null;
          tags: string[];
          uploaded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          brand_id?: string | null;
          bucket?: string;
          storage_path: string;
          kind: Database['public']['Enums']['media_kind'];
          mime_type: string;
          size_bytes: number;
          width?: number | null;
          height?: number | null;
          duration_ms?: number | null;
          checksum_sha256?: string | null;
          alt_text?: string | null;
          tags?: string[];
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          brand_id?: string | null;
          bucket?: string;
          storage_path?: string;
          kind?: Database['public']['Enums']['media_kind'];
          mime_type?: string;
          size_bytes?: number;
          width?: number | null;
          height?: number | null;
          duration_ms?: number | null;
          checksum_sha256?: string | null;
          alt_text?: string | null;
          tags?: string[];
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          workspace_id: string | null;
          type: string;
          title: string;
          body: string | null;
          link: string | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          workspace_id?: string | null;
          type: string;
          title: string;
          body?: string | null;
          link?: string | null;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          workspace_id?: string | null;
          type?: string;
          title?: string;
          body?: string | null;
          link?: string | null;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      plans: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          price_cents: number | null;
          currency: string;
          billing_interval: string | null;
          limits: Json;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          description?: string | null;
          price_cents?: number | null;
          currency?: string;
          billing_interval?: string | null;
          limits: Json;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          price_cents?: number | null;
          currency?: string;
          billing_interval?: string | null;
          limits?: Json;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          avatar_url: string | null;
          locale: string;
          timezone: string;
          onboarded_at: string | null;
          created_at: string;
          updated_at: string;
          email: string | null;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          avatar_url?: string | null;
          locale?: string;
          timezone?: string;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
          email?: string | null;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          locale?: string;
          timezone?: string;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
          email?: string | null;
        };
        Relationships: [];
      };
      publications: {
        Row: {
          id: string;
          workspace_id: string;
          content_id: string;
          social_account_id: string;
          platform: Database['public']['Enums']['social_platform'];
          status: Database['public']['Enums']['publication_status'];
          caption: string | null;
          scheduled_at: string | null;
          published_at: string | null;
          cancelled_at: string | null;
          external_post_id: string | null;
          external_url: string | null;
          last_error: Json | null;
          idempotency_key: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          content_id: string;
          social_account_id: string;
          platform: Database['public']['Enums']['social_platform'];
          status?: Database['public']['Enums']['publication_status'];
          caption?: string | null;
          scheduled_at?: string | null;
          published_at?: string | null;
          cancelled_at?: string | null;
          external_post_id?: string | null;
          external_url?: string | null;
          last_error?: Json | null;
          idempotency_key?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          content_id?: string;
          social_account_id?: string;
          platform?: Database['public']['Enums']['social_platform'];
          status?: Database['public']['Enums']['publication_status'];
          caption?: string | null;
          scheduled_at?: string | null;
          published_at?: string | null;
          cancelled_at?: string | null;
          external_post_id?: string | null;
          external_url?: string | null;
          last_error?: Json | null;
          idempotency_key?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      publish_job_events: {
        Row: {
          id: number;
          workspace_id: string;
          job_id: string;
          attempt: number;
          event: string;
          detail: Json;
          created_at: string;
        };
        Insert: {
          id?: number;
          workspace_id: string;
          job_id: string;
          attempt: number;
          event: string;
          detail?: Json;
          created_at?: string;
        };
        Update: {
          id?: number;
          workspace_id?: string;
          job_id?: string;
          attempt?: number;
          event?: string;
          detail?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
      publish_jobs: {
        Row: {
          id: string;
          workspace_id: string;
          publication_id: string;
          status: Database['public']['Enums']['publish_job_status'];
          run_at: string;
          attempt: number;
          max_attempts: number;
          locked_at: string | null;
          locked_by: string | null;
          lease_expires_at: string | null;
          last_error: Json | null;
          finished_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          publication_id: string;
          status?: Database['public']['Enums']['publish_job_status'];
          run_at?: string;
          attempt?: number;
          max_attempts?: number;
          locked_at?: string | null;
          locked_by?: string | null;
          lease_expires_at?: string | null;
          last_error?: Json | null;
          finished_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          publication_id?: string;
          status?: Database['public']['Enums']['publish_job_status'];
          run_at?: string;
          attempt?: number;
          max_attempts?: number;
          locked_at?: string | null;
          locked_by?: string | null;
          lease_expires_at?: string | null;
          last_error?: Json | null;
          finished_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      social_accounts: {
        Row: {
          id: string;
          workspace_id: string;
          brand_id: string | null;
          platform: Database['public']['Enums']['social_platform'];
          external_account_id: string;
          display_name: string | null;
          username: string | null;
          avatar_url: string | null;
          scopes: string[];
          status: Database['public']['Enums']['social_account_status'];
          status_detail: string | null;
          token_expires_at: string | null;
          connected_by: string | null;
          last_synced_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          brand_id?: string | null;
          platform: Database['public']['Enums']['social_platform'];
          external_account_id: string;
          display_name?: string | null;
          username?: string | null;
          avatar_url?: string | null;
          scopes?: string[];
          status?: Database['public']['Enums']['social_account_status'];
          status_detail?: string | null;
          token_expires_at?: string | null;
          connected_by?: string | null;
          last_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          brand_id?: string | null;
          platform?: Database['public']['Enums']['social_platform'];
          external_account_id?: string;
          display_name?: string | null;
          username?: string | null;
          avatar_url?: string | null;
          scopes?: string[];
          status?: Database['public']['Enums']['social_account_status'];
          status_detail?: string | null;
          token_expires_at?: string | null;
          connected_by?: string | null;
          last_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          workspace_id: string;
          plan_id: string;
          status: Database['public']['Enums']['subscription_status'];
          provider: string | null;
          provider_customer_id: string | null;
          provider_subscription_id: string | null;
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          plan_id: string;
          status?: Database['public']['Enums']['subscription_status'];
          provider?: string | null;
          provider_customer_id?: string | null;
          provider_subscription_id?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          plan_id?: string;
          status?: Database['public']['Enums']['subscription_status'];
          provider?: string | null;
          provider_customer_id?: string | null;
          provider_subscription_id?: string | null;
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_members: {
        Row: {
          id: string;
          workspace_id: string;
          user_id: string;
          role: Database['public']['Enums']['workspace_role'];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          user_id: string;
          role: Database['public']['Enums']['workspace_role'];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          user_id?: string;
          role?: Database['public']['Enums']['workspace_role'];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspaces: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          logo_url?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          logo_url?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      accept_invitation: { Args: { p_token: string }; Returns: Database['public']['Tables']['workspace_members']['Row'] };
      ai_quota_remaining: { Args: { p_workspace_id: string }; Returns: number };
      cancel_publication: { Args: { p_publication_id: string }; Returns: Database['public']['Tables']['publications']['Row'] };
      create_invitation: { Args: { p_workspace_id: string; p_email: string; p_role: Database['public']['Enums']['workspace_role'] }; Returns: { invitation_id: string; token: string; expires_at: string }[] };
      create_workspace: { Args: { p_name: string; p_slug: string }; Returns: Database['public']['Tables']['workspaces']['Row'] };
      decide_approval: { Args: { p_approval_id: string; p_decision: Database['public']['Enums']['approval_status']; p_comment?: string }; Returns: Database['public']['Tables']['approvals']['Row'] };
      request_approval: { Args: { p_content_id: string; p_note?: string }; Returns: Database['public']['Tables']['approvals']['Row'] };
      schedule_publication: { Args: { p_content_id: string; p_social_account_id: string; p_scheduled_at: string; p_caption?: string }; Returns: Database['public']['Tables']['publications']['Row'] };
      update_member_role: { Args: { p_member_id: string; p_role: Database['public']['Enums']['workspace_role'] }; Returns: Database['public']['Tables']['workspace_members']['Row'] };
      workspace_usage: { Args: { p_workspace_id: string }; Returns: { members: number; pending_invitations: number; brands: number; social_accounts: number; storage_bytes: number; ai_generations_month: number }[] };
    };
    Enums: {
      ai_task: 'caption' | 'script' | 'ideas' | 'campaign' | 'planning' | 'analysis' | 'brand_context';
      approval_status: 'pending' | 'approved' | 'changes_requested' | 'rejected';
      campaign_status: 'planning' | 'active' | 'paused' | 'completed' | 'archived';
      content_format: 'post' | 'carousel' | 'reel' | 'story' | 'short' | 'video' | 'article' | 'thread';
      content_status: 'idea' | 'draft' | 'in_review' | 'changes_requested' | 'approved' | 'scheduled' | 'published' | 'archived';
      invitation_status: 'pending' | 'accepted' | 'revoked' | 'expired';
      media_kind: 'image' | 'video' | 'audio' | 'document';
      publication_status: 'draft' | 'scheduled' | 'processing' | 'published' | 'failed' | 'cancelled';
      publish_job_status: 'queued' | 'running' | 'succeeded' | 'retry_scheduled' | 'failed' | 'needs_reconciliation' | 'cancelled';
      social_account_status: 'active' | 'expired' | 'revoked' | 'error';
      social_platform: 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'linkedin';
      subscription_status: 'trialing' | 'active' | 'past_due' | 'canceled' | 'incomplete';
      workspace_role: 'owner' | 'admin' | 'editor' | 'creator' | 'analyst' | 'client';
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database['public'];
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
