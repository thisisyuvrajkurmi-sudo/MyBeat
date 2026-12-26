# My Song Lyrics

## 1. Supabase (free, stores your songs)
1. Create a project at supabase.com.
2. SQL Editor: paste setup.sql, put your email in place of YOUR_EMAIL@example.com (both places), Run.
3. Authentication > Users > Add user: same email, your password, tick Auto Confirm. This is your admin ID.
4. Authentication > Sign In / Providers: turn off "Allow new users to sign up".
5. Copy the Project URL and the anon / publishable key from the project's API settings.

## 2. Add the keys
In index.html replace PASTE_PROJECT_URL and PASTE_ANON_PUBLIC_KEY.
Never use the service_role or secret key.

## 3. Publish
1. Create a GitHub repository and upload index.html, style.css, README.md and setup.sql.
2. In Vercel: Add New > Project > import the repository > Deploy (no build settings needed).

Note: everyone with the link can READ the songs. Only your admin email can add or delete.
