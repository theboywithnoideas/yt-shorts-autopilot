# One-time setup (about 20 minutes)

You add 4 secrets to the GitHub repo: **Settings → Secrets and variables → Actions → New repository secret**.

## 1. ANTHROPIC_API_KEY (the brain of the idea + publisher agents)
1. Go to https://console.anthropic.com → **API Keys** → **Create Key**.
2. Add some credit under **Billing** (each video costs well under $1).
3. Save it as secret `ANTHROPIC_API_KEY`.

## 2. YouTube upload access (YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN)
1. https://console.cloud.google.com → top bar → **New project** (name it "shorts-bot").
2. **APIs & Services → Library** → search **YouTube Data API v3** → **Enable**.
3. **APIs & Services → OAuth consent screen**: User type **External**, fill app name + your email, Save.
   Under **Audience / Test users** add the Google account that owns your channel.
   Then click **Publish app** (status "In production"). Otherwise the login expires every 7 days and the bot stops.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**
   - Authorized redirect URIs: `https://developers.google.com/oauthplayground`
   - Create, then copy **Client ID** → secret `YT_CLIENT_ID`, **Client secret** → secret `YT_CLIENT_SECRET`.
5. Open https://developers.google.com/oauthplayground
   - Gear icon (top right) → tick **Use your own OAuth credentials** → paste the Client ID and secret.
   - In "Input your own scopes" type `https://www.googleapis.com/auth/youtube.upload` → **Authorize APIs**.
   - Sign in with the channel's account (click *Advanced → Go to shorts-bot* on the warning; it is your own app).
   - Click **Exchange authorization code for tokens** → copy the **Refresh token** → secret `YT_REFRESH_TOKEN`.

## 3. Important: YouTube's audit
Google locks videos uploaded by a brand-new, unaudited API project to **private**. To post publicly:
fill the **YouTube API Services audit form** (https://support.google.com/youtube/contact/yt_api_form), saying it is a personal
uploader for your own channel. Until it is approved, videos land as private on your channel; you can flip them public by hand.

## 4. Test it
Actions tab → **Daily Short** → **Run workflow** → untick *Upload* → Run. In ~30-60 min download the artifact and watch it.
Then run again with upload on. After that it runs by itself every day.
