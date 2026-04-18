# Calorie Capture

A lightweight browser app for:

- adding meal entries with photo, text, and calories
- estimating calories from photo and text with AI
- reviewing records day-wise
- setting a default daily calorie quota
- overriding the quota for a specific day

## How to use

1. Open [index.html](./index.html) in your browser.
2. Set your default calorie quota on the left.
3. Pick a date and optionally set a custom quota for that day.
4. Add meals with title, description, calories, and an optional photo.
5. Use the AI estimate button to suggest calories from the meal photo and notes.
6. Review totals and meal history for each day.

## Storage

The app stores data in your browser's `localStorage`, so your entries stay saved on the same device and browser profile.

## Hosting For Public Use

This project is set up for Netlify hosting with a serverless function:

- static site files are served from the project root
- the backend endpoint lives at `netlify/functions/estimate-calories.js`
- keep your OpenAI key on the server as `OPENAI_API_KEY`

### Netlify steps

1. Create a Git repository for this folder and push it to GitHub.
2. In Netlify, import the repository as a new site.
3. In Netlify site settings, add an environment variable named `OPENAI_API_KEY`.
4. Deploy the site.
5. Share the generated Netlify URL, or connect your own custom domain.

### Important note

If you open `index.html` directly from `file://`, the calorie logging works, but AI estimation will only work after deployment because it needs the hosted serverless backend.

## Deployment helper

See [DEPLOYMENT.md](./DEPLOYMENT.md) for a shorter public-launch checklist.

## No-Git upload path

If `git` is not installed yet, use [MANUAL_GITHUB_UPLOAD.md](./MANUAL_GITHUB_UPLOAD.md) to publish this project through the GitHub website and then connect it to Netlify.
