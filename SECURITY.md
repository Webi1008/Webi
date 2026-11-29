# Security Policy

## Reporting a vulnerability

Please report suspected security vulnerabilities privately to **webiisite1008@gmail.com**. Do not publish passwords, access tokens, private user data, or exploit details in public issues.

Include a concise description, affected page or component, steps to reproduce, and potential impact. We will acknowledge reports as soon as reasonably possible and work with the reporter on a safe resolution.

## Supported deployment

The public website is hosted on GitHub Pages. Authentication and database services are provided by Supabase. The browser application must contain only the Supabase project URL and publishable key. Never commit Supabase secret keys, legacy `service_role` keys, passwords, private tokens, or production credentials.

Database permissions must be enforced with Supabase Row Level Security. Client-side page redirects are not an authorization boundary. Administrative actions that require privileged Supabase APIs must run in a trusted server-side function.
