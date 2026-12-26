
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "blocked_users": {
                  Row: {
                    "blocked_user_id": string,"blocker_user_id": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_user_id": string,"blocker_user_id": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "blocked_user_id"?: string,"blocker_user_id"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocked_users_blocked_fkey"
      columns: ["blocked_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocked_users_blocker_fkey"
      columns: ["blocker_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"content_reports": {
                  Row: {
                    "created_at": string,"details": string | null,"id": string,"reason": string,"reporter_id": string | null,"resolution_note": string | null,"reviewed_at": string | null,"status": string,"target_id": string,"target_type": string,"target_user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"reason": string,"reporter_id"?: string | null,"resolution_note"?: string | null,"reviewed_at"?: string | null,"status"?: string,"target_id": string,"target_type": string,"target_user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"details"?: string | null,"id"?: string,"reason"?: string,"reporter_id"?: string | null,"resolution_note"?: string | null,"reviewed_at"?: string | null,"status"?: string,"target_id"?: string,"target_type"?: string,"target_user_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"conversation_members": {
                  Row: {
                    "conversation_id": string,"created_at": string | null,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_id": string,"created_at"?: string | null,"id"?: string,"user_id": string
                  }
                  Update: {
                    "conversation_id"?: string,"created_at"?: string | null,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversation_members_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "created_at": string | null,"id": string,"last_message_id": string | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string | null,"id"?: string,"last_message_id"?: string | null,"updated_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string | null,"id"?: string,"last_message_id"?: string | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_conversations_last_message"
      columns: ["last_message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    }
                  ]
                },"domain_messages": {
                  Row: {
                    "channel_id": string,"content": string,"created_at": string,"domain_id": string,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel_id": string,"content": string,"created_at"?: string,"domain_id": string,"id"?: string,"user_id": string
                  }
                  Update: {
                    "channel_id"?: string,"content"?: string,"created_at"?: string,"domain_id"?: string,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "domain_messages_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"domains": {
                  Row: {
                    "created_at": string,"description": string | null,"icon_type": string | null,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"icon_type"?: string | null,"id": string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"icon_type"?: string | null,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"follow_requests": {
                  Row: {
                    "accepted_at": string | null,"created_at": string | null,"follower_user_id": string,"following_user_id": string,"id": string,"status": string,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string | null,"follower_user_id": string,"following_user_id": string,"id"?: string,"status": string,"updated_at"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string | null,"follower_user_id"?: string,"following_user_id"?: string,"id"?: string,"status"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "follow_requests_follower_user_id_fkey"
      columns: ["follower_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "follow_requests_following_user_id_fkey"
      columns: ["following_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"message_status": {
                  Row: {
                    "created_at": string,"id": string,"message_id": string,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"message_id": string,"status"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"message_id"?: string,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_message_status_message"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "content": string,"conversation_id": string,"created_at": string | null,"id": string,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"conversation_id": string,"created_at"?: string | null,"id"?: string,"sender_id": string
                  }
                  Update: {
                    "content"?: string,"conversation_id"?: string,"created_at"?: string | null,"id"?: string,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_blocked_terms": {
                  Row: {
                    "category": string,"created_at": string,"term": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"term": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"term"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string,"created_at": string,"entity_id": string | null,"entity_type": string,"id": string,"is_read": boolean,"message": string,"recipient_id": string,"title": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id": string,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"is_read"?: boolean,"message": string,"recipient_id": string,"title": string,"type": string
                  }
                  Update: {
                    "actor_id"?: string,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: string,"is_read"?: boolean,"message"?: string,"recipient_id"?: string,"title"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"post_comments": {
                  Row: {
                    "content": string,"created_at": string,"id": string,"post_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"created_at"?: string,"id"?: string,"post_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"id"?: string,"post_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_comments_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_comments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_likes": {
                  Row: {
                    "created_at": string,"id": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_likes_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_media": {
                  Row: {
                    "created_at": string,"display_order": number | null,"id": string,"media_type": string | null,"media_url": string,"post_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_order"?: number | null,"id"?: string,"media_type"?: string | null,"media_url": string,"post_id": string
                  }
                  Update: {
                    "created_at"?: string,"display_order"?: number | null,"id"?: string,"media_type"?: string | null,"media_url"?: string,"post_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_media_post_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    }
                  ]
                },"post_saves": {
                  Row: {
                    "created_at": string,"id": string,"post_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"post_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"post_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_saves_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_saves_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"post_shares": {
                  Row: {
                    "created_at": string,"id": string,"post_id": string,"recipient_id": string,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"post_id": string,"recipient_id": string,"sender_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"post_id"?: string,"recipient_id"?: string,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_shares_post_id_fkey"
      columns: ["post_id"]
isOneToOne: false
      referencedRelation: "posts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_shares_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_shares_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "content": string,"created_at": string,"domain": string | null,"id": string,"image_url": string | null,"is_private": boolean,"post_type": string,"updated_at": string,"user_id": string,"video_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string,"created_at"?: string,"domain"?: string | null,"id"?: string,"image_url"?: string | null,"is_private"?: boolean,"post_type"?: string,"updated_at"?: string,"user_id": string,"video_url"?: string | null
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"domain"?: string | null,"id"?: string,"image_url"?: string | null,"is_private"?: boolean,"post_type"?: string,"updated_at"?: string,"user_id"?: string,"video_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_achievements": {
                  Row: {
                    "created_at": string,"credential_id": string | null,"credential_url": string | null,"date": string | null,"description": string | null,"id": string,"image_url": string | null,"organization": string | null,"skills": (string)[],"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"credential_id"?: string | null,"credential_url"?: string | null,"date"?: string | null,"description"?: string | null,"id"?: string,"image_url"?: string | null,"organization"?: string | null,"skills"?: (string)[],"title": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"credential_id"?: string | null,"credential_url"?: string | null,"date"?: string | null,"description"?: string | null,"id"?: string,"image_url"?: string | null,"organization"?: string | null,"skills"?: (string)[],"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_achievements_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_certifications": {
                  Row: {
                    "created_at": string,"credential_id": string | null,"credential_url": string | null,"does_not_expire": boolean,"expiry_date": string | null,"id": string,"issue_date": string | null,"issuer": string,"media_url": string | null,"name": string,"skills": (string)[],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"credential_id"?: string | null,"credential_url"?: string | null,"does_not_expire"?: boolean,"expiry_date"?: string | null,"id"?: string,"issue_date"?: string | null,"issuer": string,"media_url"?: string | null,"name": string,"skills"?: (string)[],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"credential_id"?: string | null,"credential_url"?: string | null,"does_not_expire"?: boolean,"expiry_date"?: string | null,"id"?: string,"issue_date"?: string | null,"issuer"?: string,"media_url"?: string | null,"name"?: string,"skills"?: (string)[],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_certifications_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_education": {
                  Row: {
                    "activities": string | null,"created_at": string,"degree": string | null,"description": string | null,"end_year": string | null,"field_of_study": string | null,"grade": string | null,"id": string,"institution": string,"is_current": boolean,"skills": (string)[],"start_year": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activities"?: string | null,"created_at"?: string,"degree"?: string | null,"description"?: string | null,"end_year"?: string | null,"field_of_study"?: string | null,"grade"?: string | null,"id"?: string,"institution": string,"is_current"?: boolean,"skills"?: (string)[],"start_year"?: string | null,"user_id": string
                  }
                  Update: {
                    "activities"?: string | null,"created_at"?: string,"degree"?: string | null,"description"?: string | null,"end_year"?: string | null,"field_of_study"?: string | null,"grade"?: string | null,"id"?: string,"institution"?: string,"is_current"?: boolean,"skills"?: (string)[],"start_year"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_education_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_experience": {
                  Row: {
                    "company": string,"created_at": string,"description": string | null,"employment_type": string | null,"end_date": string | null,"id": string,"is_current": boolean | null,"location": string | null,"role": string,"skills": (string)[],"start_date": string | null,"updated_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company": string,"created_at"?: string,"description"?: string | null,"employment_type"?: string | null,"end_date"?: string | null,"id"?: string,"is_current"?: boolean | null,"location"?: string | null,"role": string,"skills"?: (string)[],"start_date"?: string | null,"updated_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "company"?: string,"created_at"?: string,"description"?: string | null,"employment_type"?: string | null,"end_date"?: string | null,"id"?: string,"is_current"?: boolean | null,"location"?: string | null,"role"?: string,"skills"?: (string)[],"start_date"?: string | null,"updated_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_experience_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_item_updates": {
                  Row: {
                    "content": string | null,"created_at": string,"id": string,"image_url": string | null,"item_id": string,"item_type": string,"title": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string | null,"created_at"?: string,"id"?: string,"image_url"?: string | null,"item_id": string,"item_type": string,"title"?: string | null,"user_id": string
                  }
                  Update: {
                    "content"?: string | null,"created_at"?: string,"id"?: string,"image_url"?: string | null,"item_id"?: string,"item_type"?: string,"title"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_item_updates_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_projects": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"project_url": string | null,"repo_url": string | null,"role": string | null,"skills": (string)[] | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"project_url"?: string | null,"repo_url"?: string | null,"role"?: string | null,"skills"?: (string)[] | null,"title": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"project_url"?: string | null,"repo_url"?: string | null,"role"?: string | null,"skills"?: (string)[] | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_projects_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "appearance": string,"avatar_url": string | null,"bio": string | null,"community_terms_accepted_at": string | null,"created_at": string | null,"domains": (string)[] | null,"first_name": string | null,"github_url": string | null,"id": string,"is_private": boolean,"is_verified": boolean,"languages": (string)[] | null,"last_name": string | null,"linkedin_url": string | null,"location": string | null,"location_city": string | null,"location_country": string | null,"location_state": string | null,"name": string,"onboarding_completed": boolean,"other_links": NonNullable<Json>,"portfolio_url": string | null,"profession_type": string | null,"professional_photo_url": string | null,"profile_setup_completed_steps": (number)[],"role": string | null,"skills": (string)[] | null,"skills_expertise": (string)[] | null,"skills_languages": (string)[] | null,"skills_soft": (string)[] | null,"skills_technical": (string)[] | null,"skills_technologies": (string)[] | null,"skills_tools": (string)[] | null,"updated_at": string | null,"username": string,"verification_status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appearance"?: string,"avatar_url"?: string | null,"bio"?: string | null,"community_terms_accepted_at"?: string | null,"created_at"?: string | null,"domains"?: (string)[] | null,"first_name"?: string | null,"github_url"?: string | null,"id": string,"is_private"?: boolean,"is_verified"?: boolean,"languages"?: (string)[] | null,"last_name"?: string | null,"linkedin_url"?: string | null,"location"?: string | null,"location_city"?: string | null,"location_country"?: string | null,"location_state"?: string | null,"name": string,"onboarding_completed"?: boolean,"other_links"?: NonNullable<Json>,"portfolio_url"?: string | null,"profession_type"?: string | null,"professional_photo_url"?: string | null,"profile_setup_completed_steps"?: (number)[],"role"?: string | null,"skills"?: (string)[] | null,"skills_expertise"?: (string)[] | null,"skills_languages"?: (string)[] | null,"skills_soft"?: (string)[] | null,"skills_technical"?: (string)[] | null,"skills_technologies"?: (string)[] | null,"skills_tools"?: (string)[] | null,"updated_at"?: string | null,"username": string,"verification_status"?: string
                  }
                  Update: {
                    "appearance"?: string,"avatar_url"?: string | null,"bio"?: string | null,"community_terms_accepted_at"?: string | null,"created_at"?: string | null,"domains"?: (string)[] | null,"first_name"?: string | null,"github_url"?: string | null,"id"?: string,"is_private"?: boolean,"is_verified"?: boolean,"languages"?: (string)[] | null,"last_name"?: string | null,"linkedin_url"?: string | null,"location"?: string | null,"location_city"?: string | null,"location_country"?: string | null,"location_state"?: string | null,"name"?: string,"onboarding_completed"?: boolean,"other_links"?: NonNullable<Json>,"portfolio_url"?: string | null,"profession_type"?: string | null,"professional_photo_url"?: string | null,"profile_setup_completed_steps"?: (number)[],"role"?: string | null,"skills"?: (string)[] | null,"skills_expertise"?: (string)[] | null,"skills_languages"?: (string)[] | null,"skills_soft"?: (string)[] | null,"skills_technical"?: (string)[] | null,"skills_technologies"?: (string)[] | null,"skills_tools"?: (string)[] | null,"updated_at"?: string | null,"username"?: string,"verification_status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_idempotency_keys": {
                  Row: {
                    "created_at": string,"expires_at": string,"idempotency_key": string,"state": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at": string,"idempotency_key": string,"state": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"idempotency_key"?: string,"state"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"is_active": boolean | null,"p256dh": string,"updated_at": string,"user_agent": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"is_active"?: boolean | null,"p256dh": string,"updated_at"?: string,"user_agent"?: string | null,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"is_active"?: boolean | null,"p256dh"?: string,"updated_at"?: string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"update_views": {
                  Row: {
                    "id": string,"update_id": string,"viewed_at": string,"viewer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"update_id": string,"viewed_at"?: string,"viewer_id": string
                  }
                  Update: {
                    "id"?: string,"update_id"?: string,"viewed_at"?: string,"viewer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "update_views_update_id_fkey"
      columns: ["update_id"]
isOneToOne: false
      referencedRelation: "updates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "update_views_viewer_id_fkey"
      columns: ["viewer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"updates": {
                  Row: {
                    "category_id": string,"content": string | null,"created_at": string,"expires_at": string,"id": string,"media_type": string,"media_url": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"content"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"media_type"?: string,"media_url"?: string | null,"user_id": string
                  }
                  Update: {
                    "category_id"?: string,"content"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"media_type"?: string,"media_url"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "updates_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_domains": {
                  Row: {
                    "created_at": string,"domain_id": string,"id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"domain_id": string,"id"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"domain_id"?: string,"id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_domains_user_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_private_details": {
                  Row: {
                    "created_at": string,"date_of_birth": string | null,"email": string | null,"gender": string | null,"gender_custom": string | null,"location": string | null,"location_address": string | null,"location_area": string | null,"location_city": string | null,"location_country": string | null,"location_data": Json | null,"location_landmark": string | null,"location_latitude": number | null,"location_longitude": number | null,"location_pincode": string | null,"location_place_name": string | null,"location_state": string | null,"notification_preferences": Json,"phone": string | null,"preferences": Json | null,"preferred_work_location": (string)[] | null,"privacy_settings": Json | null,"profession_details": Json | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"date_of_birth"?: string | null,"email"?: string | null,"gender"?: string | null,"gender_custom"?: string | null,"location"?: string | null,"location_address"?: string | null,"location_area"?: string | null,"location_city"?: string | null,"location_country"?: string | null,"location_data"?: Json | null,"location_landmark"?: string | null,"location_latitude"?: number | null,"location_longitude"?: number | null,"location_pincode"?: string | null,"location_place_name"?: string | null,"location_state"?: string | null,"notification_preferences"?: Json,"phone"?: string | null,"preferences"?: Json | null,"preferred_work_location"?: (string)[] | null,"privacy_settings"?: Json | null,"profession_details"?: Json | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"date_of_birth"?: string | null,"email"?: string | null,"gender"?: string | null,"gender_custom"?: string | null,"location"?: string | null,"location_address"?: string | null,"location_area"?: string | null,"location_city"?: string | null,"location_country"?: string | null,"location_data"?: Json | null,"location_landmark"?: string | null,"location_latitude"?: number | null,"location_longitude"?: number | null,"location_pincode"?: string | null,"location_place_name"?: string | null,"location_state"?: string | null,"notification_preferences"?: Json,"phone"?: string | null,"preferences"?: Json | null,"preferred_work_location"?: (string)[] | null,"privacy_settings"?: Json | null,"profession_details"?: Json | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_private_details_user_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"verification_requests": {
                  Row: {
                    "created_at": string,"document_url": string | null,"id": string,"notes": string | null,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"document_url"?: string | null,"id"?: string,"notes"?: string | null,"status"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"document_url"?: string | null,"id"?: string,"notes"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "verification_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "can_view_post":
{ Args: { "_post_id": string,"_viewer_id": string }; Returns: boolean
                           },
"can_view_update_media":
{ Args: { "p_name": string }; Returns: boolean
                           },
"can_view_user_content":
{ Args: { "_author_id": string,"_viewer_id": string }; Returns: boolean
                           },
"contains_blocked_terms":
{ Args: { "p_text": string }; Returns: boolean
                           },
"get_blocked_accounts":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_url": string,"blocked_at": string,"id": string,"name": string,"username": string
            }[]
                           },
"get_follow_counts":
{ Args: { "p_user_id": string }; Returns: {
              "followers": number,"following": number
            }[]
                           },
"get_follow_list":
{ Args: { "p_kind": string,"p_user_id": string }; Returns: {
              "avatar_url": string,"followed_at": string,"id": string,"name": string,"role": string,"username": string
            }[]
                           },
"get_my_blocked_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_url": string,"id": string,"name": string,"username": string
            }[]
                           },
"get_profile_location":
{ Args: { "p_user_id": string }; Returns: {
              "location": string,"location_city": string,"location_country": string,"location_state": string
            }[]
                           },
"get_or_create_direct_conversation":
{ Args: { "p_other_user_id": string }; Returns: string
                           },
"has_accepted_community_terms":
{ Args: { "p_user_id": string }; Returns: boolean
                           },
"is_blocked":
{ Args: { "_user_a": string,"_user_b": string }; Returns: boolean
                           },
"is_member_of":
{ Args: { "_conversation_id": string,"_user_id": string }; Returns: boolean
                           },
"is_valid_notification_event":
{ Args: { "p_actor_id": string,"p_entity_id": string,"p_entity_type": string,"p_recipient_id": string,"p_type": string }; Returns: boolean
                           },
"purge_expired_updates":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"storage_objects_for_user":
{ Args: { "p_user_id": string }; Returns: {
              "bucket_id": string,"name": string
            }[]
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
