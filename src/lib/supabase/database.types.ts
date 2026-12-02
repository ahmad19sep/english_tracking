
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "checks": {
                  Row: {
                    "cefr": string | null,"created_at": string,"criteria": NonNullable<Json>,"focus_next": string | null,"id": string,"ielts_band": number | null,"ielts_bands": NonNullable<Json>,"is_first": boolean,"is_sample": boolean,"local_date": string,"notes": string | null,"overall": number,"provider": string,"raw_reply": string | null,"stage": number | null,"submission_id": string,"task_id": string,"track": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cefr"?: string | null,"created_at"?: string,"criteria"?: NonNullable<Json>,"focus_next"?: string | null,"id"?: string,"ielts_band"?: number | null,"ielts_bands"?: NonNullable<Json>,"is_first"?: boolean,"is_sample"?: boolean,"local_date": string,"notes"?: string | null,"overall": number,"provider"?: string,"raw_reply"?: string | null,"stage"?: number | null,"submission_id": string,"task_id": string,"track": string,"user_id"?: string
                  }
                  Update: {
                    "cefr"?: string | null,"created_at"?: string,"criteria"?: NonNullable<Json>,"focus_next"?: string | null,"id"?: string,"ielts_band"?: number | null,"ielts_bands"?: NonNullable<Json>,"is_first"?: boolean,"is_sample"?: boolean,"local_date"?: string,"notes"?: string | null,"overall"?: number,"provider"?: string,"raw_reply"?: string | null,"stage"?: number | null,"submission_id"?: string,"task_id"?: string,"track"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "checks_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: false
      referencedRelation: "submissions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "checks_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_plans": {
                  Row: {
                    "created_at": string,"day_number": number,"id": string,"is_rest_day": boolean,"is_sample": boolean,"local_date": string,"meta": NonNullable<Json>,"planned_minutes": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day_number": number,"id"?: string,"is_rest_day"?: boolean,"is_sample"?: boolean,"local_date": string,"meta"?: NonNullable<Json>,"planned_minutes"?: number,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"day_number"?: number,"id"?: string,"is_rest_day"?: boolean,"is_sample"?: boolean,"local_date"?: string,"meta"?: NonNullable<Json>,"planned_minutes"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"grammar_attempts": {
                  Row: {
                    "answers": NonNullable<Json>,"correct": number,"created_at": string,"id": string,"is_sample": boolean,"local_date": string,"task_id": string | null,"total": number,"unit_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: NonNullable<Json>,"correct": number,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"local_date": string,"task_id"?: string | null,"total": number,"unit_id": string,"user_id"?: string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"correct"?: number,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"local_date"?: string,"task_id"?: string | null,"total"?: number,"unit_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "grammar_attempts_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"ielts_tests": {
                  Row: {
                    "created_at": string,"id": string,"is_sample": boolean,"listening_band": number | null,"listening_raw": number | null,"local_date": string,"module": string,"notes": string | null,"overall": number | null,"reading_band": number | null,"reading_raw": number | null,"speaking_band": number | null,"user_id": string,"writing_band": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_sample"?: boolean,"listening_band"?: number | null,"listening_raw"?: number | null,"local_date": string,"module": string,"notes"?: string | null,"overall"?: number | null,"reading_band"?: number | null,"reading_raw"?: number | null,"speaking_band"?: number | null,"user_id"?: string,"writing_band"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_sample"?: boolean,"listening_band"?: number | null,"listening_raw"?: number | null,"local_date"?: string,"module"?: string,"notes"?: string | null,"overall"?: number | null,"reading_band"?: number | null,"reading_raw"?: number | null,"speaking_band"?: number | null,"user_id"?: string,"writing_band"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"input_logs": {
                  Row: {
                    "created_at": string,"dictation_correct": number | null,"id": string,"is_sample": boolean,"kind": string,"local_date": string,"minutes": number,"noticed": (string)[],"quiz_correct": number | null,"quiz_total": number | null,"source_id": string | null,"summary": string | null,"task_id": string | null,"title": string,"url": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dictation_correct"?: number | null,"id"?: string,"is_sample"?: boolean,"kind": string,"local_date": string,"minutes": number,"noticed"?: (string)[],"quiz_correct"?: number | null,"quiz_total"?: number | null,"source_id"?: string | null,"summary"?: string | null,"task_id"?: string | null,"title": string,"url"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"dictation_correct"?: number | null,"id"?: string,"is_sample"?: boolean,"kind"?: string,"local_date"?: string,"minutes"?: number,"noticed"?: (string)[],"quiz_correct"?: number | null,"quiz_total"?: number | null,"source_id"?: string | null,"summary"?: string | null,"task_id"?: string | null,"title"?: string,"url"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "input_logs_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_logs": {
                  Row: {
                    "answers": NonNullable<Json>,"correct": number,"created_at": string,"id": string,"is_sample": boolean,"kind": string,"lesson_id": string,"local_date": string,"minutes": number,"produced": string | null,"recall_known": number | null,"recall_total": number | null,"task_id": string | null,"total": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: NonNullable<Json>,"correct"?: number,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"kind": string,"lesson_id": string,"local_date": string,"minutes"?: number,"produced"?: string | null,"recall_known"?: number | null,"recall_total"?: number | null,"task_id"?: string | null,"total"?: number,"user_id"?: string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"correct"?: number,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"kind"?: string,"lesson_id"?: string,"local_date"?: string,"minutes"?: number,"produced"?: string | null,"recall_known"?: number | null,"recall_total"?: number | null,"task_id"?: string | null,"total"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_logs_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"mistake_events": {
                  Row: {
                    "category": string,"check_id": string | null,"created_at": string,"id": string,"is_sample": boolean,"local_date": string,"mistake_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"check_id"?: string | null,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"local_date": string,"mistake_id": string,"user_id"?: string
                  }
                  Update: {
                    "category"?: string,"check_id"?: string | null,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"local_date"?: string,"mistake_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mistake_events_check_id_fkey"
      columns: ["check_id"]
isOneToOne: false
      referencedRelation: "checks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mistake_events_check_id_fkey"
      columns: ["check_id"]
isOneToOne: false
      referencedRelation: "v_rolling_scores"
      referencedColumns: ["check_id"]
    },{
      foreignKeyName: "mistake_events_mistake_id_fkey"
      columns: ["mistake_id"]
isOneToOne: false
      referencedRelation: "mistakes"
      referencedColumns: ["id"]
    }
                  ]
                },"mistakes": {
                  Row: {
                    "category": string,"check_id": string | null,"correct_streak": number,"created_at": string,"first_seen": string,"id": string,"is_sample": boolean,"key": string,"last_reviewed": string | null,"last_seen": string,"occurrences": number,"right": string,"state": string,"user_id": string,"why": string,"wrong": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"check_id"?: string | null,"correct_streak"?: number,"created_at"?: string,"first_seen": string,"id"?: string,"is_sample"?: boolean,"key": string,"last_reviewed"?: string | null,"last_seen": string,"occurrences"?: number,"right": string,"state"?: string,"user_id"?: string,"why"?: string,"wrong": string
                  }
                  Update: {
                    "category"?: string,"check_id"?: string | null,"correct_streak"?: number,"created_at"?: string,"first_seen"?: string,"id"?: string,"is_sample"?: boolean,"key"?: string,"last_reviewed"?: string | null,"last_seen"?: string,"occurrences"?: number,"right"?: string,"state"?: string,"user_id"?: string,"why"?: string,"wrong"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mistakes_check_id_fkey"
      columns: ["check_id"]
isOneToOne: false
      referencedRelation: "checks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mistakes_check_id_fkey"
      columns: ["check_id"]
isOneToOne: false
      referencedRelation: "v_rolling_scores"
      referencedColumns: ["check_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "accent_enabled": boolean,"ai_provider": string,"created_at": string,"current_level": string,"daily_minutes": number,"display_name": string,"exam_date": string | null,"ielts_module": string,"ielts_target": number,"journey_hours_target": number,"new_items_per_day": number,"on_the_go": boolean,"onboarding_done": boolean,"rest_weekday": number,"start_date": string | null,"theme": string,"timezone": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accent_enabled"?: boolean,"ai_provider"?: string,"created_at"?: string,"current_level"?: string,"daily_minutes"?: number,"display_name"?: string,"exam_date"?: string | null,"ielts_module"?: string,"ielts_target"?: number,"journey_hours_target"?: number,"new_items_per_day"?: number,"on_the_go"?: boolean,"onboarding_done"?: boolean,"rest_weekday"?: number,"start_date"?: string | null,"theme"?: string,"timezone"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "accent_enabled"?: boolean,"ai_provider"?: string,"created_at"?: string,"current_level"?: string,"daily_minutes"?: number,"display_name"?: string,"exam_date"?: string | null,"ielts_module"?: string,"ielts_target"?: number,"journey_hours_target"?: number,"new_items_per_day"?: number,"on_the_go"?: boolean,"onboarding_done"?: boolean,"rest_weekday"?: number,"start_date"?: string | null,"theme"?: string,"timezone"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"review_log": {
                  Row: {
                    "card_id": string | null,"correct": boolean,"created_at": string,"id": string,"is_sample": boolean,"kind": string,"local_date": string,"mistake_id": string | null,"rating": string,"reviewed_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id"?: string | null,"correct": boolean,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"kind": string,"local_date": string,"mistake_id"?: string | null,"rating": string,"reviewed_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "card_id"?: string | null,"correct"?: boolean,"created_at"?: string,"id"?: string,"is_sample"?: boolean,"kind"?: string,"local_date"?: string,"mistake_id"?: string | null,"rating"?: string,"reviewed_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_log_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "vocab_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "review_log_mistake_id_fkey"
      columns: ["mistake_id"]
isOneToOne: false
      referencedRelation: "mistakes"
      referencedColumns: ["id"]
    }
                  ]
                },"submissions": {
                  Row: {
                    "created_at": string,"duration_seconds": number | null,"id": string,"is_sample": boolean,"kind": string,"local_date": string,"self_checks": NonNullable<Json>,"task_id": string,"text": string,"updated_at": string,"user_id": string,"word_count": number,"wpm": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"duration_seconds"?: number | null,"id"?: string,"is_sample"?: boolean,"kind": string,"local_date": string,"self_checks"?: NonNullable<Json>,"task_id": string,"text"?: string,"updated_at"?: string,"user_id"?: string,"word_count"?: number,"wpm"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"duration_seconds"?: number | null,"id"?: string,"is_sample"?: boolean,"kind"?: string,"local_date"?: string,"self_checks"?: NonNullable<Json>,"task_id"?: string,"text"?: string,"updated_at"?: string,"user_id"?: string,"word_count"?: number,"wpm"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "submissions_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["id"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "completed_at": string | null,"content_id": string | null,"context": string,"created_at": string,"est_minutes": number,"id": string,"is_bonus": boolean,"is_sample": boolean,"local_date": string,"meta": NonNullable<Json>,"minutes_spent": number,"plan_id": string,"score": number | null,"sort_order": number,"status": string,"task_type": string,"title": string,"track": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"content_id"?: string | null,"context": string,"created_at"?: string,"est_minutes"?: number,"id"?: string,"is_bonus"?: boolean,"is_sample"?: boolean,"local_date": string,"meta"?: NonNullable<Json>,"minutes_spent"?: number,"plan_id": string,"score"?: number | null,"sort_order"?: number,"status"?: string,"task_type": string,"title": string,"track": string,"user_id"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"content_id"?: string | null,"context"?: string,"created_at"?: string,"est_minutes"?: number,"id"?: string,"is_bonus"?: boolean,"is_sample"?: boolean,"local_date"?: string,"meta"?: NonNullable<Json>,"minutes_spent"?: number,"plan_id"?: string,"score"?: number | null,"sort_order"?: number,"status"?: string,"task_type"?: string,"title"?: string,"track"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "daily_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"track_stages": {
                  Row: {
                    "created_at": string,"id": string,"is_sample": boolean,"reason": string,"since_date": string,"stage": number,"track": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_sample"?: boolean,"reason"?: string,"since_date": string,"stage": number,"track": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_sample"?: boolean,"reason"?: string,"since_date"?: string,"stage"?: number,"track"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"vocab_cards": {
                  Row: {
                    "collocations": (string)[],"content_id": string | null,"created_at": string,"example": string,"id": string,"introduced_date": string | null,"is_sample": boolean,"last_used_date": string | null,"meaning": string,"phrase": string,"source": string,"tags": (string)[],"used_count": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "collocations"?: (string)[],"content_id"?: string | null,"created_at"?: string,"example"?: string,"id"?: string,"introduced_date"?: string | null,"is_sample"?: boolean,"last_used_date"?: string | null,"meaning"?: string,"phrase": string,"source": string,"tags"?: (string)[],"used_count"?: number,"user_id"?: string
                  }
                  Update: {
                    "collocations"?: (string)[],"content_id"?: string | null,"created_at"?: string,"example"?: string,"id"?: string,"introduced_date"?: string | null,"is_sample"?: boolean,"last_used_date"?: string | null,"meaning"?: string,"phrase"?: string,"source"?: string,"tags"?: (string)[],"used_count"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"vocab_state": {
                  Row: {
                    "card_id": string,"created_at": string,"due_date": string | null,"ease": number,"interval_days": number,"is_sample": boolean,"lapses": number,"last_reviewed": string | null,"reps": number,"state": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id": string,"created_at"?: string,"due_date"?: string | null,"ease"?: number,"interval_days"?: number,"is_sample"?: boolean,"lapses"?: number,"last_reviewed"?: string | null,"reps"?: number,"state"?: string,"user_id"?: string
                  }
                  Update: {
                    "card_id"?: string,"created_at"?: string,"due_date"?: string | null,"ease"?: number,"interval_days"?: number,"is_sample"?: boolean,"lapses"?: number,"last_reviewed"?: string | null,"reps"?: number,"state"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vocab_state_card_id_fkey"
      columns: ["card_id"]
isOneToOne: true
      referencedRelation: "vocab_cards"
      referencedColumns: ["id"]
    }
                  ]
                },"weekly_reviews": {
                  Row: {
                    "created_at": string,"focus_next": NonNullable<Json>,"id": string,"is_sample": boolean,"reflection": string,"stats": NonNullable<Json>,"user_id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"focus_next"?: NonNullable<Json>,"id"?: string,"is_sample"?: boolean,"reflection"?: string,"stats"?: NonNullable<Json>,"user_id"?: string,"week_start": string
                  }
                  Update: {
                    "created_at"?: string,"focus_next"?: NonNullable<Json>,"id"?: string,"is_sample"?: boolean,"reflection"?: string,"stats"?: NonNullable<Json>,"user_id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "v_day_summary": {
                  Row: {
                    "day_number": number,"done_planned_tasks": number | null,"done_tasks": number | null,"is_rest_day": boolean,"local_date": string,"minutes_done": number | null,"planned_minutes": number,"planned_tasks": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_minutes_by_day_track": {
                  Row: {
                    "local_date": string,"minutes": number | null,"track": string,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_mistake_counts_monthly": {
                  Row: {
                    "category": string,"count": number | null,"month": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_rolling_scores": {
                  Row: {
                    "check_id": string,"created_at": string,"local_date": string,"overall": number,"rolling": number | null,"stage": number | null,"task_id": string,"track": string,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "checks_task_id_fkey"
      columns: ["task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "delete_my_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"record_check":
{ Args: { "p_cefr": string,"p_criteria": Json,"p_focus_next": string,"p_ielts_band": number,"p_minutes_spent"?: number,"p_mistakes": Json,"p_notes": string,"p_overall": number,"p_provider": string,"p_raw_reply": string,"p_submission_id": string }; Returns: {
              "check_id": string,"is_first": boolean
            }[]
                           },
"record_check_v2":
{ Args: { "p_cefr": string,"p_criteria": Json,"p_focus_next": string,"p_ielts_band": number,"p_ielts_bands": Json,"p_minutes_spent"?: number,"p_mistakes": Json,"p_notes": string,"p_overall": number,"p_provider": string,"p_raw_reply": string,"p_submission_id": string }; Returns: {
              "check_id": string,"is_first": boolean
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
