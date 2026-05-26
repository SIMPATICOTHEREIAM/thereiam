# EmailJS Setup — THEREIAM Order Emails

EmailJS sends order details straight to your inbox from the browser — no server needed, free up to 200 emails/month.

---

## STEP 1 — Create your free account

Go to **emailjs.com** → Sign Up → use your Outlook or Gmail.

---

## STEP 2 — Connect your email (Email Service)

1. Dashboard → **Email Services** → Add New Service
2. Pick **Outlook** (since you use Simpaticothereiam@outlook.com)
3. Sign in with your Outlook account when prompted
4. EmailJS gives you a **Service ID** — looks like `service_abc123`
5. Copy it — you'll need it in Step 5

---

## STEP 3 — Create an email template

1. Dashboard → **Email Templates** → Create New Template
2. Fill it in like this:

**Subject:**
```
THEREIAM Order — {{piece}} · {{price}}
```

**Body (paste this):**
```
New order request received.

PIECE:   {{piece}}
PRICE:   {{price}}
COLOR:   {{color}}
SIZE:    {{size}}

CUSTOMER
Name:    {{from_name}}
Email:   {{from_email}}
Phone:   {{phone}}

CIPHER STORY:
{{story}}

SPECIAL REQUEST:
{{request}}
```

3. Click **Save** → you get a **Template ID** — looks like `template_xyz789`

---

## STEP 4 — Get your Public Key

Dashboard → **Account** → **API Keys** tab → copy your **Public Key**

---

## STEP 5 — Paste the 3 IDs into the site code

Open `page-hoodie-detail.html`. Find these 3 lines (around line 639):

```js
var EMAILJS_SERVICE_ID  = 'YOUR_SERVICE_ID';
var EMAILJS_TEMPLATE_ID = 'YOUR_TEMPLATE_ID';
var EMAILJS_PUBLIC_KEY  = 'YOUR_PUBLIC_KEY';
```

Replace the placeholder strings with your real IDs. Example:
```js
var EMAILJS_SERVICE_ID  = 'service_abc123';
var EMAILJS_TEMPLATE_ID = 'template_xyz789';
var EMAILJS_PUBLIC_KEY  = 'ABCDE12345fghij';
```

Upload `page-hoodie-detail.html` to GitHub → done.

---

## WHAT HAPPENS ON EACH ORDER

1. Customer fills form → clicks "Place Order Request"
2. EmailJS sends order details to **Simpaticothereiam@outlook.com**
3. The thank-you popup appears on screen
4. The mail client also opens as a backup (so you get it either way)

---

## FREE TIER LIMITS

- 200 emails/month free
- No credit card needed
- Upgrade to paid if volume grows ($15/mo for 1,000 emails)
