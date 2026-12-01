# Diagrama entidad-relación

```mermaid
erDiagram
  STAKE ||--o{ WARDS : "contiene (implícito, una estaca)"
  WARDS ||--o{ ORGANIZATIONS : contiene
  ORGANIZATION_TYPES ||--o{ ORGANIZATIONS : clasifica
  INDICATOR_CATEGORIES ||--o{ INDICATORS : agrupa
  INDICATORS ||--o{ INDICATOR_ORGANIZATION_TYPES : "aplica a"
  ORGANIZATION_TYPES ||--o{ INDICATOR_ORGANIZATION_TYPES : ""
  INDICATORS ||--o{ INDICATOR_VALUES : registra
  WARDS ||--o{ INDICATOR_VALUES : ""
  ORGANIZATIONS ||--o{ INDICATOR_VALUES : ""
  INDICATORS ||--o{ INDICATOR_TARGETS : "meta de"
  PROFILES ||--o{ USER_ASSIGNMENTS : tiene
  WARDS ||--o{ USER_ASSIGNMENTS : ""
  ORGANIZATIONS ||--o{ USER_ASSIGNMENTS : ""
  DASHBOARDS ||--o{ DASHBOARD_ITEMS : contiene
  CHART_DEFINITIONS ||--o{ DASHBOARD_ITEMS : ""
  PROFILES ||--o{ AUDIT_LOG : "cambió"

  WARDS {
    uuid id PK
    text name
    text code
    bool active
    int sort_order
  }
  ORGANIZATION_TYPES {
    uuid id PK
    text name
    bool active
    int sort_order
  }
  ORGANIZATIONS {
    uuid id PK
    uuid ward_id FK
    uuid organization_type_id FK
    text name
    bool active
  }
  INDICATOR_CATEGORIES {
    uuid id PK
    text name
    int sort_order
  }
  INDICATORS {
    uuid id PK
    text code UK
    text name
    value_type value_type
    frequency frequency
    capture_level capture_level
    aggregation aggregation
    int decimals
    bool active
  }
  INDICATOR_VALUES {
    uuid id PK
    uuid indicator_id FK
    uuid ward_id FK
    uuid organization_id FK
    date period_start
    numeric value_numeric
    bool value_boolean
    text notes
  }
  INDICATOR_TARGETS {
    uuid id PK
    uuid indicator_id FK
    uuid ward_id FK
    uuid organization_id FK
    frequency frequency
    date period_start
    numeric target_value
  }
  PROFILES {
    uuid id PK
    text email UK
    text full_name
    app_role role
    bool active
  }
  USER_ASSIGNMENTS {
    uuid id PK
    uuid user_id FK
    uuid ward_id FK
    uuid organization_id FK
  }
  CHART_DEFINITIONS {
    uuid id PK
    text name
    chart_type chart_type
    jsonb config
    app_role_array visible_to_roles
  }
  DASHBOARDS {
    uuid id PK
    text name
    bool is_default
  }
  DASHBOARD_ITEMS {
    uuid id PK
    uuid dashboard_id FK
    uuid chart_id FK
    int position
    int width
  }
  AUDIT_LOG {
    bigint id PK
    text table_name
    uuid record_id
    text action
    jsonb old_data
    jsonb new_data
    uuid changed_by
    timestamptz changed_at
  }
```
