# Flujo de alta de usuario y login

```mermaid
sequenceDiagram
  autonumber
  actor A as Administrador
  actor U as Usuario
  participant SPA as SPA (GitHub Pages)
  participant EF as Edge Function invite-user
  participant AUTH as Supabase Auth
  participant DB as Postgres

  A->>SPA: Crea usuario (correo, rol, asignaciones)
  SPA->>EF: POST /invite-user (JWT admin)
  EF->>DB: Verifica is_admin(invocador)
  EF->>AUTH: admin.createUser(email)
  EF->>DB: upsert profiles + user_assignments
  DB-->>DB: audit_trigger registra cambios

  U->>SPA: Ingresa correo
  SPA->>AUTH: signInWithOtp(shouldCreateUser=false)
  AUTH-->>U: Correo con enlace + código
  alt Abre el enlace
    U->>SPA: /auth/callback?code=...
    SPA->>AUTH: exchangeCodeForSession(code)
  else Ingresa el código
    U->>SPA: código de 6 dígitos
    SPA->>AUTH: verifyOtp(email, token)
  end
  AUTH-->>SPA: Sesión (JWT)
  SPA->>DB: select profile (RLS)
  alt profile.active
    SPA-->>U: Inicio según rol
  else inactivo / sin perfil
    SPA->>AUTH: signOut
    SPA-->>U: "Acceso no autorizado"
  end
```
