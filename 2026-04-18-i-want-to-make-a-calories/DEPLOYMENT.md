# Deploy Calorie Capture

This app is ready for public hosting on Netlify.

## What you need

- a GitHub account
- a Netlify account
- an OpenAI API key

## Publish steps

1. Put this folder into a GitHub repository.
2. In Netlify, choose `Add new site` and import that GitHub repository.
3. Keep the default publish directory as the project root.
4. Netlify will detect [netlify.toml](./netlify.toml) and use `netlify/functions` automatically.
5. In Netlify site settings, add an environment variable:
   - key: `OPENAI_API_KEY`
   - value: your real OpenAI API key
6. Trigger a deploy.
7. Open the deployed site and test:
   - create a meal entry
   - upload a photo
   - click `Estimate calories with AI`
   - save the entry and confirm the day-wise totals update

## Custom domain

After the first deploy:

1. Open your Netlify site dashboard.
2. Go to `Domain management`.
3. Add your custom domain.
4. Update your DNS records to point to Netlify.

## Notes

- The frontend stores meal history in the visitor's browser `localStorage`.
- AI estimation runs through the serverless function so your API key stays off the client.
- If you want shared accounts, cloud data sync, or login for many users, the next step would be adding a database and authentication.
