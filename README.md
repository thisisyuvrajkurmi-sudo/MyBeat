# My Song Lyrics

## 1. GitHub
Create a repository and upload index.html, style.css, songs.json and README.md.

## 2. Vercel
Add New > Project > import the repository > Deploy.

## 3. Make your password (a GitHub token)
GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token.
Repository access: Only select repositories > this one. Permissions: Contents = Read and write.
Copy the token and keep it private. Never put it in any file. When it expires, make a new one.

## 4. Use it
Open your site, tap Admin.
Admin ID: yourusername/repository-name
Password: the token

New songs show on other devices after Vercel redeploys (about a minute).
Do not upload songs.json again later: it would replace your saved songs.
Anyone with the site link can read the songs.
