# Testimonials feature — deployment checklist

The public feature is served at **/testimonials/**. The review dashboard is at **/testimonials/admin.html**. Submissions are private until an administrator approves them.

## 1. Create the Google Sheet
1. Open [Google Apps Script](https://script.google.com/) and create a standalone project named **Youth Opportunities Testimonials API**.
2. Copy the complete contents of `testimonials-api.gs` into `Code.gs`.
3. In **Project Settings → Script properties**, add `SHARED_SECRET` with a long random value (at least 32 characters). Keep it private.
4. Run `setupTestimonials()` once and approve the requested Google Sheets permissions. It creates the spreadsheet and the `Testimonials` tab.
5. Deploy → New deployment → Web app. Set **Execute as: Me** and **Who has access: Anyone**. Deploy and copy the Web App URL ending in `/exec`.

## 2. Configure the Cloudflare Worker
In the Cloudflare dashboard, open the **youthopportunities** Worker → Settings → Variables and Secrets. Add these as **Secrets**:
- `TESTIMONIALS_APPS_SCRIPT_URL`: the Apps Script Web App URL ending in `/exec`.
- `TESTIMONIALS_SHARED_SECRET`: the exact same value as the Apps Script `SHARED_SECRET` property.
- `TESTIMONIALS_ADMIN_TOKEN`: a different, long random administrator password/token.

Do not put any of these values in website HTML or commit them to GitHub. Redeploy the Worker after adding secrets.

## 3. Test before sharing
1. Open `https://youthopp.yifoss.org/testimonials/` and submit a test story using your own test details.
2. Open `https://youthopp.yifoss.org/testimonials/admin.html`, sign in with `TESTIMONIALS_ADMIN_TOKEN`, and approve the test.
3. Refresh the public page and confirm the approved story appears.
4. Reject or delete the test row in the Google Sheet after testing.

## Privacy and review rules
- Email addresses are never returned by the public API.
- Stories are not visible until approved.
- The form requires the submitter to confirm accuracy and publication consent.
- Names are hidden unless the submitter opts in.
- Do not ask for passport scans, acceptance letters containing sensitive details, or other private documents. The optional proof field accepts a public URL only.
- The administrator token is a bearer credential. Store it securely and rotate it if exposed.

## Important
The GitHub changes install the feature code, but the Google Apps Script deployment and three Cloudflare Worker secrets must be configured in the connected Google and Cloudflare accounts before submissions can be stored. The public API returns a clear setup error until those steps are complete.
