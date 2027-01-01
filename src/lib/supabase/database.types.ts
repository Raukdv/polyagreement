// Generated with `supabase gen types typescript` from the production schema.
// Do not edit by hand: regenerate after every migration (see .claude/NOTES.md → «Tipos de Supabase»).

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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      agreement_confirmations: {
        Row: {
          agreement_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          agreement_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agreement_confirmations_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_confirmations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_external_people: {
        Row: {
          added_by: string | null
          agreement_id: string
          created_at: string
          external_id: string
          space_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          agreement_id: string
          created_at?: string
          external_id: string
          space_id: string
        }
        Update: {
          added_by?: string | null
          agreement_id?: string
          created_at?: string
          external_id?: string
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agreement_external_people_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_external_people_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_external_people_external_id_fkey"
            columns: ["external_id"]
            isOneToOne: false
            referencedRelation: "external_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_external_people_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_history: {
        Row: {
          actor_id: string | null
          agreement_id: string
          category: string | null
          created_at: string
          description: string | null
          external_id: string | null
          id: string
          kind: string
          label: string | null
          link_kind: string | null
          needs: string | null
          old_category: string | null
          old_description: string | null
          old_needs: string | null
          old_title: string | null
          related_agreement_id: string | null
          request_id: string | null
          restored_from: string | null
          review_on: string | null
          safe_word_id: string | null
          seq: number
          subject_id: string | null
          title: string | null
          trial: boolean | null
          value_key: string | null
          visibility: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          agreement_id: string
          category?: string | null
          created_at?: string
          description?: string | null
          external_id?: string | null
          id?: string
          kind: string
          label?: string | null
          link_kind?: string | null
          needs?: string | null
          old_category?: string | null
          old_description?: string | null
          old_needs?: string | null
          old_title?: string | null
          related_agreement_id?: string | null
          request_id?: string | null
          restored_from?: string | null
          review_on?: string | null
          safe_word_id?: string | null
          seq?: never
          subject_id?: string | null
          title?: string | null
          trial?: boolean | null
          value_key?: string | null
          visibility?: string | null
        }
        Update: {
          actor_id?: string | null
          agreement_id?: string
          category?: string | null
          created_at?: string
          description?: string | null
          external_id?: string | null
          id?: string
          kind?: string
          label?: string | null
          link_kind?: string | null
          needs?: string | null
          old_category?: string | null
          old_description?: string | null
          old_needs?: string | null
          old_title?: string | null
          related_agreement_id?: string | null
          request_id?: string | null
          restored_from?: string | null
          review_on?: string | null
          safe_word_id?: string | null
          seq?: never
          subject_id?: string | null
          title?: string | null
          trial?: boolean | null
          value_key?: string | null
          visibility?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agreement_history_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_history_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_history_external_id_fkey"
            columns: ["external_id"]
            isOneToOne: false
            referencedRelation: "external_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_history_related_agreement_id_fkey"
            columns: ["related_agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_history_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "negotiation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_history_restored_from_fkey"
            columns: ["restored_from"]
            isOneToOne: false
            referencedRelation: "agreement_history"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_history_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_links: {
        Row: {
          created_at: string
          created_by: string | null
          from_id: string
          id: string
          kind: string
          space_id: string
          to_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          from_id: string
          id?: string
          kind: string
          space_id: string
          to_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          from_id?: string
          id?: string
          kind?: string
          space_id?: string
          to_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agreement_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_links_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_links_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_links_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_notes: {
        Row: {
          agreement_id: string
          author_id: string
          body: string
          created_at: string
          id: string
          is_private: boolean
          space_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          author_id?: string
          body: string
          created_at?: string
          id?: string
          is_private?: boolean
          space_id: string
          updated_at?: string
        }
        Update: {
          agreement_id?: string
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_private?: boolean
          space_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agreement_notes_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_notes_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_participants: {
        Row: {
          agreement_id: string
          created_at: string
          space_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          created_at?: string
          space_id: string
          user_id: string
        }
        Update: {
          agreement_id?: string
          created_at?: string
          space_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agreement_participants_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_participants_space_id_user_id_fkey"
            columns: ["space_id", "user_id"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["space_id", "user_id"]
          },
          {
            foreignKeyName: "agreement_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_safe_words: {
        Row: {
          agreement_id: string
          created_at: string
          created_by: string | null
          safe_word_id: string
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          created_at?: string
          created_by?: string | null
          safe_word_id: string
        }
        Update: {
          agreement_id?: string
          created_at?: string
          created_by?: string | null
          safe_word_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agreement_safe_words_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_safe_words_safe_word_id_fkey"
            columns: ["safe_word_id"]
            isOneToOne: false
            referencedRelation: "safe_words"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_value_tags: {
        Row: {
          agreement_id: string
          catalog_key: string | null
          created_at: string
          custom_tag_id: string | null
          id: string
          space_id: string
          tagged_by: string | null
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          catalog_key?: string | null
          created_at?: string
          custom_tag_id?: string | null
          id?: string
          space_id: string
          tagged_by?: string | null
        }
        Update: {
          agreement_id?: string
          catalog_key?: string | null
          created_at?: string
          custom_tag_id?: string | null
          id?: string
          space_id?: string
          tagged_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agreement_value_tags_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_value_tags_custom_tag_id_fkey"
            columns: ["custom_tag_id"]
            isOneToOne: false
            referencedRelation: "space_value_tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_value_tags_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreement_value_tags_tagged_by_fkey"
            columns: ["tagged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agreements: {
        Row: {
          author_id: string
          category: string
          created_at: string
          description: string | null
          id: string
          is_trial: boolean
          needs: string | null
          review_on: string | null
          review_pending: boolean
          space_id: string
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          category: string
          created_at?: string
          description?: string | null
          id?: string
          is_trial?: boolean
          needs?: string | null
          review_on?: string | null
          review_pending?: boolean
          space_id: string
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          author_id?: string
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_trial?: boolean
          needs?: string | null
          review_on?: string | null
          review_pending?: boolean
          space_id?: string
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "agreements_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreements_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      external_bonds: {
        Row: {
          created_at: string
          external_id: string
          name: string | null
          space_id: string
          types: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_id: string
          name?: string | null
          space_id: string
          types: string[]
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          external_id?: string
          name?: string | null
          space_id?: string
          types?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_bonds_external_id_fkey"
            columns: ["external_id"]
            isOneToOne: false
            referencedRelation: "external_people"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_bonds_space_id_user_id_fkey"
            columns: ["space_id", "user_id"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["space_id", "user_id"]
          },
        ]
      }
      external_people: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          note: string | null
          space_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          note?: string | null
          space_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          note?: string | null
          space_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_people_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_people_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      member_bonds: {
        Row: {
          created_at: string
          label: string | null
          name_by_a: string | null
          name_by_b: string | null
          space_id: string
          types: string[]
          updated_at: string
          updated_by: string | null
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          label?: string | null
          name_by_a?: string | null
          name_by_b?: string | null
          space_id: string
          types: string[]
          updated_at?: string
          updated_by?: string | null
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          label?: string | null
          name_by_a?: string | null
          name_by_b?: string | null
          space_id?: string
          types?: string[]
          updated_at?: string
          updated_by?: string | null
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_bonds_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_bonds_space_id_user_a_fkey"
            columns: ["space_id", "user_a"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["space_id", "user_id"]
          },
          {
            foreignKeyName: "member_bonds_space_id_user_b_fkey"
            columns: ["space_id", "user_b"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["space_id", "user_id"]
          },
          {
            foreignKeyName: "member_bonds_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      negotiation_log: {
        Row: {
          accepted_by: string[]
          agreement_id: string
          created_at: string
          id: string
          new_description: string | null
          new_needs: string | null
          new_title: string
          old_description: string | null
          old_needs: string | null
          old_title: string
          proposer_id: string | null
          request_id: string | null
          space_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_by?: string[]
          agreement_id: string
          created_at?: string
          id?: string
          new_description?: string | null
          new_needs?: string | null
          new_title: string
          old_description?: string | null
          old_needs?: string | null
          old_title: string
          proposer_id?: string | null
          request_id?: string | null
          space_id: string
        }
        Update: {
          accepted_by?: string[]
          agreement_id?: string
          created_at?: string
          id?: string
          new_description?: string | null
          new_needs?: string | null
          new_title?: string
          old_description?: string | null
          old_needs?: string | null
          old_title?: string
          proposer_id?: string | null
          request_id?: string | null
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "negotiation_log_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiation_log_proposer_id_fkey"
            columns: ["proposer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiation_log_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "negotiation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiation_log_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      negotiation_requests: {
        Row: {
          agreement_id: string
          created_at: string
          id: string
          parent_id: string | null
          proposed_description: string | null
          proposed_needs: string | null
          proposed_title: string
          proposer_id: string
          reason: string | null
          resolved_at: string | null
          space_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          created_at?: string
          id?: string
          parent_id?: string | null
          proposed_description?: string | null
          proposed_needs?: string | null
          proposed_title: string
          proposer_id: string
          reason?: string | null
          resolved_at?: string | null
          space_id: string
          status?: string
        }
        Update: {
          agreement_id?: string
          created_at?: string
          id?: string
          parent_id?: string | null
          proposed_description?: string | null
          proposed_needs?: string | null
          proposed_title?: string
          proposer_id?: string
          reason?: string | null
          resolved_at?: string | null
          space_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "negotiation_requests_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiation_requests_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "negotiation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiation_requests_proposer_id_fkey"
            columns: ["proposer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiation_requests_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      negotiation_votes: {
        Row: {
          comment: string | null
          created_at: string
          decision: string
          request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          decision: string
          request_id: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          decision?: string
          request_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "negotiation_votes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "negotiation_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "negotiation_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          agreement_id: string | null
          count: number
          created_at: string
          detail: string | null
          id: string
          read_at: string | null
          space_id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          agreement_id?: string | null
          count?: number
          created_at?: string
          detail?: string | null
          id?: string
          read_at?: string | null
          space_id: string
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          agreement_id?: string | null
          count?: number
          created_at?: string
          detail?: string | null
          id?: string
          read_at?: string | null
          space_id?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      principle_stances: {
        Row: {
          agreement_id: string
          comment: string | null
          space_id: string
          stance: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          comment?: string | null
          space_id: string
          stance: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          agreement_id?: string
          comment?: string | null
          space_id?: string
          stance?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "principle_stances_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "principle_stances_space_id_user_id_fkey"
            columns: ["space_id", "user_id"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["space_id", "user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar: string | null
          consent_version: string | null
          consented_at: string | null
          created_at: string
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          photo_path: string | null
          preferred_language: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar?: string | null
          consent_version?: string | null
          consented_at?: string | null
          created_at?: string
          email?: string | null
          first_name?: string | null
          id: string
          last_name?: string | null
          photo_path?: string | null
          preferred_language?: string
          updated_at?: string
        }
        Update: {
          avatar?: string | null
          consent_version?: string | null
          consented_at?: string | null
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          photo_path?: string | null
          preferred_language?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      reminder_email_batches: {
        Row: {
          created_at: string
          emails: number
          id: number
          request_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emails: number
          id?: never
          request_id: number
        }
        Update: {
          created_at?: string
          emails?: number
          id?: never
          request_id?: number
        }
        Relationships: []
      }
      round_answers: {
        Row: {
          agreement_id: string
          answer: string
          answered_at: string
          comment: string | null
          round_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          answer: string
          answered_at?: string
          comment?: string | null
          round_id: string
          user_id: string
        }
        Update: {
          agreement_id?: string
          answer?: string
          answered_at?: string
          comment?: string | null
          round_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "round_answers_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "round_answers_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "space_rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "round_answers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      safe_words: {
        Row: {
          created_at: string
          created_by: string
          detail: string
          id: string
          space_id: string
          updated_at: string
          word: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          detail: string
          id?: string
          space_id: string
          updated_at?: string
          word: string
        }
        Update: {
          created_at?: string
          created_by?: string
          detail?: string
          id?: string
          space_id?: string
          updated_at?: string
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "safe_words_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_invitations: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          invited_by: string
          invitee_email: string | null
          invitee_id: string | null
          kind: string
          responded_at: string | null
          responded_by: string | null
          space_id: string
          status: string
          token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          invited_by: string
          invitee_email?: string | null
          invitee_id?: string | null
          kind: string
          responded_at?: string | null
          responded_by?: string | null
          space_id: string
          status?: string
          token_hash?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          invited_by?: string
          invitee_email?: string | null
          invitee_id?: string | null
          kind?: string
          responded_at?: string | null
          responded_by?: string | null
          space_id?: string
          status?: string
          token_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "space_invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_invitations_invitee_id_fkey"
            columns: ["invitee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_invitations_responded_by_fkey"
            columns: ["responded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_invitations_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_members: {
        Row: {
          created_at: string
          role: string
          space_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role?: string
          space_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          role?: string
          space_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_members_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      space_note_agreements: {
        Row: {
          agreement_id: string
          created_at: string
          created_by: string | null
          note_id: string
        }
        ComputedFields: never
        Insert: {
          agreement_id: string
          created_at?: string
          created_by?: string | null
          note_id: string
        }
        Update: {
          agreement_id?: string
          created_at?: string
          created_by?: string | null
          note_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_note_agreements_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_note_agreements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_note_agreements_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "space_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      space_note_participants: {
        Row: {
          added_by: string | null
          created_at: string
          note_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          note_id: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          note_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_note_participants_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_note_participants_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "space_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_note_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      space_note_replies: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          note_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          id?: string
          note_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          note_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_note_replies_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_note_replies_note_id_fkey"
            columns: ["note_id"]
            isOneToOne: false
            referencedRelation: "space_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      space_notes: {
        Row: {
          author_id: string
          body: string
          color: string
          created_at: string
          edited_at: string | null
          id: string
          pinned: boolean
          space_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          body: string
          color?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          pinned?: boolean
          space_id: string
          visibility?: string
        }
        Update: {
          author_id?: string
          body?: string
          color?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          pinned?: boolean
          space_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_notes_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_reminders: {
        Row: {
          created_at: string
          frequency_days: number
          last_sent_at: string | null
          next_run_on: string
          space_id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          frequency_days: number
          last_sent_at?: string | null
          next_run_on?: string
          space_id: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          frequency_days?: number
          last_sent_at?: string | null
          next_run_on?: string
          space_id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_reminders_space_id_user_id_fkey"
            columns: ["space_id", "user_id"]
            isOneToOne: true
            referencedRelation: "space_members"
            referencedColumns: ["space_id", "user_id"]
          },
        ]
      }
      space_reviews: {
        Row: {
          content_hash: string
          created_at: string
          finished_at: string | null
          id: string
          kind: string
          lang: string
          model: string | null
          result: Json | null
          space_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_hash: string
          created_at?: string
          finished_at?: string | null
          id?: string
          kind?: string
          lang: string
          model?: string | null
          result?: Json | null
          space_id: string
          status?: string
          user_id?: string
        }
        Update: {
          content_hash?: string
          created_at?: string
          finished_at?: string | null
          id?: string
          kind?: string
          lang?: string
          model?: string | null
          result?: Json | null
          space_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_reviews_space_id_user_id_fkey"
            columns: ["space_id", "user_id"]
            isOneToOne: false
            referencedRelation: "space_members"
            referencedColumns: ["space_id", "user_id"]
          },
        ]
      }
      space_rounds: {
        Row: {
          close_reason: string | null
          closed_at: string | null
          closed_by: string | null
          id: string
          space_id: string
          started_at: string
          started_by: string | null
        }
        ComputedFields: never
        Insert: {
          close_reason?: string | null
          closed_at?: string | null
          closed_by?: string | null
          id?: string
          space_id: string
          started_at?: string
          started_by?: string | null
        }
        Update: {
          close_reason?: string | null
          closed_at?: string | null
          closed_by?: string | null
          id?: string
          space_id?: string
          started_at?: string
          started_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "space_rounds_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_rounds_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_rounds_started_by_fkey"
            columns: ["started_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      space_value_tags: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          label: string
          space_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          label: string
          space_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_value_tags_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_value_tags_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces: {
        Row: {
          categories: string[]
          created_at: string
          custom_relationship_types: string[]
          description: string | null
          id: string
          kind: string
          name: string
          owner_id: string
          relationship_types: string[]
          safe_words_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          created_at?: string
          custom_relationship_types?: string[]
          description?: string | null
          id?: string
          kind?: string
          name: string
          owner_id?: string
          relationship_types?: string[]
          safe_words_enabled?: boolean
          updated_at?: string
        }
        Update: {
          categories?: string[]
          created_at?: string
          custom_relationship_types?: string[]
          description?: string | null
          id?: string
          kind?: string
          name?: string
          owner_id?: string
          relationship_types?: string[]
          safe_words_enabled?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_tours: {
        Row: {
          off: boolean
          seen: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          off?: boolean
          seen?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          off?: boolean
          seen?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_tours_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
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
      agreement_all_confirmed: {
        Args: { p_agreement_id: string }
        Returns: boolean
      }
      agreement_parties: { Args: { p_agreement_id: string }; Returns: string[] }
      bond_types_ok: { Args: { p_types: string[] }; Returns: boolean }
      answer_space_round: {
        Args: {
          p_agreement_id: string
          p_answer: string
          p_comment?: string
          p_round_id: string
        }
        Returns: boolean
      }
      can_add_agreement_people: {
        Args: { p_agreement_id: string }
        Returns: boolean
      }
      can_link_agreement: { Args: { p_agreement_id: string }; Returns: boolean }
      can_manage_agreement: {
        Args: { p_agreement_id: string }
        Returns: boolean
      }
      can_see_agreement: { Args: { p_agreement_id: string }; Returns: boolean }
      cancel_space_invitation: {
        Args: { p_invitation_id: string }
        Returns: string
      }
      avatars_file_count: { Args: Record<PropertyKey, never>; Returns: number }
      forget_push_endpoints: { Args: { p_endpoints: string[]; p_secret: string }; Returns: number }
      save_push_subscription: { Args: { p_auth: string; p_endpoint: string; p_p256dh: string }; Returns: undefined }
      close_space_round: { Args: { p_round_id: string }; Returns: undefined }
      confirm_agreement: { Args: { p_agreement_id: string }; Returns: boolean }
      create_space_invite_link: { Args: { p_space_id: string }; Returns: Json }
      delete_my_account: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      finish_space_review: {
        Args: { p_model: string; p_result: Json; p_review_id: string }
        Returns: boolean
      }
      get_space_invite_link: { Args: { p_token: string }; Returns: Json }
      html_escape: { Args: { p_text: string }; Returns: string }
      invitation_guard: { Args: { p_space_id: string }; Returns: string }
      invitation_person_name: { Args: { p_user_id: string }; Returns: string }
      invite_to_space_by_email: {
        Args: { p_email: string; p_space_id: string }
        Returns: string
      }
      is_agreement_involved: {
        Args: { p_agreement_id: string }
        Returns: boolean
      }
      is_agreement_participant: {
        Args: { p_agreement_id: string }
        Returns: boolean
      }
      is_space_member: { Args: { p_space_id: string }; Returns: boolean }
      is_space_owner: { Args: { p_space_id: string }; Returns: boolean }
      mark_agreement_reviewed: {
        Args: { p_agreement_id: string }
        Returns: undefined
      }
      mark_tour_seen: {
        Args: { p_tour: string; p_turn_off?: boolean }
        Returns: string
      }
      my_account_has_password: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      my_space_invitations: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          expires_at: string
          id: string
          inviter_name: string
          space_id: string
          space_kind: string
          space_name: string
        }[]
      }
      notify: {
        Args: {
          p_actor_id: string
          p_agreement_id: string
          p_detail?: string
          p_space_id: string
          p_type: string
          p_user_id: string
        }
        Returns: undefined
      }
      notify_invitation_accepted: {
        Args: { p_invited_by: string; p_space_id: string }
        Returns: undefined
      }
      profile_display_name: { Args: { p_user_id: string }; Returns: string }
      propose_negotiation: {
        Args: {
          p_agreement_id: string
          p_description: string
          p_needs?: string
          p_parent_id?: string
          p_reason: string
          p_title: string
        }
        Returns: string
      }
      prune_space_reviews: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      reminder_email: {
        Args: {
          p_days: number
          p_first_name: string
          p_from: string
          p_lang: string
          p_site_url: string
          p_space_id: string
          p_space_name: string
          p_title: string
          p_to: string
        }
        Returns: Json
      }
      remove_member_bond: {
        Args: { p_other_id: string; p_space_id: string }
        Returns: undefined
      }
      respond_space_invitation: {
        Args: { p_accept: boolean; p_invitation_id: string }
        Returns: Json
      }
      respond_space_invite_link: {
        Args: { p_accept: boolean; p_token: string }
        Returns: Json
      }
      restore_agreement_version: {
        Args: { p_history_id: string }
        Returns: undefined
      }
      run_due_reminders: { Args: Record<PropertyKey, never>; Returns: number }
      set_member_bond: {
        Args: {
          p_label?: string
          p_my_name?: string
          p_other_id: string
          p_space_id: string
          p_types: string[]
        }
        Returns: undefined
      }
      set_tours_enabled: { Args: { p_enabled: boolean }; Returns: string }
      settle_negotiation: { Args: { p_request_id: string }; Returns: string }
      shares_space_with: { Args: { p_user_id: string }; Returns: boolean }
      space_reviews_left: { Args: Record<PropertyKey, never>; Returns: number }
      start_space_round: { Args: { p_space_id: string }; Returns: string }
      toggle_space_note_item: {
        Args: { p_checked: boolean; p_line: number; p_note_id: string; p_text: string }
        Returns: undefined
      }
      start_space_review: {
        Args: {
          p_content_hash: string
          p_kind?: string
          p_lang: string
          p_space_id: string
        }
        Returns: string
      }
      user_can_see_agreement: {
        Args: { p_agreement_id: string; p_user_id: string }
        Returns: boolean
      }
      vote_negotiation: {
        Args: { p_comment?: string; p_decision: string; p_request_id: string }
        Returns: string
      }
      withdraw_negotiation: {
        Args: { p_request_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
