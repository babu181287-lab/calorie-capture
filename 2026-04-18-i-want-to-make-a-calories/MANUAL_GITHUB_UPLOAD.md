# Manual GitHub Upload

Use this if `git` is not installed on your machine.

## Folder to upload

Upload the full contents of this project folder:

- `index.html`
- `styles.css`
- `app.js`
- `README.md`
- `DEPLOYMENT.md`
- `.gitignore`
- `.env.example`
- `netlify.toml`
- `netlify/functions/estimate-calories.js`

Do not upload a real `.env` file with secrets.

## Create the GitHub repository

1. Open [GitHub](https://github.com).
2. Click `New repository`.
3. Choose a name such as `calorie-capture`.
4. Keep it `Public` if you want anyone to see the code, or `Private` if not.
5. Click `Create repository`.

## Upload files in the browser

1. Open the new empty repository page.
2. Click `uploading an existing file`.
3. Drag this project folder's files into the browser window.
4. Make sure the `netlify` folder uploads with its nested `functions/estimate-calories.js` file.
5. Add a commit message like `Initial calorie capture app`.
6. Click `Commit changes`.

## Connect to Netlify

1. Open [Netlify](https://app.netlify.com/).
2. Click `Add new site`.
3. Choose `Import an existing project`.
4. Select `GitHub`.
5. Authorize Netlify if prompted.
6. Pick your uploaded repository.
7. Netlify should detect `netlify.toml` automatically.
8. Before deploying, open site environment variables and add:
   - `OPENAI_API_KEY` = your real OpenAI API key
9. Deploy the site.

## After deploy

Test these flows on the live URL:

1. Set a default calorie quota.
2. Add a meal with text only.
3. Add a meal with photo plus text.
4. Click `Estimate calories with AI`.
5. Save the entry and check that the selected day updates correctly.

## If upload fails

- Re-check that the `netlify/functions/estimate-calories.js` file is present in GitHub.
- Re-check that `OPENAI_API_KEY` is added in Netlify.
- Re-deploy the site from Netlify after saving the environment variable.
