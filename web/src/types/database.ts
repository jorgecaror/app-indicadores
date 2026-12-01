export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          changed_by_email: string | null
          changed_fields: string[] | null
          id: number
          new_data: Json | null
          old_data: Json | null
          record_id: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          changed_by_email?: string | null
          changed_fields?: string[] | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          changed_by_email?: string | null
          changed_fields?: string[] | null
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          record_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      chart_definitions: {
        Row: {
          chart_type: Database['public']['Enums']['chart_type']
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
          visible_to_roles: Database['public']['Enums']['app_role'][]
        }
        ComputedFields: never
        Insert: {
          chart_type?: Database['public']['Enums']['chart_type']
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
          visible_to_roles?: Database['public']['Enums']['app_role'][]
        }
        Update: {
          chart_type?: Database['public']['Enums']['chart_type']
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
          visible_to_roles?: Database['public']['Enums']['app_role'][]
        }
        Relationships: []
      }
      dashboard_items: {
        Row: {
          chart_id: string
          col_span: number
          created_at: string
          dashboard_id: string
          id: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chart_id: string
          col_span?: number
          created_at?: string
          dashboard_id: string
          id?: string
          position?: number
          updated_at?: string
        }
        Update: {
          chart_id?: string
          col_span?: number
          created_at?: string
          dashboard_id?: string
          id?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'dashboard_items_chart_id_fkey'
            columns: ['chart_id']
            isOneToOne: false
            referencedRelation: 'chart_definitions'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'dashboard_items_dashboard_id_fkey'
            columns: ['dashboard_id']
            isOneToOne: false
            referencedRelation: 'dashboards'
            referencedColumns: ['id']
          },
        ]
      }
      dashboards: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_default: boolean
          name: string
          sort_order: number
          updated_at: string
          visible_to_roles: Database['public']['Enums']['app_role'][]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean
          name: string
          sort_order?: number
          updated_at?: string
          visible_to_roles?: Database['public']['Enums']['app_role'][]
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_default?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
          visible_to_roles?: Database['public']['Enums']['app_role'][]
        }
        Relationships: []
      }
      indicator_categories: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      indicator_organization_types: {
        Row: {
          indicator_id: string
          organization_type_id: string
        }
        ComputedFields: never
        Insert: {
          indicator_id: string
          organization_type_id: string
        }
        Update: {
          indicator_id?: string
          organization_type_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'indicator_organization_types_indicator_id_fkey'
            columns: ['indicator_id']
            isOneToOne: false
            referencedRelation: 'indicators'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'indicator_organization_types_organization_type_id_fkey'
            columns: ['organization_type_id']
            isOneToOne: false
            referencedRelation: 'organization_types'
            referencedColumns: ['id']
          },
        ]
      }
      indicator_targets: {
        Row: {
          created_at: string
          created_by: string | null
          frequency: Database['public']['Enums']['period_frequency']
          id: string
          indicator_id: string
          organization_id: string | null
          period_start: string
          target_value: number
          updated_at: string
          updated_by: string | null
          ward_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          frequency: Database['public']['Enums']['period_frequency']
          id?: string
          indicator_id: string
          organization_id?: string | null
          period_start: string
          target_value: number
          updated_at?: string
          updated_by?: string | null
          ward_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          frequency?: Database['public']['Enums']['period_frequency']
          id?: string
          indicator_id?: string
          organization_id?: string | null
          period_start?: string
          target_value?: number
          updated_at?: string
          updated_by?: string | null
          ward_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'indicator_targets_indicator_id_fkey'
            columns: ['indicator_id']
            isOneToOne: false
            referencedRelation: 'indicators'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'indicator_targets_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'indicator_targets_ward_id_fkey'
            columns: ['ward_id']
            isOneToOne: false
            referencedRelation: 'wards'
            referencedColumns: ['id']
          },
        ]
      }
      indicator_values: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          indicator_id: string
          notes: string | null
          organization_id: string | null
          period_start: string
          updated_at: string
          updated_by: string | null
          value_boolean: boolean | null
          value_numeric: number | null
          ward_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          indicator_id: string
          notes?: string | null
          organization_id?: string | null
          period_start: string
          updated_at?: string
          updated_by?: string | null
          value_boolean?: boolean | null
          value_numeric?: number | null
          ward_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          indicator_id?: string
          notes?: string | null
          organization_id?: string | null
          period_start?: string
          updated_at?: string
          updated_by?: string | null
          value_boolean?: boolean | null
          value_numeric?: number | null
          ward_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'indicator_values_indicator_id_fkey'
            columns: ['indicator_id']
            isOneToOne: false
            referencedRelation: 'indicators'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'indicator_values_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'indicator_values_ward_id_fkey'
            columns: ['ward_id']
            isOneToOne: false
            referencedRelation: 'wards'
            referencedColumns: ['id']
          },
        ]
      }
      indicators: {
        Row: {
          active: boolean
          aggregation: Database['public']['Enums']['aggregation_method']
          capture_level: Database['public']['Enums']['capture_level']
          category_id: string | null
          code: string
          created_at: string
          decimals: number
          description: string | null
          frequency: Database['public']['Enums']['period_frequency']
          id: string
          max_value: number | null
          min_value: number | null
          name: string
          sort_order: number
          unit: string | null
          updated_at: string
          value_type: Database['public']['Enums']['value_type']
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          aggregation?: Database['public']['Enums']['aggregation_method']
          capture_level?: Database['public']['Enums']['capture_level']
          category_id?: string | null
          code: string
          created_at?: string
          decimals?: number
          description?: string | null
          frequency: Database['public']['Enums']['period_frequency']
          id?: string
          max_value?: number | null
          min_value?: number | null
          name: string
          sort_order?: number
          unit?: string | null
          updated_at?: string
          value_type?: Database['public']['Enums']['value_type']
        }
        Update: {
          active?: boolean
          aggregation?: Database['public']['Enums']['aggregation_method']
          capture_level?: Database['public']['Enums']['capture_level']
          category_id?: string | null
          code?: string
          created_at?: string
          decimals?: number
          description?: string | null
          frequency?: Database['public']['Enums']['period_frequency']
          id?: string
          max_value?: number | null
          min_value?: number | null
          name?: string
          sort_order?: number
          unit?: string | null
          updated_at?: string
          value_type?: Database['public']['Enums']['value_type']
        }
        Relationships: [
          {
            foreignKeyName: 'indicators_category_id_fkey'
            columns: ['category_id']
            isOneToOne: false
            referencedRelation: 'indicator_categories'
            referencedColumns: ['id']
          },
        ]
      }
      organization_types: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      organizations: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          organization_type_id: string
          sort_order: number
          updated_at: string
          ward_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          organization_type_id: string
          sort_order?: number
          updated_at?: string
          ward_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          organization_type_id?: string
          sort_order?: number
          updated_at?: string
          ward_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'organizations_organization_type_id_fkey'
            columns: ['organization_type_id']
            isOneToOne: false
            referencedRelation: 'organization_types'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'organizations_ward_id_fkey'
            columns: ['ward_id']
            isOneToOne: false
            referencedRelation: 'wards'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          email: string
          full_name: string | null
          id: string
          role: Database['public']['Enums']['app_role']
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          role?: Database['public']['Enums']['app_role']
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          role?: Database['public']['Enums']['app_role']
          updated_at?: string
        }
        Relationships: []
      }
      stake: {
        Row: {
          created_at: string
          id: string
          name: string
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      user_assignments: {
        Row: {
          created_at: string
          id: string
          organization_id: string | null
          user_id: string
          ward_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organization_id?: string | null
          user_id: string
          ward_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string | null
          user_id?: string
          ward_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'user_assignments_organization_id_fkey'
            columns: ['organization_id']
            isOneToOne: false
            referencedRelation: 'organizations'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'user_assignments_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'user_assignments_ward_id_fkey'
            columns: ['ward_id']
            isOneToOne: false
            referencedRelation: 'wards'
            referencedColumns: ['id']
          },
        ]
      }
      wards: {
        Row: {
          active: boolean
          code: string | null
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code?: string | null
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string | null
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      auth_role: {
        Args: Record<PropertyKey, never>
        Returns: Database['public']['Enums']['app_role']
      }
      bootstrap_super_admin: { Args: { p_email: string; p_full_name?: string }; Returns: string }
      can_read_unit: { Args: { p_organization_id: string; p_ward_id: string }; Returns: boolean }
      can_write_unit: { Args: { p_organization_id: string; p_ward_id: string }; Returns: boolean }
      frequency_rank: {
        Args: { p_frequency: Database['public']['Enums']['period_frequency'] }
        Returns: number
      }
      get_indicator_series: {
        Args: { p_filters?: Json }
        Returns: {
          frequency: Database['public']['Enums']['period_frequency']
          indicator_id: string
          organization_id: string
          period_end: string
          period_start: string
          target: number
          value: number
          value_count: number
          ward_id: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      jsonb_to_uuid_array: { Args: { p_value: Json }; Returns: string[] }
      period_end: {
        Args: { p_frequency: Database['public']['Enums']['period_frequency']; p_start: string }
        Returns: string
      }
      period_start: {
        Args: { p_date: string; p_frequency: Database['public']['Enums']['period_frequency'] }
        Returns: string
      }
      transfer_super_admin: { Args: { p_new_user_id: string }; Returns: undefined }
      week_start_dow: { Args: Record<PropertyKey, never>; Returns: number }
    }
    Enums: {
      aggregation_method: 'sum' | 'avg' | 'last' | 'max' | 'min' | 'count_true' | 'pct_true'
      app_role: 'super_admin' | 'admin' | 'ward_editor' | 'ward_viewer' | 'org_editor'
      capture_level: 'organization' | 'ward' | 'stake'
      chart_type:
        'bar' | 'line' | 'area' | 'pie' | 'stacked_bar' | 'combo_target' | 'heatmap' | 'table'
      period_frequency: 'weekly' | 'monthly' | 'quarterly' | 'semiannual' | 'annual'
      value_type: 'number' | 'boolean'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      aggregation_method: ['sum', 'avg', 'last', 'max', 'min', 'count_true', 'pct_true'],
      app_role: ['super_admin', 'admin', 'ward_editor', 'ward_viewer', 'org_editor'],
      capture_level: ['organization', 'ward', 'stake'],
      chart_type: ['bar', 'line', 'area', 'pie', 'stacked_bar', 'combo_target', 'heatmap', 'table'],
      period_frequency: ['weekly', 'monthly', 'quarterly', 'semiannual', 'annual'],
      value_type: ['number', 'boolean'],
    },
  },
} as const
